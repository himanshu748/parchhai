import { layout, start, actor, next, complete } from './levels.mjs'

// One boat carries only the lake. The solution, player's history, dates and
// any local file path stay on this device.
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const ink = '.o+x'
export const slip = (draft) => layout(draft.slice(0, 16).match(/..../g), Number(draft[16]))
export function valid(draft) {
  if (typeof draft !== 'string' || !/^[.o+xSGT]{16}[012]$/.test(draft)) return false
  const twin = draft[15] === 'T'
  return (
    draft[12] === 'S' &&
    draft[twin ? 1 : 3] === 'G' &&
    (draft.match(/[SGT]/g) || []).length === (twin ? 3 : 2) &&
    (draft.match(/[o+x]/g) || []).length <= 9
  )
}
function seats(twin) {
  return Array.from({ length: 16 }, (_, i) => i).filter(
    (i) => i !== 12 && i !== (twin ? 1 : 3) && !(twin && i === 15),
  )
}
export function seal(draft) {
  if (!valid(draft)) throw Error('Invalid lake')
  const twin = draft[15] === 'T'
  let payload = 0
  for (const i of seats(twin)) payload = 4 * payload + ink.indexOf(draft[i])
  // Fit the payload into seven symbols and include a check symbol for typos.
  let value = 6 * payload + 3 * Number(twin) + Number(draft[16])
  let text = '',
    check = 0
  for (let i = 0; i < 7; i++) {
    const digit = value % 32
    text = alphabet[digit] + text
    check += digit * (2 * i + 1)
    value = Math.floor(value / 32)
  }
  return text.slice(0, 4) + '-' + text.slice(4) + alphabet[check % 32]
}
export function unseal(code) {
  if (typeof code !== 'string') return null
  const text = code.trim().toUpperCase().replace(/[- ]/g, '')
  if (text.length !== 8 || [...text].some((c) => !alphabet.includes(c))) return null
  let value = 0
  for (const c of text.slice(0, 7)) value = 32 * value + alphabet.indexOf(c)
  const twin = value % 6 >= 3
  const cells = [...(twin ? '.G..........S..T' : '...G........S...'), String(value % 3)]
  value = Math.floor(value / 6)
  for (const i of seats(twin).reverse()) {
    cells[i] = ink[value % 4]
    value = Math.floor(value / 4)
  }
  const draft = cells.join('')
  if (value || !valid(draft) || seal(draft).replace('-', '') !== text) return null
  return draft
}

// Every winning trail leaves each lamp exactly once. Record whether each
// departure is diagonal. Two trails with the same bits cannot be separated
// by signs alone. Test subsets by size to minimize the signs we add.
export function inspect(draft) {
  if (!valid(draft)) throw Error('Invalid lake')
  const board = slip(draft),
    path = start(board)
  const lamps = board.filter((c) => c.kind === 'o')
  const bits = board.map((c) => (c.kind === 'o' ? 1 << lamps.indexOf(c) : 0))
  const counts = new Uint32Array(1 << lamps.length)
  let wins = 0
  function visit(signature) {
    if (complete(board, path)) {
      counts[signature]++
      wins++
      return
    }
    const mark = bits[actor(board, path).id]
    for (let i = 0; i < 8; i++) {
      const c = next(board, path, i)
      if (!c) continue
      path.push(c)
      visit(i % 2 ? signature | mark : signature)
      path.pop()
    }
  }
  if (board.total) visit(0)
  const result = { wins, lamps: board.total, unique: null }
  if (wins < 2 || !counts.includes(1)) return result
  const keys = []
  counts.forEach((n, i) => {
    if (n) keys.push(i)
  })
  for (let size = 1; size <= lamps.length; size++) {
    for (let mask = 1; mask < counts.length; mask++) {
      let k = 0
      for (let q = mask; q; q &= q - 1) k++
      if (k !== size) continue
      for (const key of keys) {
        if (
          counts[key] !== 1 ||
          keys.some((other) => other !== key && !((other ^ key) & mask))
        )
          continue
        const grid = [...draft]
        for (const lamp of lamps) {
          if (mask & bits[lamp.id])
            grid[lamp.x + lamp.z * 4] = key & bits[lamp.id] ? 'x' : '+'
        }
        return { ...result, unique: grid.join(''), changes: size }
      }
    }
  }
  return result
}
