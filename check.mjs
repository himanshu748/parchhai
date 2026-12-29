// Compare the playable rules to an independent occupancy simulation.
// Explore every legal prefix, including wrong turns and both gate arrivals.
import assert from 'node:assert/strict'
import {
  levels,
  board,
  start,
  actor,
  remaining,
  complete,
  next,
  solve,
  vectors,
  lamps,
} from './src/levels.mjs'
import { lake } from './src/daily.mjs'
const daily = process.argv.includes('--daily')
const reports = []
const epoch = Date.UTC(2026,11,28)
assert.equal(lake(epoch - 1).index,364)
assert.equal(lake(epoch + 365 * 86400000).index,0)
for (let i = 0; i < (daily ? 365 : levels.length); i++) {
  const b = daily ? lake(epoch+i*86400000).cells : board(i),
    first = start(b),
    gate = b.find((x) => x.kind === 'G'),
    players = first.length
  assert.equal(b.filter((x) => x.kind === 'G').length, 1)
  assert.equal(first[0].kind, 'S')
  const stats = {
    chapter: i + 1,
    name: daily ? 'Lake '+i : levels[i][0],
    steps: b.length - 1,
    visits: 0,
    forks: 0,
    deadEnds: 0,
    wins: 0,
    usesWater: 0,
    usesSunk: 0,
  }
  function traverse(
    trail,
    at,
    lit,
    who,
    budget,
    jumpedWater = false,
    jumpedSunk = false,
  ) {
    stats.visits++
    assert.equal(actor(b, trail), at[who])
    assert.equal(remaining(b, trail), budget)
    assert.equal(lamps(b, trail), lit.size - players)
    assert.equal(
      complete(b, trail),
      at.every((p) => p === gate),
    )
    if (complete(b, trail)) {
      assert.equal(lit.size, b.length - 1)
      assert.equal(trail.length - players, stats.steps)
      stats.wins++
      stats.usesWater += Number(jumpedWater)
      stats.usesSunk += Number(jumpedSunk)
      for (let d = 0; d < 8; d++) assert(!next(b, trail, d))
      return true
    }
    const a = at[who]
    let options = 0,
      canWin = false
    const valid = []
    for (let d = 0; d < 8; d++) {
      const [dx, dz] = vectors[d]
      const tile = (k) =>
        b.find((c) => c.x === a.x + k * dx && c.z === a.z + k * dz)
      let expected = null,
        long = false
      if (!(a.kind === '+' && dx * dz) && !(a.kind === 'x' && dx * dz === 0)) {
        for (let k = 1; k <= (budget > 0 ? 2 : 1); k++) {
          const dest = tile(k)
          if (!dest) continue
          if (dest === gate) {
            if (lit.size === b.length - 1) expected = dest
            long = k === 2
            break
          }
          if (at.includes(dest)) break
          if (lit.has(dest)) continue
          expected = dest
          long = k === 2
          break
        }
      }
      let actual = next(b, trail, d)
      assert.equal(actual, expected, 'move mismatch at ' + i + ' dir ' + d)
      if (!actual) continue
      options++
      const pos = at.slice(),
        on = new Set(lit)
      pos[who] = actual
      if (actual !== gate) on.add(actual)
      const works = traverse(
        [...trail, actual],
        pos,
        on,
        (who + 1) % players,
        budget - Number(long),
        jumpedWater || (long && !tile(1)),
        jumpedSunk || (long && !!tile(1)),
      )
      if (works) {
        canWin = true
        valid.push(d)
      }
      assert.equal(remaining(b, trail), budget)
    }
    if (!options) stats.deadEnds++
    if (options > 1) stats.forks++
    const hint = solve(b, trail)
    assert.equal(Boolean(hint), canWin)
    if (canWin) assert(valid.includes(hint[0]))
    return canWin
  }
  assert(
    traverse(first, first, new Set(first), 0, b.limit),
    'unsolvable ' + stats.name,
  )
  assert(stats.wins > 0)
  if(daily) {
    assert.equal(stats.wins,1)
    assert.equal(stats.usesSunk+stats.usesWater,b.limit)
    assert(stats.forks>=6)
  }
  reports.push(stats)
}
if(!daily) console.table(reports)
else console.log('Validated',reports.length,'daily lakes')
console.log(
  'Total winning moves',
  reports.reduce((a, b) => a + b.steps, 0),
  'prefixes',
  reports.reduce((a, b) => a + b.visits, 0),
)
