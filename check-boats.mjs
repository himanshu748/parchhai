// Compare the sign optimizer with brute force on independent edited boards.
import assert from 'node:assert/strict'
import { start, next, complete } from './src/levels.mjs'
import { inspect, slip, seal, unseal, valid } from './src/boats.mjs'
import cycle from './src/calendar.mjs'

function count(board, path = start(board)) {
  if (complete(board, path)) return 1
  let total = 0
  for (let d = 0; d < 8; d++) {
    const cell = next(board, path, d)
    if (cell) total += count(board, [...path, cell])
  }
  return total
}
function possible(draft, left, at = 0) {
  if (!left) return count(slip(draft)) === 1
  for (let i = at; i < 16; i++) {
    if (draft[i] !== 'o') continue
    for (const sign of '+x') {
      if (possible(draft.slice(0, i) + sign + draft.slice(i + 1), left - 1, i + 1))
        return true
    }
  }
  return false
}
let tightened = 0,
  cases = 0,
  tied = 0,
  dead = 0,
  hard = 0
for (const raw of cycle) {
  const bare = raw.replace(/[+x]/g, 'o')
  const broken = raw.replace(/o/, 'x')
  for (const draft of [raw, bare, broken, bare.slice(0, -1) + '2']) {
    cases++
    assert(valid(draft))
    const code = seal(draft)
    assert.equal(unseal(code), draft)
    assert.equal(unseal(code.toLowerCase().replace('-', '')), draft)
    for (let j = 0; j < code.length; j++) {
      if (j === 4) continue
      assert.equal(
        unseal(code.slice(0, j) + (code[j] === 'A' ? 'B' : 'A') + code.slice(j + 1)),
        null,
      )
    }
    const r = inspect(draft)
    assert.equal(count(slip(draft)), r.wins)
    if (raw === draft) assert.equal(r.wins, 1)
    if (!r.wins) dead++
    if (r.unique) {
      assert.equal(count(slip(r.unique)), 1)
      assert.equal([...draft].filter((v, k) => r.unique[k] !== v).length, r.changes)
      assert(
        [...draft].every(
          (v, k) => r.unique[k] === v || (v === 'o' && '+x'.includes(r.unique[k])),
        ),
      )
      if (r.changes > 1 && hard < 12) {
        for (let n = 1; n < r.changes; n++) assert(!possible(draft, n))
        hard++
      }
      tightened++
    } else if (r.wins > 1) tied++
  }
}
assert(tightened && dead && hard && tied)
for (const bad of ['', null, '   ', '*', 'XXXXXXXXXX', 'ZZZZ-ZZZZ', '2222-222Z'])
  assert.equal(unseal(bad), null)
for (const bad of [
  '...G........S...3',
  'oooGooooooooSooo0',
  '..GG........S...1',
  '...G........S..T0',
])
  assert(!valid(bad))
assert.equal(inspect('...G........S...0').wins, 0)
console.log({ cases, tightened, dead, tied, hard })
