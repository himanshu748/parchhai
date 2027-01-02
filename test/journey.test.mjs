import assert from 'node:assert/strict'
import test from 'node:test'
import {
  board,
  complete,
  levels,
  next,
  start,
  remaining,
  solve,
  inspectRay,
} from '../src/levels.mjs'
import { voice, answer, splitShore, handoff, passages } from '../src/journey.mjs'
import { Run } from '../src/run.mjs'
import { createProgress } from '../src/progress.mjs'

test('Every refused aim has a reason. A split warning never flags a winning continuation.', () => {
  let visited = 0,
    splits = 0
  const reasons = new Set()
  for (const [i] of levels.entries()) {
    const cells = board(i)
    function visit(route) {
      visited++
      if (complete(cells, route)) return
      for (let d = 0; d < 8; d++) {
        const target = next(cells, route, d)
        const why = answer(cells, route, d)
        if (!target) {
          assert.ok(why)
          reasons.add(inspectRay(cells, route, d))
          continue
        }
        assert.equal(why, '')
        const after = [...route, target]
        if (splitShore(cells, after)) {
          splits++
          assert.equal(solve(cells, after), null)
        }
        visit(after)
      }
    }
    visit(start(cells))
  }
  assert.equal(visited, 14443)
  assert.ok(splits > 0)
  for (const key of ['spent', 'sunk', 'gate', 'keeper', 'straight', 'diagonal', 'gap'])
    assert.ok(reasons.has(key), key)
})
test('Stepwell teaches disconnection after landing only, and permits both follow-up moves', () => {
  for (const d of [0, 2]) {
    const run = new Run(board(1), d)
    const split = () => splitShore(run.cells, run.route)
    assert.equal(split(), false)
    const move = run.begin()
    assert.equal(split(), false)
    run.land(move)
    assert.equal(split(), d === 0)
    assert.match(voice(1, run), /Chutki/)
    const restored = Run.restore(run.bookmark(1))
    assert.equal(splitShore(restored.cells, restored.route), d === 0)
    if (d === 0) {
      assert.ok(run.turn(1) && run.target)
      assert.ok(run.turn(3) && run.target)
      assert.equal(run.recovery(), 1)
      assert.equal(run.hints, 0)
    }
    run.undo()
    assert.equal(split(), false)
    assert.match(voice(1, run), /Tara/)
  }
})
test('Two Flames offers Tara all legal choices on both first landings and reload', () => {
  for (const d of [0, 1]) {
    const run = new Run(board(12), d)
    const choices = () => handoff(12, run, null)
    const move = run.begin()
    assert.deepEqual(choices(), [])
    run.land(move)
    assert.equal(choices().length, d === 0 ? 2 : 1)
    assert.deepEqual(handoff(12, Run.restore(run.bookmark(12)), null), choices())
    assert.deepEqual(handoff(12, run, { boat: true }), [])
    if (choices().length)
      assert.deepEqual(
        choices().map((c) => !!solve(run.cells, [...run.route, c])),
        d === 0 ? [true, true] : [false],
      )
    run.undo()
    assert.deepEqual(choices(), [])
  }
  assert.equal(passages.length, levels.length - 1)
})
test('Every story landing survives a reload. No voice on extras or before a move commits.', () => {
  const state = new Map()
  const storage = {
    getItem: (k) => state.get(k),
    setItem: (k, v) => state.set(k, v),
    removeItem: (k) => state.delete(k),
  }
  const resume = () => createProgress(storage)
  let steps = 0
  for (const [i] of levels.entries()) {
    assert.equal(resume().next, i)
    let run = new Run(board(i), 6)
    const route = solve(run.cells, run.route)
    for (const d of route) {
      const before = voice(i, run)
      assert.equal(voice(i, run, { date: '2027-01-01' }), '')
      assert.equal(voice(i, run, { boat: true }), '')
      assert.equal(voice(i, run, { tug: 0 }), '')
      assert.ok(run.turn(d))
      const move = run.begin()
      assert.equal(voice(i, run), before)
      assert.ok(run.land(move))
      steps++
      if (run.won) break
      resume().save(i, run)
      const saved = resume().latest
      assert.deepEqual(Object.keys(saved).sort(), ['dir', 'hints', 'i', 'moves', 'undos'])
      const restored = Run.restore(saved)
      assert.equal(voice(i, restored), voice(i, run))
      assert.equal(restored.target?.id, run.target?.id)
      run = restored
    }
    assert.equal(voice(i, run), '')
    assert.ok(run.gold)
    resume().finish(i, run)
    assert.equal(resume().latest, null)
    assert.equal(resume().next, i + 1)
    assert.equal(resume().gold.size, i + 1)
  }
  assert.equal(steps, 129)
})
test('A stretch returns on undo, and the sisters hand the turn back and forth', () => {
  const pier = new Run(board(8), 0)
  const count = () => remaining(pier.cells, pier.route)
  const step = pier.begin()
  assert.equal(count(), 1)
  pier.land(step)
  assert.match(voice(8, pier), /shadow held/)
  assert.equal(count(), 0)
  pier.undo()
  assert.equal(count(), 1)
  assert.match(voice(8, pier), /pier/)
  const pair = new Run(board(12), 0)
  pair.land(pair.begin())
  assert.match(voice(12, pair), /turn, Tara/)
  pair.land(pair.begin())
  assert.match(voice(12, pair), /you, Chutki/)
  pair.undo()
  assert.match(voice(12, pair), /turn, Tara/)
})
