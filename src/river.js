import { advance, courses, launch, point } from './current.mjs'
import { riverPaint } from './river-paint.js'
import { el, reduced } from './ui.js'
import { warmBoard } from './assets.js'
import { ensurePainting } from './paintings.js'
import { shoreName } from './shores.js'
import { paint, breeze } from './city.js'
export function createRiver({ sound, storage, home, journey }) {
  const panel = el('post'),
    canvas = el('riverCanvas'),
    c = canvas.getContext('2d'),
    keys = new Set()
  let state, last, paused, startTime, pointer, done, main
  const stop = () => {
    keys.clear()
    pointer = null
    last = null
  }
  let weatherAt = -Infinity
  function resize() {
    weatherAt = -Infinity
    const d = Math.min(1.6, devicePixelRatio, Math.sqrt(1900000 / (innerWidth * innerHeight)))
    const width = Math.round(innerWidth * d),
      height = Math.round(innerHeight * d)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    c.setTransform(d, 0, 0, d, 0, 0)
    paint(false, courses[state.course].stage)
    draw()
  }
  function draw() {
    if (weatherAt === -Infinity || (!reduced && state.t - weatherAt >= 0.048)) {
      breeze(reduced ? 0 : state.t, state.lit / courses[state.course].lights.length, reduced)
      weatherAt = state.t
    }
    riverPaint(c, state, innerWidth, innerHeight, reduced)
  }
  function status() {
    const course = courses[state.course]
    el('postalCount').textContent =
      course.name + '   ·   ' + state.lit + ' / ' + course.lights.length
    el('riverNote').textContent =
      state.lit === course.lights.length
        ? 'Delivered'
        : state.drag
          ? 'The lotus stems slow you down'
          : !state.started
            ? 'Sail to the glowing lamp'
            : state.lit
              ? 'Follow the next light'
              : 'Keep clear of the lotuses'
  }
  function open(course = 0, story = false) {
    main = story
    stop()
    done = paused = false
    startTime = null
    state = launch(course)
    el('home').hidden = true
    el('riverEnd').hidden = true
    panel.hidden = false
    el('riverPause').textContent = 'Pause'
    el('riverSkip').textContent = story ? 'Skip to chapter 1' : 'Return home'
    el('riverHelp').textContent = matchMedia('(pointer: coarse)').matches
      ? 'Tap the water or drag to steer'
      : 'Click to sail or steer with arrow keys'
    el('riverBar').hidden = el('riverPause').hidden = el('riverHead').hidden = false
    status()
    sound.cue('lake')
    resize()
    if (story) {
      warmBoard()
      ensurePainting('horizons')
      ensurePainting(shoreName(innerWidth, innerHeight, 0))
    }
    canvas.tabIndex = 0
    canvas.focus({ preventScroll: true })
  }
  function exit(next) {
    if (panel.hidden) return
    stop()
    panel.hidden = true
    if (next) journey()
    else home()
  }
  function finish() {
    done = true
    stop()
    const i = state.course
    const time = Math.max(0, state.t - startTime)
    const key = 'parchhai.post.' + i
    let best = null
    try {
      best = Number(storage?.getItem(key))
      if (!state.snags && (!best || best > time)) {
        storage?.setItem(key, time)
        best = time
      }
    } catch {}
    el('riverScore').textContent =
      time.toFixed(1) +
      ' s  ·  ' +
      (state.snags
        ? state.snags + ' lotus ' + (state.snags === 1 ? 'snag' : 'snags')
        : 'Clear passage') +
      (best ? '  ·  Best clean ' + best.toFixed(1) + ' s' : '')
    el('letter').textContent = courses[i].reply
    el('riverBar').hidden = el('riverPause').hidden = el('riverHead').hidden = true
    canvas.tabIndex = -1
    el('riverEnd').hidden = false
    el('morePost').hidden = i === courses.length - 1
    el('morePost').textContent = courses[i + 1]?.name || ''
    el('onward').textContent = main ? 'Cross on foot' : 'Continue journey'
    el('riverEnd').prepend(
      el('letter'),
      el('riverScore'),
      main || i === courses.length - 1 ? el('onward') : el('morePost'),
    )
    for (const id of ['morePost', 'onward'])
      el(id).classList.toggle(
        'primary',
        id === (main || i === courses.length - 1 ? 'onward' : 'morePost'),
      )
    el('riverEnd').querySelector('.primary').focus({ preventScroll: true })
  }
  function frame(now) {
    if (done || paused || (reduced && !state.started && !keys.size)) return
    const lit = state.lit,
      snags = state.snags,
      moving = state.started
    const held = (k, a) => Number(keys.has(k) || keys.has(a))
    const dx = held('arrowright', 'd') - held('arrowleft', 'a'),
      dy = held('arrowdown', 's') - held('arrowup', 'w')
    if (startTime === null && (dx || dy || moving)) startTime = state.t
    const slow = !!state.drag
    advance(state, last === null ? 0 : (now - last) / 1000, dx, dy)
    last = now
    if (lit !== state.lit) weatherAt = -Infinity
    if (lit !== state.lit) sound.fx([392, 493, 587, 784, 987][lit], 1)
    if (snags !== state.snags) sound.splash(0, false)
    if (lit !== state.lit || moving !== state.started || slow !== !!state.drag) status()
    draw()
    if (state.lit === courses[state.course].lights.length) finish()
  }
  function pause() {
    if (done || panel.hidden) return
    paused = !paused
    stop()
    el('riverPause').textContent = paused ? 'Resume' : 'Pause'
    status()
    if (paused) el('riverNote').textContent = 'Paused'
  }
  const steer = (e) => {
    if (pointer !== e.pointerId || paused || done) return
    keys.clear()
    point(state, e.clientX / innerWidth, e.clientY / innerHeight)
    if (el('riverNote').textContent === 'Sail to the glowing lamp') status()
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || done || paused) return
    pointer = e.pointerId
    canvas.setPointerCapture(pointer)
    steer(e)
  }
  canvas.onpointermove = steer
  canvas.onlostpointercapture = () => {
    pointer = null
  }
  window.addEventListener('keydown', (e) => {
    if (panel.hidden || done || e.ctrlKey || e.altKey || e.metaKey) return
    const k = e.key.toLowerCase()
    if (k === 'escape' || k === 'p') {
      if (!e.repeat) pause()
      e.preventDefault()
      return
    }
    if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))
      return
    e.preventDefault()
    if (!paused) keys.add(k)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused && state?.started) pause()
  })
  el('riverPause').onclick = pause
  el('riverHome').onclick = () => exit(false)
  el('riverSkip').onclick = () => exit(main)
  el('onward').onclick = () => exit(true)
  el('retryPost').onclick = () => open(state.course, main)
  el('morePost').onclick = () => open(state.course + 1, main)
  return {
    get active() {
      return !panel.hidden
    },
    open,
    resize,
    frame,
  }
}
