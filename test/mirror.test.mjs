import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reflectionBudget, reflectionSize } from '../src/mirror.mjs'
test('Only sustained slow live frames trim reflections. View changes always redraw.', () => {
  const b = reflectionBudget()
  for (let i = 0; i < 15; i++) b.update(0.11, false)
  assert.equal(b.limited, false)
  for (let i = 0; i < 3; i++) b.update(0.09, true)
  assert.equal(b.limited, false)
  b.update(0.09, true)
  assert.equal(b.limited, true)
  assert.equal(b.refresh(1, false), true)
  assert.equal(b.refresh(1.07, false), false)
  assert.equal(b.refresh(1.08, true), true)
  assert.equal(b.refresh(1.21, false), false)
  assert.equal(b.refresh(1.31, false), true)
  assert.equal(b.refresh(0, false), true)
  for (let i = 0; i < 30; i++) b.update(0.032, true)
  assert.equal(b.limited, false)
  assert.equal(b.refresh(0.01, false), true)
})
test('A replay clears the slow live lens state', () => {
  const b = reflectionBudget()
  for (let i = 0; i < 5; i++) b.update(0.08, true)
  assert.ok(b.limited)
  b.update(0.08, false)
  assert.equal(b.limited, false)
})

test('slow reflections shed 56% of pixels without reducing main view or replay quality', () => {
  for (const aspect of [390 / 844, 16 / 9]) {
    const full = reflectionSize(aspect, false)
    const lean = reflectionSize(aspect, true)
    assert.equal(full[0] / full[1], lean[0] / lean[1])
    assert.equal(full[0] * full[1], 129600)
    assert.equal(lean[0] * lean[1], 57600)
  }
})

test('stationary full quality reuses idle frames, and movement or time reset breaks reuse', () => {
  const b = reflectionBudget()
  assert.equal(b.refresh(1, false), true)
  assert.equal(b.refresh(1.033, false), false)
  assert.equal(b.refresh(1.066, false), false)
  assert.equal(b.refresh(1.099, false), true)
  assert.equal(b.refresh(1.11, true), true)
  assert.equal(b.refresh(1.12, true), true)
  assert.equal(b.refresh(0, false), true)
  assert.equal(b.refresh(0, false), false)
})

test('a slow idle renderer skips a second clear even on very long frames', () => {
  const b = reflectionBudget()
  for (let i = 0; i < 5; i++) b.update(0.15, true)
  assert.deepEqual(
    [1, 1.6, 2.2, 2.8].map((t) => b.refresh(t, false)),
    [true, false, true, false],
  )
  assert.equal(b.refresh(2.81, true), true)
})
