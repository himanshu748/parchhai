import test from 'node:test'
import assert from 'node:assert/strict'

globalThis.matchMedia = () => ({ matches: false })
const { createLens } = await import('../src/lens.js')

function fixture({ mobile = false, supported = true } = {}) {
  const events = new Map()
  const attributes = new Map()
  const span = {}
  const classes = new Set()
  const world = {
    addEventListener: (name, fn) => events.set(name, fn),
    setPointerCapture() {},
  }
  const button = {
    setAttribute: (key, value) => attributes.set(key, value),
    querySelector: () => span,
  }
  globalThis.document = {
    getElementById: (id) => ({ world, waterView: button, play: { hidden: false } })[id],
    body: {
      classList: {
        toggle: (name, enabled) => (enabled ? classes.add(name) : classes.delete(name)),
      },
    },
  }
  globalThis.window = { addEventListener() {} }
  globalThis.innerWidth = mobile ? 390 : 960
  globalThis.innerHeight = mobile ? 844 : 540
  const changes = []
  let locked = false
  const lens = createLens(
    (rotate) => changes.push(rotate),
    () => locked,
    () => supported,
  )
  lens.reset()
  return {
    lens,
    button,
    attributes,
    span,
    classes,
    events,
    changes,
    lock: (v) => (locked = v),
  }
}

test('desktop and mobile water view retain orbit after ordinary crossings; win returns overhead', () => {
  for (const mobile of [false, true]) {
    const { lens, attributes, span, classes, events, lock } = fixture({ mobile })
    lens.toggle()
    assert.equal(attributes.get('aria-pressed'), 'true')
    assert.equal(span.textContent, 'Overhead')
    assert.ok(classes.has('closeup'))
    events.get('pointerdown')({
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 50,
      clientY: 80,
    })
    events.get('pointermove')({ pointerId: 1, clientX: 90, clientY: 130 })
    const orbit = { ...lens.view }
    lock(true)
    lens.toggle()
    assert.deepEqual(lens.view, orbit)
    lock(false)
    assert.equal(lens.landed(false), false)
    events.get('pointermove')({ pointerId: 1, clientX: 160, clientY: 110 })
    assert.deepEqual(lens.view, orbit)
    assert.equal(lens.landed(false), false)
    assert.deepEqual(lens.view, orbit)
    assert.equal(lens.landed(true), true)
    assert.equal(lens.view, null)
    assert.equal(attributes.get('aria-pressed'), 'false')
    assert.equal(span.textContent, 'Water view')
    assert.ok(!classes.has('closeup'))
  }
})

test('manual overhead and unsupported WebGL preserve the original non-water interaction', () => {
  const { lens, changes } = fixture()
  lens.toggle()
  lens.toggle()
  assert.equal(lens.view, null)
  assert.equal(changes.length, 2)
  assert.equal(lens.landed(false), false)
  assert.equal(lens.landed(true), false)
  const unsupported = fixture({ supported: false })
  assert.equal(unsupported.button.hidden, true)
  unsupported.lens.toggle()
  assert.equal(unsupported.lens.view, null)
  assert.deepEqual(unsupported.changes, [])
})

test('entry can frame the opening during a fade without synthesizing a toggle', () => {
  const { lens, lock, changes } = fixture()
  lock(true)
  lens.open()
  assert.equal(lens.view.approach, 1)
  assert.deepEqual(changes, [])
  const unsupported = fixture({ supported: false })
  unsupported.lens.open()
  assert.equal(unsupported.lens.view, null)
})
