import { patterns, mending } from './tugs.mjs'
import { levels } from './levels.mjs'
import { Run } from './run.mjs'

const valid = (i) => Number.isInteger(i) && i >= 0 && i < levels.length
const isoDay = (date) => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)

// Map insertion order is the resume order. Keep the latest route in the
// v2-era key so progress from the previous edition survives the upgrade.
export function createProgress(storage) {
  let durable = !!storage
  function read(key) {
    try {
      return JSON.parse(storage?.getItem('parchhai.' + key) ?? 'null')
    } catch {
      return null
    }
  }
  function write(key, value) {
    try {
      if (value == null) storage?.removeItem('parchhai.' + key)
      else storage?.setItem('parchhai.' + key, JSON.stringify(value))
    } catch {
      durable = false
    }
  }
  const savedPatterns = read('tugs')
  const ribbons = patterns.map((_, n) =>
    [1, 2].includes(savedPatterns?.[n]) ? savedPatterns[n] : 0,
  )
  const repairs = read('mending')
  const swallows = mending.map((_, i) => ([1, 2].includes(repairs?.[i]) ? repairs[i] : 0))
  const legacy = read('v1')
  const medals = read('v2')
  const cleared = new Set(
    Array.isArray(medals?.cleared)
      ? medals.cleared.filter(valid)
      : Array.from(
          { length: Number.isInteger(legacy) ? Math.min(8, legacy) : 0 },
          (_, i) => i,
        ),
  )
  const gold = new Set(
    Array.isArray(medals?.gold) ? medals.gold.filter((i) => cleared.has(i)) : [],
  )
  const runs = new Map()
  const backups = read('otherRuns')
  for (const save of [
    ...(Array.isArray(backups) ? backups.slice(-levels.length) : []),
    read('run'),
  ]) {
    const run = Run.restore(save)
    if (run) {
      runs.delete(save.i)
      runs.set(save.i, run.bookmark(save.i))
    }
  }
  const previous = read('day')
  let daily = isoDay(previous?.date) ? previous : null
  function sync() {
    const saves = Array.from(runs.values())
    write('run', saves.pop())
    write('otherRuns', saves.length ? saves : null)
  }
  function forget(i) {
    if (runs.delete(i)) sync()
  }
  function nextChapter() {
    let i = 0
    while (cleared.has(i)) i++
    return i
  }
  return {
    cleared,
    ribbons,
    swallows,
    gold,
    forget,
    get daily() {
      return daily
    },
    get durable() {
      return durable
    },
    get next() {
      return nextChapter()
    },
    get latest() {
      return [...runs.values()].at(-1) ?? null
    },
    resume: (i) => runs.get(i),
    save(i, run) {
      if (!valid(i)) return
      const save = run.bookmark(i)
      if (!save) return forget(i)
      runs.delete(i)
      runs.set(i, save)
      sync()
    },
    finish(i, run, extra) {
      if (!run.won || extra?.boat) return
      if (extra?.tug != null) {
        const n = extra.tug
        if (!Number.isInteger(n)) return
        if (extra.mend) {
          if (!mending[n] || !run.cells.mend) return
          swallows[n] = Math.max(swallows[n], run.gold ? 2 : 1)
          write('mending', swallows)
          return
        }
        if (!patterns[n] || run.cells.mend) return
        ribbons[n] = Math.max(ribbons[n], run.gold ? 2 : 1)
        write('tugs', ribbons)
        return
      }
      if (extra) {
        const date = extra.date
        if (!isoDay(date) || daily?.date > date) return
        daily = { date, gold: run.gold || (daily?.date === date && daily.gold === true) }
        write('day', daily)
        return
      }
      if (!valid(i)) return
      cleared.add(i)
      if (run.gold) gold.add(i)
      write('v2', { cleared: [...cleared], gold: [...gold] })
      write('v1', Math.min(8, nextChapter()))
      forget(i)
    },
  }
}
