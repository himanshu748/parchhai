import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lensFraming, firstLightFraming } from '../src/framing.mjs'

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

test('First Light holds the same pose across landings and immediate follow-up taps', () => {
  for (const aspect of [320 / 844, 390 / 844, 768 / 1024, 16 / 9]) {
    const pose = (phase, age, end = false) =>
      firstLightFraming(aspect, age, { phase, end }, 0)
    assert.deepEqual(pose(1, 1), pose(0, 0))
    assert.deepEqual(pose(1, 1), pose(0, 0, true))
    assert.deepEqual(pose(0, 0), pose(0, 0.32))
    assert.deepEqual(pose(0, 0), pose(0.25, 0.23))
    assert.ok(pose(0, 0).trail < 0 && pose(0, 1).trail > 0)
  }
})

test('First Light keeps the Keeper in portrait during manual orbit and honours reduced motion', () => {
  for (const aspect of [0.32, 0.46, 0.7, 1, 1.9]) {
    for (let i = 0; i < 64; i++) {
      const turn = (i * Math.PI) / 32
      const reduced = (phase, age) =>
        firstLightFraming(aspect, age, { phase, reduced: true }, turn)
      assert.deepEqual(reduced(0.7, 1), reduced(0, 0))
      for (const phase of [0, 0.25, 0.6, 0.95, 1]) {
        const { yaw, distance, trail } = firstLightFraming(aspect, 1, { phase }, turn)
        const span = Math.abs(trail * (Math.sin(yaw) + Math.cos(yaw)))
        const depth = Math.abs(trail * (Math.sin(yaw) - Math.cos(yaw)))
        assert.ok(span <= 0.681 * (distance - depth) * aspect * Math.tan(Math.PI / 10))
      }
    }
  }
})
