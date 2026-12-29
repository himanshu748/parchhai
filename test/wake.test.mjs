import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, launch, courses, aimLamp, point, pads } from '../src/current.mjs'
import { recordWake, validWake, wakeAt, wakeBook, splitText } from '../src/wake.mjs'

function voyage(course = 0, fps = 60, delay = 0) {
  const s = launch(course),
    recorder = recordWake(course)
  const step = () => {
    advance(s, 1 / fps, 0, 0)
    recorder.observe(s, s.t)
  }
  for (let n = 0; n < fps * 2; n++) step()
  assert.equal(s.t, 0)
  for (const [i, lamp] of courses[course].lights.entries()) {
    if (i > 0) for (let n = 0; n < fps * delay; n++) step()
    point(s, ...lamp)
    for (let n = 0; n < fps * 5 && s.lit === i; n++) step()
    assert.equal(s.lit, i + 1)
  }
  const wake = recorder.finish(s.snags)
  assert.ok(validWake(wake, course))
  assert.equal(wake.time, Math.round(s.t * 1000))
  return { s, wake }
}
test('The clock waits for a first input. A fast turn earns wind and a slow turn still delivers.', () => {
  for (const fps of [10, 30, 60, 120]) {
    const a = voyage(0, fps),
      b = voyage(0, fps, 1)
    assert.equal(a.s.longest, 2)
    assert.equal(b.s.links, 0)
    assert.ok(a.wake.time < b.wake.time - 2000)
    for (let i = 1; i < courses.length; i++) voyage(i, fps)
  }
})
test('Tailwinds require a heading towards the next flame and only one can be earned per lamp', () => {
  const s = launch()
  point(s, ...courses[0].lights[0])
  for (let n = 0; n < 100 && !s.lit; n++) advance(s, 0.02, 0, 0)
  advance(s, 0.05, -1, 0)
  assert.equal(s.links, 0)
  for (let n = 0; n < 3; n++) advance(s, 0.05, 1, 0)
  assert.equal(s.links, 1)
  assert.ok(s.breeze)
  assert.equal(s.gustWindow, 0)
})
test('A tap near the flame aims at the active lamp. Free steering still reaches the others.', () => {
  const s = launch()
  assert.deepEqual(aimLamp(s, 0.32, 0.61, 390, 844), courses[0].lights[0])
  assert.deepEqual(aimLamp(s, 0.66, 0.51, 390, 844), [0.66, 0.51])
  s.lit++
  assert.deepEqual(aimLamp(s, 0.66, 0.51, 390, 844), courses[0].lights[1])
})
test('One continuous contact counts as a single snag even after the slowdown expires', () => {
  const s = launch()
  for (let n = 0; n < 190; n++) {
    ;[s.x, s.y] = pads(s)[0]
    point(s, s.x, s.y)
    advance(s, 0.01, 0, 0)
  }
  assert.equal(s.snags, 1)
  assert.equal(s.drag, 0)
})
test('Stored wakes interpolate, stop after delivery and never override a cleaner crossing', () => {
  const data = new Map()
  const disk = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) }
  const book = wakeBook(disk)
  const { wake } = voyage()
  const slow = voyage(0, 30, 1).wake
  assert.equal(book.submit({ ...wake, snags: 2 }), true)
  assert.equal(book.submit(slow), true)
  assert.equal(book.submit(wake), true)
  assert.equal(book.submit(slow), false)
  assert.equal(book.submit(wake), false)
  assert.deepEqual(wakeBook(disk).best(0), wake)
  assert.equal(wakeBook(disk).best(1), null)
  assert.equal(wakeAt(wake, -1), null)
  assert.equal(wakeAt(wake, 1000), null)
  assert.deepEqual(wakeAt(wake, 0), { x: 0.5, y: 0.795, vx: 0 })
  const [t, x, y, vx] = wake.frames[1]
  assert.deepEqual(wakeAt(wake, t / 1000), { x, y, vx })
  const first = wakeAt(wake, 0.01)
  assert.ok(x < first.x && first.x < 0.5)
  assert.equal(splitText(-245), '0.25 s ahead')
  assert.equal(splitText(0), 'Level with your wake')
  assert.equal(splitText(700), '0.70 s behind')
})
test('Bound very long recordings and ignore malformed saves or unavailable storage', () => {
  const r = recordWake(0),
    s = launch()
  for (let i = 1; i < 20000; i++) r.observe(s, i * 0.1)
  for (let i = 1; i <= 3; i++) {
    s.lit = i
    r.observe(s, 2000 + i)
  }
  const w = r.finish(1)
  assert.ok(validWake(w, 0))
  assert.ok(w.frames.length <= 900)
  assert.equal(
    validWake(
      {
        ...w,
        frames: [
          [0, 0.5, 0.7, 0],
          [w.time, 1.1, 0.4, 0],
        ],
      },
      0,
    ),
    false,
  )
  assert.equal(validWake({ ...w, splits: [3, 2, w.time] }, 0), false)
  assert.equal(validWake(w, 1), false)
  const book = wakeBook({
    getItem: () => '{bad',
    setItem: () => {
      throw Error('full')
    },
  })
  assert.equal(book.best(0), null)
  assert.equal(book.submit(w), true)
  assert.deepEqual(book.best(0), w)
})
