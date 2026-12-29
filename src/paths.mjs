import { slip, valid } from './boats.mjs'
import { complete, next, start } from './levels.mjs'

// Collect examples only when requested. The exact count and minimal mask
// come from inspect(). Always retain the survivor even if it appears late.
export function examples(draft, unique = null, limit = 32) {
  if (!valid(draft) || !Number.isInteger(limit) || limit < 1)
    throw new Error('Invalid lake or limit')
  const board = slip(draft),
    path = start(board),
    list = []
  let kept = null
  const seat = (c) => c.x + 4 * c.z
  function visit() {
    if (complete(board, path)) {
      const cells = path.map(seat),
        n = board.players
      const fail = path.findIndex((c, i) => {
        if (!unique || i + n >= path.length) return false
        const sign = unique[seat(c)],
          dest = path[i + n]
        const diagonal = dest.x !== c.x && dest.z !== c.z
        return (sign === '+' && diagonal) || (sign === 'x' && !diagonal)
      })
      const trace = { cells, fail }
      if (unique && fail < 0) kept = trace
      else if (list.length < limit) list.push(trace)
      return
    }
    for (let d = 0; d < 8; d++) {
      const c = next(board, path, d)
      if (!c) continue
      path.push(c)
      visit()
      path.pop()
      if (list.length >= limit && (!unique || kept)) return
    }
  }
  if (board.total) visit()
  if (kept) list.unshift(kept)
  return list.slice(0, limit)
}
