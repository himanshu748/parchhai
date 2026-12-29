import test from 'node:test'
import assert from 'node:assert/strict'
import { start, next, complete, solve, layout, remaining, stranded } from '../src/levels.mjs'
import { Run } from '../src/run.mjs'
import { gateOpen, stitches, woven } from '../src/knots.mjs'
import { patterns, weave, mending, mend } from '../src/tugs.mjs'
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

const repairs = ['071722', '2717621', '17113557712', '271170560']
for (const [i, pattern] of mending.entries()) {
  test(pattern.name + ' can be mended exactly once, with no initial stretches', () => {
    const b = mend(i)
    assert.deepEqual(paths(b), [repairs[i]])
    const r = new Run(b, 6)
    assert.equal(remaining(b, r.route), 0)
    const hints = new Run(b, 6)
    let spent = 0
    for (const digit of repairs[i]) {
      const d = Number(digit)
      assert.equal(hints.hint()[0], d)
      play(hints, digit)
      const before = remaining(b, r.route)
      r.turn(d)
      assert.equal(stranded(b, r.route, r.target), false)
      const move = r.begin()
      if (move.long) {
        assert.ok(before > 0)
        spent++
      }
      assert.ok(r.land(move))
      assert.equal(remaining(b, r.route), woven(b, r.route) - spent)
      if (!hints.won) {
        const after = remaining(b, hints.route)
        assert.ok(hints.undo())
        assert.equal(remaining(b, hints.route), before)
        play(hints, digit)
        assert.equal(remaining(b, hints.route), after)
      }
    }
    assert.equal(spent, pattern.knots.length)
    assert.ok(r.gold)
    assert.ok(hints.won && !hints.gold)
  })
}
test('A dead end gives a warning without using a hint. Recovery can restore gold only on restart.', () => {
  const r = new Run(mend(0), 1)
  assert.ok(stranded(r.cells, r.route, r.target))
  play(r, '1')
  assert.equal(r.recovery(), 1)
  assert.equal(r.hints, 0)
  r.undo(r.rewind)
  play(r, repairs[0])
  assert.ok(r.won && !r.gold)
  const mem = new Map()
  const store = { getItem: (k) => mem.get(k), setItem: (k, v) => mem.set(k, v) }
  const game = createProgress(store)
  game.finish(8, r, { tug: 0, mend: true })
  assert.equal(game.swallows[0], 1)
  const fresh = new Run(mend(0), 6)
  play(fresh, repairs[0])
  game.finish(8, fresh, { tug: 0, mend: true })
  game.finish(8, r, { tug: 0, mend: true })
  game.finish(8, fresh, { tug: 0 })
  assert.deepEqual([...mem.keys()], ['parchhai.mending'])
  assert.deepEqual(createProgress(store).swallows, [2, 0, 0, 0])
})
