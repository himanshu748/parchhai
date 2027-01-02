import { handoff, passages } from './journey.mjs'
import { warmBoard } from './assets.js'
import { ensurePainting } from './paintings.js'
import { stepAt, bankPan } from './footfall.mjs'
import { createRiver } from './river.js'
import { createLens } from './lens.js'
import { patterns, weave, mending, mend } from './tugs.mjs'
import { woven } from './knots.mjs'
import { primer } from './primer.js'
import { vignette } from './vignette.js'
import { el, names, reduced, focusMode } from './ui.js'
import { Run } from './run.mjs'
import { createProgress } from './progress.mjs'
import { createBook } from './book.js'
import { createSound } from './sound.js'
import { createReplay } from './replay.js'
import { bindControls } from './controls.js'
import { showSteps } from './preview.js'
import { showTrace } from './trace.js'
import { refreshHud, explainHint } from './hud.js'
import { createThread } from './thread.js'
import { workshop } from './workshop.js'
import { unseal, inspect, seal, slip } from './boats.mjs'
import { lake } from './daily.mjs'
import { illustrate, souvenir, boatCard } from './album.js'
import { hideGallery, viewGallery } from './gallery.js'
import { paint, breeze } from './city.js'
import { levels, board, vectors, lamps, actor, next } from './levels.mjs'
import { setupBoard, fit, render, supportsFilm } from './stage.js'

let storage
try {
  storage = window.localStorage
} catch {}
const library = createProgress(storage)
const { cleared } = library
const sound = createSound()
const { fx, splash } = sound
const film = vignette(sound)
const replay = createReplay(sound, () => paint(false, stage))
if (location.protocol === 'https:' || location.protocol === 'http:') {
  const watch = el('watch3d'),
    video = el('previewClip'),
    trailer = el('trailer')
  watch.hidden = false
  watch.onclick = () => {
    trailer.showModal()
    video.src = new URL('gameplay.mp4', location.href).href
    sound.duck(true)
    video.play().catch(() => {})
  }
  trailer.onclose = () => {
    video.pause()
    sound.duck(false)
  }
}
const thread = createThread()
const lens = createLens(
  (rotate) => {
    dirty = true
    if (rotate) return
    controls.cancel()
    paint(false, stage, !!lens.view)
    update()
  },
  locked,
  supportsFilm,
)
function overhead() {
  if (!lens.view) return
  lens.reset()
  paint(false, stage)
  dirty = true
}
const { chapters, story } = createBook({
  library,
  dialog,
  close,
  choose: (i) => change(() => enter(i)),
})
let extra = null,
  active = false,
  modal = false,
  stage = 0,
  run = null,
  walk = null,
  busy = false,
  finished = 0
let svg =
  '<path d="M4 52H156M24 58h112M76 63h8"/><path fill="#fbd893" d="M59 52a21 21 0 0 1 42 0Z"/>'
for (let i = 0; i <= 24; i++)
  svg +=
    '<path d="M80 27V' +
    (i % 2 ? 21 : i % 4 ? 14 : 5) +
    '" transform="rotate(' +
    (i * 7.5 - 90) +
    ' 80 52)"/>'
el('seal').innerHTML = svg
function refreshLake() {
  const date = lake().date
  const last = library.daily
  const badge = last?.date === date ? (last.gold ? ' ◆' : ' ✓') : ''
  el('daily').textContent = 'Daily' + badge
  el('daily').title = date + ' · A new lake at midnight UTC'
}
function title(draw = true) {
  lens.reset()
  film.skip(false)
  sound.cue('title')
  const progress = library.next,
    bookmark = library.latest
  thread.clear()
  extra = null
  refreshLake()
  dirty = true
  active = false
  el('graphics').hidden = true
  close()
  walk = null
  el('world').hidden = el('play').hidden = true
  el('home').hidden = false
  el('start').querySelector('span').textContent = bookmark
    ? 'Resume  ·  ' + names[bookmark.i]
    : !progress
      ? 'Cross the lake'
      : progress === levels.length
        ? 'Play again'
        : 'Continue'
  for (const id of ['air', 'sky']) el(id).classList.remove('daybreak')
  if (draw) paint(true)
}
function change(fn) {
  if (busy) return
  controls.cancel()
  busy = true
  el('fade').style.opacity = 1
  setTimeout(
    () => {
      try {
        fn()
      } finally {
        busy = false
        el('fade').style.opacity = 0
      }
    },
    reduced ? 0 : 180,
  )
}
function close() {
  hideGallery()
  el('invitation').hidden =
    el('trace').hidden =
    el('postcard').hidden =
    el('illustration').hidden =
      true
  el('dialog').classList.remove('letter', 'passage', 'waterEnd')
  el('dialog').classList.remove('atlas', 'paused', 'reading', 'bookshelf', 'loom')
  for (let id of ['play', 'home']) el(id).inert = false
  el('sound').inert = false
  modal = false
  el('dialog').hidden = true
  dirty = true
}
function dialog(top, name, text, btn, fn, secondary, other) {
  el('dialog').classList.remove('atlas', 'paused', 'reading', 'bookshelf', 'loom')
  el('invitation').hidden =
    el('trace').hidden =
    el('postcard').hidden =
    el('illustration').hidden =
      true
  el('dialog').classList.remove('letter', 'passage', 'waterEnd')
  for (let id of ['play', 'home', 'sound']) el(id).inert = true
  modal = true
  el('dialog').hidden = false
  el('dialog').scrollTop = 0
  el('overline').textContent = top
  el('heading').textContent = name
  el('copy').textContent = text
  el('choices').replaceChildren()
  el('next').hidden = !btn
  el('next').textContent = btn
  el('next').onclick = fn
  el('dismiss').textContent = secondary
  el('dismiss').onclick = other
}
function pause() {
  if (locked()) return
  controls.cancel()
  if (lens.view) {
    overhead()
    update()
  }
  dialog(
    extra?.code ?? extra?.date ?? 'Chapter ' + names[stage],
    el('name').textContent,
    '',
    'Resume',
    close,
    extra?.tug != null
      ? 'Restart pattern'
      : extra?.boat
        ? 'Restart boat'
        : extra
          ? 'Restart daily'
          : 'Restart chapter',
    () => change(() => enter(stage, null, extra)),
  )
  el('dialog').classList.add('paused')
  primer(run, extra ? null : stage)
  let map = document.createElement('button')
  map.textContent =
    extra?.tug != null
      ? 'Choose a pattern'
      : extra?.boat
        ? 'Edit this boat'
        : 'Choose chapter'
  map.onclick =
    extra?.tug != null
      ? () => loom(extra.mend)
      : extra?.boat
        ? editBoat
        : () => chapters(Math.floor(stage / 4))
  el('choices').append(map)
  if (focusMode.keyboard) el('next').focus({ preventScroll: true })
}
function enter(i, saved = library.resume(i), day = null, opening = '') {
  sound.cue('lake')
  extra = day
  close()
  stage = i
  walk = null
  finished = 0
  const restored = !day && Run.restore(saved)
  run =
    restored ||
    new Run(
      day?.tug != null
        ? day.mend
          ? mend(day.tug)
          : weave(day.tug)
        : day?.boat
          ? slip(day.boat)
          : day
            ? lake(Date.parse(day.date)).cells
            : board(i),
      i === 0 ? 0 : 6,
    )
  if (opening && !restored) run.turn(1)
  const { cells, dir } = run
  thread.clear()
  try {
    setupBoard(cells, dir, day ? -1 : i)
  } catch (e) {
    console.error(e)
    dialog(
      'Graphics unavailable',
      'WebGL 2 required',
      'Open the game in a browser with hardware acceleration enabled.',
      '',
      null,
      'Return',
      title,
    )
    return
  }
  lens.reset()
  el('home').hidden = true
  el('world').hidden = el('play').hidden = false
  active = true
  el('graphics').hidden = !graphicsLost
  if (!day) {
    if (restored) library.save(i, run)
    else library.forget(i)
  }
  el('num').textContent =
    day?.tug != null
      ? day.code
      : day?.boat
        ? 'Boat  ·  ' + day.code
        : day
          ? day.date + ' · UTC'
          : 'Chapter  ' + names[i] + '  /  XVI'
  el('name').textContent =
    day?.tug != null
      ? day.name
      : day?.boat
        ? 'Paper Boats'
        : day
          ? 'Daily Lake'
          : levels[i][0]
  for (const id of ['air', 'sky']) el(id).classList.remove('daybreak')
  // Initial framing is part of entry, while user toggles are still locked.
  if (opening && supportsFilm() && (!reduced || opening === 'water')) lens.open()
  paint(false, i, !!lens.view)
  update()
  fx(434, 0.93)
}
function win() {
  const flawless = run.gold
  fx(610, 1.7)
  if (extra?.tug != null) {
    const n = extra.tug,
      last = n === (extra.mend ? mending : patterns).length - 1
    dialog(
      (flawless ? '◆ Gold  ·  ' : '') + extra.code,
      extra.name,
      extra.line,
      last ? 'Return to title' : 'Next pattern',
      last ? () => change(title) : () => startPattern(n + 1, extra.mend),
      flawless ? 'Play again' : 'Try for gold',
      () => startPattern(n, extra.mend),
    )
  } else if (extra?.boat) {
    dialog(
      (flawless ? '◆ Gold  ·  ' : '') + extra.code,
      'Paper Boats',
      extra.line,
      'Back to drawing',
      editBoat,
      flawless ? 'Play again' : 'Try for gold',
      () => change(() => enter(stage, null, extra)),
    )
  } else if (extra) {
    dialog(
      (flawless ? '◆ Gold  ·  ' : '') + extra.date,
      'Daily Lake',
      extra.line,
      'Return to title',
      () => change(title),
      flawless ? 'Play again' : 'Try for gold',
      () => change(() => enter(stage, null, extra)),
    )
  } else {
    return chapterLetter(flawless)
  }
  showLetter(flawless)
}
function showLetter(flawless) {
  el('dialog').classList.add('letter')
  illustrate(stage, !extra)
  el('invitation').hidden = !extra?.date
  if (extra?.date) {
    const draft = extra.map
    el('invitation').onclick = () => boatCard(draft, seal(draft))
  }
  el('postcard').hidden = false
  el('postcard').onclick = () =>
    souvenir(
      stage,
      extra?.code ?? extra?.date ?? names[stage],
      run.route,
      run.cells.players,
      flawless,
      extra,
    )
  showTrace(run, extra?.mend && extra.tug === mending.length - 1)
}
// Returning from the book must not award a chapter twice or touch its save.
function chapterLetter(flawless) {
  const progress = library.next
  const last = stage === levels.length - 1
  dialog(
    (flawless ? '◆ Gold  ·  ' : '') +
      (cleared.size === 16 ? 'All 16 complete' : cleared.size + ' of 16 complete'),
    last ? 'Daybreak' : levels[stage][0],
    passages[stage] ?? levels[stage][2],
    last
      ? progress === 16
        ? 'Return to title'
        : 'Continue journey'
      : 'To ' + levels[stage + 1][0],
    () => change(last && progress === 16 ? title : () => enter(last ? progress : stage + 1)),
    flawless ? 'Play again' : 'Try for gold',
    () => change(() => enter(stage)),
  )
  showLetter(flawless)
  if (!last) {
    el('dialog').classList.add('passage')
    el('openLetter').onclick = () => story(stage, () => chapterLetter(flawless))
  }
  if (cleared.size > 1) {
    el('dialog').classList.add('bookshelf')
    const read = el('readStory')
    read.disabled = false
    read.title = 'Read the pages you collected'
    read.onclick = () => story(Math.min(...cleared), () => chapterLetter(flawless))
  }
}
function update(message, aimed = false) {
  dirty = true
  refreshHud(run, { stage, extra, walk, finished, message, aimed, water: !!lens.view })
  showSteps(handoff(stage, run, extra))
  thread.sync(run, !!finished)
  el('waterView').disabled = !!walk || !!finished
  el('cross').title = lens.view
    ? 'Cross at water level. Switch to Overhead to preview the next turn.'
    : 'Tap to cross. Hold here or hold P to preview the next turn.'
  if (!extra && stage === 0 && run.target && !run.hints && !run.undos && !walk && !finished) {
    el('guide').textContent =
      (lens.view ? 'Drag to look' : 'Hold to preview') +
      (run.past.length ? '  ·  Hints & undo cost gold' : '  ·  Hints cost gold')
  } else if (lens.view) {
    if (!run.rewind)
      el('guide').textContent = walk || finished ? '' : 'Drag to look  ·  Overhead to aim'
  }
}
function saveRun() {
  if (!extra) library.save(stage, run)
}
function locked() {
  return (
    film.active ||
    !active ||
    graphicsLost ||
    modal ||
    busy ||
    walk ||
    finished ||
    controls.previewing
  )
}
// A second landing requires a deliberate two-stone drag. A key press can
// change direction only. Interruptions discard the unstarted leg.
function clearTurn() {
  if (walk) {
    walk.turn = null
    walk.follow = null
  }
}
window.addEventListener('blur', clearTurn)
window.addEventListener('resize', clearTurn)
function aim(n) {
  if (walk) {
    const timeLeft = walk.start + walk.duration - performance.now()
    if (
      !walk.follow &&
      !reduced &&
      !graphicsLost &&
      !document.hidden &&
      !modal &&
      !busy &&
      timeLeft <= 150 &&
      Math.abs(n - run.dir) === 1
    )
      walk.turn = n
    return
  }
  if (locked() || !run.turn(n)) return
  controls.cancel()
  saveRun()
  update(null, true)
  fx(run.target ? 614 : 304, 0.136)
}
function cross(follow = null, linked = false) {
  if (locked()) return
  const move = run.begin()
  if (!move) return
  controls.cancel()
  walk = {
    move,
    follow,
    from: actor(run.cells, run.route),
    step: 0,
    end: move.end,
    start: performance.now(),
    lastFrame: null,
    phase: 0,
    duration:
      follow || linked
        ? move.long
          ? 565
          : 375
        : lens.view
          ? move.long
            ? 1880
            : 1430
          : move.long
            ? 825
            : 545,
  }
  update()
  sound.cue('step', Math.sign(vectors[run.dir][0]))
  fx(180, 0.35)
}
function undo(n = 1) {
  if (locked() || !run.undo(n)) return
  controls.cancel()
  overhead()
  saveRun()
  update()
  fx(214, 0.31)
}
function help() {
  if (locked()) return
  controls.cancel()
  overhead()
  const path = run.hint()
  saveRun()
  update()
  explainHint(run, path)
  if (path) fx(614, 0.136)
}
function enterPattern(n, repair) {
  const { theme, line, name } = (repair ? mending : patterns)[n]
  const code = (repair ? 'The Mending' : 'Two Tugs') + ' · ' + names[n]
  enter(theme, null, { tug: n, mend: repair, code, line, name })
}
function startPattern(n, repair = false) {
  change(() => enterPattern(n, repair))
}
function loom(repair = false) {
  dialog(
    repair ? 'After the flood' : 'Before the flood',
    repair ? 'The Mending' : 'Two Tugs',
    repair
      ? 'Each sister crosses one diagonal of a ring. The knot earns one long shadow. Light every lamp and meet at the gate.'
      : 'Cross each ring on both short diagonals, once with each sister. Light every lamp and meet at the gate.',
    '',
    null,
    active ? 'Resume' : 'Back',
    close,
  )
  el('dialog').classList.add('loom')
  const box = el('choices')
  for (const [i, pattern] of (repair ? mending : patterns).entries()) {
    const button = document.createElement('button')
    button.onclick = () => startPattern(i, repair)
    const medal = (repair ? library.swallows : library.ribbons)[i]
    const label = document.createElement('small')
    label.textContent =
      names[i] +
      '  ·  ' +
      pattern.knots.length +
      (pattern.knots.length === 1 ? ' ring' : ' rings') +
      (medal === 2 ? ' ◆' : medal ? ' ✓' : '')
    button.append(label, pattern.name)
    if (medal) button.title = medal === 2 ? 'Gold' : 'Complete'
    box.append(button)
  }
  const swap = document.createElement('button')
  swap.id = 'swapTugs'
  swap.textContent = repair ? '← Two Tugs' : 'The Mending  ·  Four more puzzles →'
  swap.onclick = () => loom(!repair)
  box.append(swap)
  if (focusMode.keyboard) box.firstElementChild.focus({ preventScroll: true })
}
el('silk').onclick = () => loom()
function editBoat() {
  const draft = extra.boat
  change(() => {
    title()
    openBoats(draft)
  })
}
function playBoat(boat) {
  const code = seal(boat)
  const twin = boat.includes('T')
  const line = twin
    ? 'Two hands unfold the same sheet of paper.'
    : 'The lake fits in my pocket, folded into four.'
  change(() => enter(twin ? 14 : boat[16] === '0' ? 5 : 10, null, { boat, code, line }))
}
const openBoats = workshop(playBoat, fx)
const post = createRiver({ sound, storage, home: title, journey: () => beginJourney() })
// Night Post still offers the full boat prologue and opening scene.
const firstVisit = () => !library.latest && !library.next
el('nightPost').onclick = () => post.open(0, firstVisit(), true)
el('start').onclick = () => {
  if (!firstVisit()) return beginJourney()
  warmBoard()
  if (!reduced) ensurePainting('horizons')
  change(() => enter(0, null, null, 'first'))
}
const beginJourney = () =>
  change(() => {
    const opening = !library.latest && library.next % levels.length === 0
    enter(library.latest?.i ?? library.next % levels.length, library.latest)
    if (active && opening && !reduced && supportsFilm()) {
      paint(false, 0, true)
      film.start(false, () => {
        paint(false, 0)
        dirty = true
      })
    }
  })
el('daily').onclick = () => {
  const day = lake()
  const lines = [
    'A paper boat reaches the shore before I do.',
    'The tea stall opens. Two glasses wait on the sill.',
    'One more courtyard slips beneath the lilies.',
    'The first kite of the morning catches on the dome.',
    'In the still water, the city has twice as many windows.',
    'She waves from the other bank. This time I wave first.',
    'We walk home by different streets. Our shadows meet at the door.',
  ]
  day.line = lines[day.index % 7]
  change(() => enter(day.theme, null, day))
}
el('chapters').onclick = () => chapters()
el('rules').onclick = pause
el('reclaim').onclick = () => undo(run.rewind)
el('fresh').onclick = () => {
  if (!locked() && run.rewind) change(() => enter(stage, null, extra))
}
el('galleryBtn').onclick = () => viewGallery(dialog, close)
el('leaveLake').onclick = () => change(title)
el('homeBtn').onclick = () => {
  if (!locked()) change(title)
}
el('left').onclick = () => aim(run.dir - 1)
el('right').onclick = () => aim(run.dir + 1)

const toggleThread = () => {
  if (!locked()) {
    overhead()
    update()
    thread.toggle(run)
  }
}
el('status').onclick = toggleThread
const controls = bindControls({
  lens,
  getRun: () => run,
  state: () => ({ active, modal, busy: busy || (graphicsLost && active) }),
  locked,
  cross,
  aim,
  help,
  undo,
  pause,
  close,
  home: () => change(title),
  replay,
  toggleThread,
})
el('replay').onclick = () => {
  if (!busy && run?.won) {
    el('dialog').classList.remove('waterEnd')
    thread.clear()
    if (!reduced) paint(false, stage, true)
    replay.play(
      run,
      extra ? (extra.code ?? extra.date) : names[stage] + '  /  ' + levels[stage][0],
    )
  }
}
// Freeze elapsed animation time on background tabs and during WebGL resets.
// The renderer restores GPU state itself. The pending landing stays with Run.
let graphicsLost = false,
  suspendedAt = null
function updateVisibility() {
  const now = performance.now()
  if (document.hidden || graphicsLost) {
    clearTurn()
    if (suspendedAt === null) suspendedAt = now
    controls.cancel()
  } else if (suspendedAt !== null) {
    const away = now - suspendedAt
    film.resume(away)
    if (walk) {
      walk.start += away
      if (walk.lastFrame != null) walk.lastFrame += away
    }
    if (finished) finished += away
    suspendedAt = null
    dirty = true
  }
  replay.resetTime()
}
el('world').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  graphicsLost = true
  el('graphics').hidden = !active
  updateVisibility()
})
el('world').addEventListener('webglcontextrestored', () => {
  graphicsLost = false
  el('graphics').hidden = true
  updateVisibility()
})
el('returnFromLoss').onclick = () => {
  if (replay.active) replay.stop()
  change(title)
}
document.addEventListener('visibilitychange', () => {
  updateVisibility()
  if (!active && !document.hidden) refreshLake()
})
let old = 0,
  dirty = true
function frame(now) {
  requestAnimationFrame(frame)
  if (
    document.hidden ||
    el('trailer').open ||
    el('patterns').open ||
    (graphicsLost && active) ||
    now - old < (post.active || (active && (!reduced || walk)) ? 14 : 32)
  )
    return
  if (post.active) {
    old = now
    post.frame(now)
    return
  }
  if (film.active) {
    old = now
    breeze(now * 0.001, 0, false)
    film.frame(now)
    return
  }
  if (replay.active) {
    old = now
    if (dirty || !replay.paused) replay.frame(now)
    dirty = false
    return
  }
  if (!el('paper').hidden || modal || (reduced && !dirty && !walk && !finished)) return
  // Keep the slow drift when watching a still board, full speed while aiming.
  if (!walk && !finished && !dirty && now - old < (active ? 29 : 46)) return
  dirty = false
  const dt = Math.min(0.15, (now - old) / 1000)
  old = now
  const t = reduced ? 0 : now * 0.001
  const { cells, route } = run ?? {}
  breeze(t, active ? lamps(cells, route) / cells.total : 0, reduced)
  if (!active || modal) return
  if (walk) {
    // Shader compilation on a cold lake must not swallow the whole walk.
    if (lens.view && !reduced) {
      walk.start += Math.max(0, now - (walk.lastFrame ?? walk.start) - 150)
      walk.lastFrame = now
    }
    let f = Math.max(0, Math.min(1, (now - walk.start) / (reduced ? 65 : walk.duration)))
    walk.phase = f * f * (3 - 2 * f)
    if (!reduced && f < 1 && walk.duration > 1000) {
      const contact = stepAt(walk.phase)
      if (contact > walk.step) {
        walk.step = contact
        sound.footfall(bankPan(cells, walk.from, walk.end, walk.phase), 'cloth')
      }
    }
    if (f >= 1) {
      const knots = cells.knots && woven(cells, route)
      if (!run.land(walk.move)) throw new Error('Stale crossing')
      if (walk.turn != null && !run.won) run.turn(walk.turn)
      if (!reduced && walk.end.kind !== 'G') {
        const gem = el('gems').children[lamps(cells, route) - 1]
        gem.animate([{ scale: 0.65 }, { scale: 2, offset: 0.26 }, { scale: 1 }], {
          duration: 360,
          easing: 'ease-out',
        })
      }
      if (cells.knots && woven(cells, route) > knots) {
        if (cells.mend && !reduced)
          el('turn').animate(
            [
              { color: '#fff3ac', textShadow: '0 0 12px #ffb547' },
              { color: '#fff3ac', offset: 0.52 },
              {},
            ],
            { duration: 840 },
          )
        fx(871, 0.64)
        const landed = run
        setTimeout(() => {
          if (landed === run && active && !modal) fx(1166, 0.6)
        }, 152)
      }
      if (run.won) library.finish(stage, run, extra)
      else saveRun()
      sound.cue('lake', cells.players === 2 ? (route.length % 2 ? 1 : -1) : 0)
      sound.footfall(
        bankPan(cells, walk.from, walk.end, 1),
        walk.end.kind === 'G' ? 'gate' : 'stone',
      )
      splash(bankPan(cells, walk.from, walk.end, 0), walk.move.long)
      const follow = walk.follow
      walk = null
      if (!run.won) lens.landed(false)
      // Revalidate against the real landing before spending the second move.
      // Both landings use the same save, gold, undo and replay paths as taps.
      if (
        follow &&
        !locked() &&
        !run.won &&
        cells.players === 1 &&
        next(cells, route, follow.d) === follow.to &&
        run.turn(follow.d)
      ) {
        cross(null, true)
      } else if (run.won) {
        const sunrise = !extra && stage === levels.length - 1
        finished = now + (sunrise && !reduced ? 2100 : lens.view && !reduced ? 720 : 380)
        if (sunrise) {
          el('sky').classList.add('daybreak')
          el('air').classList.add('daybreak')
        }
        update('The gate opens.')
      } else {
        fx(cells.players === 2 && route.length % 2 === 0 ? 583 : 776, 1.05)
        update()
      }
    }
  }
  const showResult = finished && now > finished
  // Let the gate remain behind the next chapter prompt, even after
  // leaving the orbit controls. Replays and resizes can redraw overhead.
  const frameGate = showResult && !extra && stage === 0 && !!lens.view
  if (showResult && !frameGate && lens.landed(true)) paint(false, stage)
  render(t, dt, route, run.dir, run.target, walk, reduced, lens.view || false)
  if (showResult) {
    if (!extra && stage === levels.length - 1 && !reduced && supportsFilm()) {
      thread.clear()
      el('sky').classList.remove('daybreak')
      paint(false, 0, true)
      film.start(true, win)
    } else {
      win()
      if (frameGate) {
        lens.landed(true)
        el('dialog').classList.add('waterEnd')
      }
    }
  }
}
window.addEventListener('resize', () => {
  if (post.active) {
    post.resize()
    return
  }
  dirty = true
  el('dialog').classList.remove('waterEnd')
  paint(
    !active,
    film.active ? 0 : stage,
    film.active || !!lens.view || (replay.active && !reduced),
  )
  if (active && !graphicsLost) {
    const { route, dir } = run
    fit()
    if (!replay.active) {
      thread.resize(run)
      showSteps(handoff(stage, run, extra))
    }
    if (replay.active) {
      replay.resetTime()
      replay.frame(performance.now())
    } else if (modal) {
      render(reduced ? 0 : performance.now() / 1000, 0, route, dir, run.target, null, reduced)
    }
  }
})
window.addEventListener('artready', () => (dirty = true))
const link = /^#chapter=(1[0-6]|[1-9])$/.exec(location.hash)
const tug = /^#(tugs|mend)=([1-4])$/.exec(location.hash)
const waterStart = location.hash === '#water'
title(!waterStart && !link && !tug && location.hash !== '#river')
if (waterStart) enter(0, library.resume(0), null, 'water')
if (tug) enterPattern(Number(tug[2]) - 1, tug[1] === 'mend')
const hasBoat = location.hash.startsWith('#boat=')
if (hasBoat) {
  const draft = unseal(location.hash.slice(6))
  if (draft && inspect(draft).wins) playBoat(draft)
  else openBoats(null, 'This boat code is invalid. Open a code to try again.')
}
if (link) enter(Number(link[1]) - 1)
if (location.hash === '#daily') el('daily').click()
if (location.hash === '#collection') el('galleryBtn').click()
// Consume a launch link once so a refresh can offer the current save.
if (location.hash === '#river') post.open()
if (
  location.hash === '#river' ||
  waterStart ||
  tug ||
  hasBoat ||
  link ||
  location.hash === '#collection' ||
  location.hash === '#daily'
) {
  try {
    history.replaceState(null, '', location.href.split('#')[0])
  } catch {}
}
requestAnimationFrame(frame)
