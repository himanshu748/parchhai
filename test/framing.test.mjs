import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lensFraming } from '../src/framing.mjs'

test('live framing leaves space for the HUD without changing replay', () => {
  const portrait = 390 / 844
  const expanded = lensFraming(portrait, true, 0)
  assert.ok(expanded.lead > 0.41 && expanded.lead < 0.44)
  assert.ok(expanded.distance > 3.94 / portrait)
  assert.deepEqual(lensFraming(16 / 9, true, 0), { lead: 0.38, distance: 9.4 })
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

test('a long diagonal does not pull the Keeper off a narrow screen', () => {
  const aspect = 390 / 844
  const span = Math.hypot(6, 6)
  for (let i = 0; i < 64; i++) {
    const lateral = span * Math.sin((Math.PI * i) / 32)
    const depth = span * Math.cos((Math.PI * i) / 32)
    const { lead, distance } = lensFraming(aspect, true, 0, lateral, depth)
    const width = (distance - depth * lead) * aspect * Math.tan(Math.PI / 10)
    assert.ok(lead * Math.abs(lateral) <= width * 0.751)
  }
})
