import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, launch, courses, point, pads } from '../src/current.mjs'
for (let i = 0; i < courses.length; i++)
  test('Touch can deliver ' + courses[i].name + ' in every tide', () => {
    for (const fps of [10, 30, 60])
      for (const start of [0, 1, 3, 6]) {
        const s = launch(i)
        s.t = start
        for (const [j, [x, y]] of courses[i].lights.entries()) {
          point(s, x, y)
          for (let k = 0; k < fps * 4; k++) advance(s, 1 / fps, 0, 0)
          assert.equal(s.lit, j + 1)
        }
        const t = s.t
        advance(s, 0.1, 1, 1)
        assert.equal(s.t, t)
      }
  })
test('No unintended drift before input. Keyboard overrides a destination and stops at the bank.', () => {
  const s = launch()
  advance(s, 0.1, 0, 0)
  assert.equal(s.x, 0.5)
  point(s, 1, 1)
  for (let i = 0; i < 50; i++) advance(s, 0.1, -1, -1)
  assert.equal(s.goal, null)
  assert.equal(s.x, 0.105)
  assert.equal(s.y, 0.275)
  assert.ok(s.trail.length <= 20)
})
test('A lotus bed slows a boat temporarily and always allows escape', () => {
  const s = launch()
  point(s, ...pads(s)[0])
  for (let i = 0; i < 8; i++) advance(s, 0.1, 0, 0)
  assert.ok(s.snags > 0)
  for (let i = 0; i < 25; i++) advance(s, 0.1, -1, 0)
  assert.equal(s.drag, 0)
})
