import test from 'node:test'
import assert from 'node:assert/strict'
import { start, next, complete, solve, layout } from '../src/levels.mjs'
import { Run } from '../src/run.mjs'
import { gateOpen, stitches } from '../src/knots.mjs'
import { patterns, weave } from '../src/tugs.mjs'
import { createProgress } from '../src/progress.mjs'

const expected = ['261717626', '003517716016', '07013016767', '173517716']
function paths(b, trail = start(b), prefix = '') {
  if (complete(b, trail)) return [prefix]
  const found = []
  for (let d = 0; d < 8; d++) {
    const to = next(b, trail, d)
    if (to) found.push(...paths(b, [...trail, to], prefix + d))
  }
  return found
}
function play(r, route) {
  for (const d of route) {
    r.turn(Number(d))
    const move = r.begin()
    assert.ok(move)
    assert.ok(r.land(move))
  }
}
for (const [i, p] of patterns.entries()) {
  test(p.name + ' admits exactly one weave', () => {
    const b = weave(i),
      r = new Run(b, 6)
    const plain = layout(p.rows, p.limit)
    const withoutRings = paths(plain)
    assert.ok(withoutRings.length > 1)
    assert.deepEqual(paths(b), [expected[i]])
    assert.equal(solve(b, r.route).join(''), expected[i])
    play(r, expected[i])
    assert.ok(r.gold)
    assert.ok(stitches(b, r.route).every((mask) => mask === 3))
    const wrong = new Run(b, 6)
    play(wrong, withoutRings.find((path) => path !== expected[i]).slice(0, -2))
    assert.equal(gateOpen(b, wrong.route), false)
    assert.equal(wrong.hint(), null)
    assert.ok(wrong.undo(wrong.rewind))
    play(wrong, wrong.hint())
    assert.ok(wrong.won && !wrong.gold)
  })
}
test('undo removes the last stitch and long diagonals never count', () => {
  const r = new Run(weave(0), 6)
  play(r, '2617')
  assert.deepEqual(stitches(r.cells, r.route), [3])
  r.undo()
  assert.deepEqual(stitches(r.cells, r.route), [1])
  r.undo()
  assert.deepEqual(stitches(r.cells, r.route), [0])
  const a = { x: 1, z: 1 },
    b = { x: 3, z: 3 }
  assert.deepEqual(stitches(r.cells, [a, a, b, b]), [0])
})
test('pattern ribbons persist independently of daily and story progress', () => {
  const mem = new Map()
  const store = { getItem: (k) => mem.get(k), setItem: (k, v) => mem.set(k, v) }
  const game = createProgress(store)
  const r = new Run(weave(2), 6)
  play(r, expected[2])
  game.finish(10, r, { tug: 2 })
  r.hints = 2
  game.finish(10, r, { tug: 2 })
  assert.deepEqual([...mem.keys()], ['parchhai.tugs'])
  const fresh = createProgress(store)
  assert.deepEqual(fresh.ribbons, [0, 0, 2, 0])
  assert.equal(fresh.next, 0)
  assert.equal(fresh.daily, null)
})
