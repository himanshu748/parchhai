// The blue skiff replays a local voyage. It never participates in the simulation.
// A frame is [elapsed milliseconds, x, y, lean] in normalized lake coordinates.
import { courses } from './current.mjs'
const limit = 900
const ms = (t) => Math.round(t * 1000)
const round = (x) => Math.round(x * 10000) / 10000
export function recordWake(index) {
  const frames = [[0, 0.5, 0.795, 0]]
  const splits = []
  let stride = 45
  return {
    observe(s, elapsed) {
      const time = ms(elapsed)
      const lit = s.lit > splits.length
      if (lit) splits.push(time)
      const delta = time - frames.at(-1)[0]
      if (delta <= 0 || (!lit && delta < stride)) return
      // Even if someone leaves the boat drifting, storage stays bounded.
      if (frames.length >= limit) {
        let keep = 1
        for (let i = 2; i < frames.length; i += 2) frames[keep++] = frames[i]
        frames.length = keep
        stride *= 2
      }
      frames.push([time, round(s.x), round(s.y), round(s.vx)])
    },
    finish(snags) {
      return { index, frames, splits, snags, time: splits.at(-1) }
    },
  }
}
export function validWake(value, index) {
  if (!value || !Number.isInteger(index) || value.index !== index || !courses[index])
    return false
  const { frames, splits, snags, time } = value
  if (
    !Number.isSafeInteger(snags) ||
    snags < 0 ||
    !Number.isSafeInteger(time) ||
    time < 1 ||
    !Array.isArray(frames) ||
    frames.length < 2 ||
    frames.length > limit ||
    !Array.isArray(splits) ||
    splits.length !== courses[index].lights.length ||
    splits.at(-1) !== time ||
    !splits.every((n, i) => Number.isSafeInteger(n) && n > (splits[i - 1] ?? 0))
  )
    return false
  let previous = -1
  for (const row of frames) {
    if (!Array.isArray(row) || row.length !== 4 || !row.every(Number.isFinite)) return false
    const [t, x, y, v] = row
    if (
      !Number.isSafeInteger(t) ||
      t <= previous ||
      x < 0 ||
      x > 1 ||
      y < 0 ||
      y > 1 ||
      Math.abs(v) > 1
    )
      return false
    previous = t
  }
  return previous === time && frames[0][0] === 0
}
export function wakeAt(wake, elapsed) {
  const t = ms(elapsed)
  if (!wake || t < 0 || t > wake.time) return null
  const f = wake.frames
  let lo = 0,
    hi = f.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (f[m][0] <= t) lo = m
    else hi = m
  }
  const a = f[lo],
    b = f[hi],
    p = (t - a[0]) / (b[0] - a[0])
  return {
    x: a[1] + p * (b[1] - a[1]),
    y: a[2] + p * (b[2] - a[2]),
    vx: a[3] + p * (b[3] - a[3]),
  }
}
export function splitText(gap) {
  return Math.abs(gap) < 5
    ? 'Level with your wake'
    : (Math.round(Math.abs(gap) / 10) / 100).toFixed(2) +
        ' s ' +
        (gap < 0 ? 'ahead' : 'behind')
}
// Prefer a clean route. Until then a first pass still gives you a rival.
export function wakeBook(storage) {
  const records = new Map()
  const key = (i) => 'parchhai.wake.1.' + i
  function read(i) {
    let saved
    try {
      const raw = storage?.getItem(key(i))
      if (raw && raw.length < 60000) saved = JSON.parse(raw)
    } catch {}
    return validWake(saved, i) ? saved : null
  }
  function best(i) {
    if (!records.has(i)) records.set(i, read(i))
    return records.get(i)
  }
  return {
    best,
    submit(run) {
      if (!validWake(run, run?.index)) return false
      const prev = best(run.index)
      if (
        prev &&
        (prev.snags < run.snags || (prev.snags === run.snags && prev.time <= run.time))
      )
        return false
      records.set(run.index, run)
      try {
        storage?.setItem(key(run.index), JSON.stringify(run))
      } catch {}
      return true
    },
  }
}
