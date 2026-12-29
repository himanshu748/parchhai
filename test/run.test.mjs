import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, board, remaining, solve } from '../src/levels.mjs'
import { Run } from '../src/run.mjs'
import { createProgress } from '../src/progress.mjs'
import { lake } from '../src/daily.mjs'

function memory() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  }
}
const campaign = (i) => new Run(board(i), i ? 6 : 0)
function cross(run, dir) {
  assert.ok(run.turn(dir))
  const n = run.route.length
  const step = run.begin()
  assert.ok(step)
  assert.equal(run.route.length, n)
  assert.ok(run.land(step))
  assert.equal(run.route.length, n + 1)
  assert.equal(run.past.length + run.cells.players, run.route.length)
}
function finish(run) {
  const path = solve(run.cells, run.route)
  assert.ok(path)
  for (const dir of path) cross(run, dir)
  assert.ok(run.won)
  return run
}

test('a cancelled, duplicate or foreign landing cannot spend a turn', () => {
  const a = campaign(0),
    b = campaign(0)
  assert.equal(a.begin(), null)
  assert.equal(a.turn(NaN), false)
  assert.ok(a.turn(-15))
  const move = a.begin()
  assert.equal(b.land(move), false)
  assert.equal(a.begin(), null)
  assert.equal(a.turn(3), false)
  assert.equal(a.hint(), null)
  assert.equal(a.undo(), false)
  assert.equal(a.bookmark(0), null)
  assert.ok(a.land(move))
  assert.equal(a.land(move), false)
  assert.equal(a.past.length, 1)
  assert.equal(finish(a).gold, true)
  assert.equal(a.undo(), false)
  assert.equal(a.begin(), null)
})

test('all campaign landings round-trip, directions and both actors included', () => {
  let steps = 0
  for (let i = 0; i < levels.length; i++) {
    const r = campaign(i)
    for (const dir of solve(r.cells, r.route)) {
      cross(r, dir)
      steps++
      const data = r.bookmark(i)
      if (r.won) {
        assert.equal(data, null)
        break
      }
      const restored = Run.restore(JSON.parse(JSON.stringify(data)))
      assert.deepEqual(restored.bookmark(i), data)
      assert.deepEqual(
        restored.route.map((t) => t.id),
        r.route.map((t) => t.id),
      )
      assert.equal(remaining(restored.cells, restored.route), remaining(r.cells, r.route))
      assert.notEqual(restored.cells, r.cells)
      data.moves.length = 0
      assert.ok(r.past.length)
    }
    assert.ok(r.gold)
  }
  assert.equal(steps, 129)
})

test('invalid and finished saves are safely rejected', () => {
  const healthy = { i: 0, dir: 1, moves: [1], undos: 0, hints: 0 }
  for (const values of [
    { i: 16 },
    { i: '0' },
    { dir: -1 },
    { dir: 8 },
    { dir: 1.5 },
    { moves: [1, 1] },
    { moves: [0] },
    { moves: [] },
    { moves: [null] },
    { moves: [NaN] },
    { moves: null },
    { moves: ['1'] },
    { undos: -1 },
    { hints: Infinity },
  ]) {
    assert.equal(Run.restore({ ...healthy, ...values }), null)
  }
  assert.equal(Run.restore(null), null)
  const db = memory()
  db.setItem('parchhai.v2', '{')
  db.setItem('parchhai.run', 'false')
  db.setItem('parchhai.v1', '3')
  const saved = createProgress(db)
  assert.equal(saved.next, 3)
  assert.equal(saved.latest, null)
})

test('a hint, undo and a refunded long shadow survive a reload', () => {
  const r = campaign(8)
  const start = r.cells.limit
  r.hint()
  assert.equal(r.target.kind, 'o')
  cross(r, r.dir)
  assert.equal(remaining(r.cells, r.route), start - 1)
  assert.ok(r.undo(7))
  assert.equal(remaining(r.cells, r.route), start)
  assert.equal(r.undos, 1)
  cross(r, r.dir)
  const restored = Run.restore(r.bookmark(8))
  assert.equal(restored.hints, 1)
  assert.equal(restored.undos, 1)
  assert.equal(finish(restored).gold, false)
})

test('rewind takes the shortest route back to a solvable position', () => {
  const r = campaign(1)
  cross(r, 0)
  assert.equal(r.hint(), null)
  assert.equal(r.rewind, 1)
  assert.ok(r.undo(r.rewind))
  assert.ok(solve(r.cells, r.route))
  assert.equal(r.rewind, 0)
})

test('alternating chapters preserve independent saves and older gold', () => {
  const db = memory()
  let state = createProgress(db)
  for (const i of [0, 1, 15]) {
    const run = campaign(i)
    cross(run, solve(run.cells, run.route)[0])
    state.save(i, run)
  }
  state = createProgress(db)
  assert.equal(state.latest.i, 15)
  const r = Run.restore(state.resume(1))
  state.finish(1, finish(r))
  assert.equal(state.next, 0)
  assert.equal(state.latest.i, 15)
  const retry = campaign(1)
  retry.hint()
  state.finish(1, finish(retry))
  state.finish(0, finish(Run.restore(state.resume(0))))
  state = createProgress(db)
  assert.equal(state.next, 2)
  assert.ok(state.gold.has(1))
  assert.ok(state.resume(15))
  assert.equal(state.resume(1), undefined)
  assert.equal(state.resume(0), undefined)
  state.forget(15)
  assert.equal(state.latest, null)
})

test('daily, historical and custom boards cannot overwrite campaign saves', () => {
  const db = memory(),
    state = createProgress(db)
  const first = campaign(0)
  cross(first, 1)
  state.save(0, first)
  const fixed = Date.UTC(2027, 0, 3)
  for (const delta of [0, 0, -1]) {
    const day = lake(fixed + delta * 86400000)
    const r = new Run(day.cells, 6)
    if (state.daily) r.hint()
    state.finish(day.theme, finish(r), day)
  }
  state.finish(12, finish(campaign(0)), { boat: 'local' })
  assert.deepEqual(createProgress(db).daily, { date: '2027-01-03', gold: true })
  assert.deepEqual(state.latest, first.bookmark(0))
  assert.equal(state.cleared.size, 0)
})

test('denied storage and quota failures leave in-memory saves usable', () => {
  const denied = () => {
    throw new Error('unavailable')
  }
  for (const backend of [
    undefined,
    { getItem: denied, setItem: denied, removeItem: denied },
  ]) {
    const state = createProgress(backend),
      r = campaign(0)
    cross(r, 1)
    state.save(0, r)
    assert.equal(state.durable, false)
    assert.equal(state.latest.i, 0)
    state.finish(0, finish(r))
    assert.equal(state.latest, null)
    assert.equal(state.next, 1)
    assert.ok(state.gold.has(0))
  }
})

test('a hint before walking and a rewind to the first stone persist until restart', () => {
  for (const help of ['hint', 'undo']) {
    const db = memory()
    const state = createProgress(db)
    const first = campaign(0)
    if (help === 'hint') first.hint()
    else {
      cross(first, 1)
      first.undo()
    }
    assert.equal(first.past.length, 0)
    state.save(0, first)
    const loaded = createProgress(db)
    const run = Run.restore(loaded.latest)
    assert.equal(run.dir, 1)
    assert.equal(finish(run).gold, false)
    loaded.forget(0)
    assert.equal(createProgress(db).latest, null)
    assert.equal(finish(campaign(0)).gold, true)
  }
})
