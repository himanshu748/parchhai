import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lensFraming } from '../src/framing.mjs'

test('portrait gameplay frames more of the bridge without changing landscape or replay', () => {
  const portrait = 390 / 844
  const expanded = lensFraming(portrait, true, 0)
  assert.ok(expanded.lead > 0.41 && expanded.lead < 0.44)
  assert.ok(expanded.distance > 3.94 / portrait)
  assert.deepEqual(lensFraming(16 / 9, true, 0), { lead: 0.15 / (16 / 9), distance: 6.45 })
  assert.deepEqual(lensFraming(portrait, false, 0), {
    lead: 0.24,
    distance: 4.93 / portrait,
  })
})

test('square-to-portrait transition does not snap the camera', () => {
  const a = lensFraming(0.85, true, 0)
  const b = lensFraming(0.849, true, 0)
  assert.ok(Math.abs(a.lead - b.lead) < 0.005)
  assert.ok(Math.abs(a.distance - b.distance) < 0.01)
})
