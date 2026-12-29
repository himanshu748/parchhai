import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bankPan, stepAt } from '../src/footfall.mjs'
test('Step contacts match the six alternating hem poses. Landing has a separate sound.', () => {
  for (const fps of [15, 30, 60, 120]) {
    const contacts = new Set()
    for (let i = 0; i <= fps; i++) {
      const t = i / fps
      contacts.add(stepAt(t * t * (3 - 2 * t)))
    }
    assert.deepEqual([...contacts], [0, 1, 2, 3, 4, 5])
  }
})
test('The splash stays at the departing bank even when the next sister stands elsewhere.', () => {
  const west = { x: 0 },
    east = { x: 3 },
    board = [west, east]
  assert.equal(bankPan(board, west, east, 0), -1)
  assert.equal(bankPan(board, west, east, 1), 1)
  assert.equal(bankPan(board, east, west, 0.5), 0)
  assert.equal(bankPan([west], west, west, 0.5), 0)
})
