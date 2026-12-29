import test from 'node:test'
import assert from 'node:assert/strict'
import { examples } from '../src/paths.mjs'
import { inspect } from '../src/boats.mjs'
test('A proposed minimum mask keeps one trace and pinpoints every rejected departure', () => {
  for (const draft of ['..oGo.ooooo.S...0', '.Goo.o.ooo..SooT1']) {
    const { unique, wins } = inspect(draft)
    const traces = examples(draft, unique)
    assert.equal(traces.length, Math.min(32, wins))
    assert.equal(new Set(traces.map((t) => t.cells.join(','))).size, traces.length)
    if (unique) {
      assert.equal(traces.filter((t) => t.fail === -1).length, 1)
      assert.deepEqual(examples(unique), [traces[0]])
      assert.deepEqual(examples(draft, unique, 1), [traces[0]])
      for (const { cells, fail } of traces.slice(1)) assert.match(unique[cells[fail]], /[x+]/)
    }
  }
})
test('No phantom trails on an empty lake or a malformed share', () => {
  assert.deepEqual(examples('...G........S...0'), [])
  assert.throws(() => examples('invalid'))
})
