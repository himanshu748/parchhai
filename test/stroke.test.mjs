import test from 'node:test'
import assert from 'node:assert/strict'
import { board, levels, layout, next, solve, start } from '../src/levels.mjs'
import { stroke } from '../src/stroke.mjs'
import { Run } from '../src/run.mjs'

test('two steps preview, shorten and cancel without spending a move', () => {
  const b = board(0),
    r = start(b),
    pen = stroke(b, r)
  const [, lamp, home] = b,
    gate = b[0]
  assert.deepEqual(pen.touch(gate), [])
  assert.equal(pen.touch(lamp, false).length, 1)
  assert.equal(pen.pivot, null)
  assert.equal(pen.touch(lamp).length, 1)
  assert.deepEqual(
    pen.touch(gate).map((s) => s.d),
    [1, 1],
  )
  assert.equal(pen.touch(lamp).length, 1)
  assert.deepEqual(pen.touch(null), [])
  assert.deepEqual(pen.touch(home), [])
  assert.equal(pen.pivot, null)
  assert.deepEqual(pen.touch(gate), [])
  assert.deepEqual(r, [home])
})
test('a spent stretch, a sign and a closed gate constrain the second step', () => {
  for (const [rows, limit] of [
    [['S.o.G'], 1],
    [['SxG'], 0],
    [['SoG', '..o'], 0],
  ]) {
    const b = layout(rows, limit),
      plan = stroke(b, start(b))
    assert.equal(plan.touch(b[1]).length, 1)
    assert.equal(plan.touch(b[2]).length, 0)
  }
})
test('two landings keep their own bookmarks, undo counts and gold status', () => {
  const b = board(1),
    run = new Run(b, 6),
    pen = stroke(b, run.route)
  const lamp = next(b, run.route, 2)
  pen.touch(lamp)
  const paths = pen.touch(next(b, [...run.route, lamp], 7))
  assert.equal(paths.length, 2)
  for (const step of paths) {
    run.turn(step.d)
    assert.equal(run.target, step.to)
    assert.ok(run.land(run.begin()))
    assert.deepEqual(Run.restore(run.bookmark(1)).past, run.past)
  }
  assert.deepEqual(run.past, [2, 7])
  assert.ok(run.undo())
  assert.deepEqual(run.past, [2])
  assert.equal(run.undos, 1)
})
test('every solo chapter can be traced in pairs, twins never take a linked step', () => {
  for (const i of levels.keys()) {
    const b = board(i),
      run = new Run(b, 0)
    const solution = solve(b, run.route)
    for (let k = 0; k < solution.length; ) {
      const plan = stroke(b, run.route)
      const a = next(b, run.route, solution[k])
      let actions = plan.touch(a)
      if (k + 1 < solution.length) {
        const second = next(b, [...run.route, a], solution[k + 1])
        if (b.players === 2) {
          assert.equal(plan.pivot, null)
          assert.ok(plan.touch(second).length <= 1)
        } else {
          actions = plan.touch(second)
          assert.equal(actions.length, 2)
        }
      }
      for (const act of actions) {
        assert.equal(act.d, solution[k++])
        run.turn(act.d)
        assert.ok(run.land(run.begin()))
      }
    }
    assert.ok(run.gold)
  }
})
