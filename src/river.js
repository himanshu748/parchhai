import { recordWake, wakeBook, wakeAt, splitText } from './wake.mjs'
import { advance, courses, launch, point, aimLamp } from './current.mjs'
import { riverPaint, chart } from './river-paint.js'
import { el, reduced } from './ui.js'
import { prepareShore, warmBoard } from './assets.js'
import { ensurePainting } from './paintings.js'
import { shoreName } from './shores.js'
import { paint, breeze } from './city.js'
export function createRiver({ sound, storage, home, journey }) {
  const panel = el('post'),
    canvas = el('riverCanvas'),
    c = canvas.getContext('2d'),
    keys = new Set()
  const wakes = wakeBook(storage)
  let state, last, paused, pointer, done, main, recorder, rival, split, racing
  function pace() {
    const hasRival = !!rival && racing
    const toggle = el('paceToggle')
    toggle.hidden = !rival || done
    toggle.setAttribute('aria-pressed', String(hasRival))
    toggle.textContent = hasRival ? 'Hide wake' : 'Race wake'
    const text = el('pace')
    text.textContent = hasRival
      ? split || 'Your wake  ·  ' + (rival.time / 1000).toFixed(2) + ' s'
      : ''
    text.hidden = !hasRival
  }
  const stop = () => {
    keys.clear()
    pointer = null
    last = null
  }
  let weatherAt = -Infinity
  function resize() {
    weatherAt = -Infinity
    const d = Math.min(1.4, devicePixelRatio, Math.sqrt(1600000 / (innerWidth * innerHeight)))
    const width = Math.round(innerWidth * d),
      height = Math.round(innerHeight * d)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    c.setTransform(d, 0, 0, d, 0, 0)
    paint(false, courses[state.course].stage)
    draw()
  }
  function draw() {
    if (weatherAt === -Infinity || (!reduced && state.t - weatherAt >= 0.062)) {
      breeze(reduced ? 0 : state.t, state.lit / courses[state.course].lights.length, reduced)
      weatherAt = state.t
    }
    riverPaint(
      c,
      state,
      innerWidth,
      innerHeight,
      reduced,
      racing && state.started && !reduced ? wakeAt(rival, state.t) : null,
    )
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
          : state.breeze
            ? state.chain > 1
              ? 'Tailwind  × ' + state.chain
              : 'Tailwind'
            : state.gustWindow
              ? 'Aim now for a tailwind'
              : !state.started
                ? 'Sail to the glowing lamp'
                : state.lit
                  ? 'Follow the next light'
                  : 'Keep clear of the lotuses'
  }
  function open(course = 0, story = false, race = !story) {
    main = story
    stop()
    done = paused = false
    recorder = recordWake(course)
    rival = wakes.best(course)
    racing = race
    split = ''
    pace()
    el('riverRetry').hidden = false
    state = launch(course)
    el('home').hidden = true
    el('riverEnd').hidden = true
    panel.hidden = false
    el('riverPause').textContent = 'Pause'
    el('riverSkip').textContent = story ? 'Skip to chapter 1' : 'Return home'
    el('riverHelp').textContent = matchMedia('(pointer: coarse)').matches
      ? 'Tap the water or drag to steer'
      : 'Click to sail or steer with arrow keys'
    if (course > 0 || rival)
      el('riverHelp').textContent = 'Turn at each lamp to catch a tailwind'
    el('riverBar').hidden = el('riverPause').hidden = el('riverHead').hidden = false
    status()
    sound.cue('lake')
    resize()
    if (story) {
      prepareShore()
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
    if (next) {
      warmBoard()
      journey()
    } else home()
  }
  function finish() {
    done = true
    stop()
    if (main) warmBoard()
    const i = state.course
    const run = recorder.finish(state.snags)
    const time = run.time / 1000
    const better = wakes.submit(run)
    el('riverRetry').hidden = el('paceToggle').hidden = true
    chart(el('passage'), run, rival && racing ? rival : null)
    const steps = []
    if (state.longest)
      steps.push(state.longest === 1 ? 'Tailwind' : 'Tailwind × ' + state.longest)
    if (racing && rival) steps.push(splitText(run.time - rival.time))
    el('sailing').textContent = steps.join('   ·   ')
    el('sailing').hidden = !steps.length
    el('retryPost').textContent = 'Race your wake'
    el('retryPost').title = better
      ? 'Replay against this crossing'
      : 'Replay against your best crossing'
    const key = 'parchhai.post.' + i
    let best = null
    try {
      best = Number(storage?.getItem(key))
      if (!Number.isFinite(best) || best <= 0) best = null
      if (!state.snags && (!best || best > time)) {
        storage?.setItem(key, time)
        best = time
      }
    } catch {}
    el('riverScore').textContent =
      time.toFixed(2) +
      ' s  ·  ' +
      (state.snags
        ? state.snags + ' lotus ' + (state.snags === 1 ? 'snag' : 'snags')
        : 'Clear passage') +
      (best && (state.snags || best < time)
        ? '  ·  Best clean ' + best.toFixed(2) + ' s'
        : '')
    el('letter').textContent = courses[i].reply
    el('riverBar').hidden = el('riverPause').hidden = el('riverHead').hidden = true
    canvas.tabIndex = -1
    el('riverEnd').hidden = false
    el('morePost').hidden = i === courses.length - 1
    el('morePost').textContent = courses[i + 1]?.name || ''
    el('onward').textContent = main ? 'Cross on foot' : 'Continue journey'
    el('riverEnd').prepend(
      el('passage'),
      el('letter'),
      el('sailing'),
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
    const wind = !!state.breeze,
      windowOpen = !!state.gustWindow,
      links = state.links
    const slow = !!state.drag
    advance(state, !moving || last === null ? 0 : Math.max(0, (now - last) / 1000), dx, dy)
    last = now
    if (state.started) recorder.observe(state, state.t)
    if (lit !== state.lit) {
      weatherAt = -Infinity
      if (rival) split = splitText(Math.round(state.t * 1000) - rival.splits[lit])
      pace()
    }
    if (state.links > links) sound.splash(state.x * 2 - 1, false)
    if (lit !== state.lit) sound.fx([392, 493, 587, 784, 987][lit], 1)
    if (snags !== state.snags) sound.splash(0, false)
    if (
      lit !== state.lit ||
      moving !== state.started ||
      slow !== !!state.drag ||
      wind !== !!state.breeze ||
      windowOpen !== !!state.gustWindow
    )
      status()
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
    if (!state.started) last = null
    point(
      state,
      ...aimLamp(
        state,
        e.clientX / innerWidth,
        e.clientY / innerHeight,
        innerWidth,
        innerHeight,
      ),
    )
    if (last === null) status()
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
    if (panel.hidden || e.ctrlKey || e.altKey || e.metaKey) return
    const k = e.key.toLowerCase()
    if (k === 'r') {
      if (!e.repeat) open(state.course, main, done || racing)
      e.preventDefault()
      return
    }
    if (done) return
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
  el('paceToggle').onclick = () => {
    racing = !racing
    pace()
    draw()
  }
  el('riverRetry').onclick = () => open(state.course, main, racing)
  el('riverPause').onclick = pause
  el('riverHome').onclick = () => exit(false)
  el('riverSkip').onclick = () => exit(main)
  el('onward').onclick = () => exit(true)
  el('retryPost').onclick = () => open(state.course, main, true)
  el('morePost').onclick = () => open(state.course + 1, main, true)
  return {
    get active() {
      return !panel.hidden
    },
    open,
    resize,
    frame,
  }
}
