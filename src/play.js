import { illustrate, souvenir } from './album.js'
import { hideGallery, viewGallery } from './gallery.js'
import { paint, breeze } from './city.js'
import {
  levels,
  board,
  vectors,
  next,
  solve,
  start,
  actor,
  distance,
  complete,
  lamps,
  remaining,
} from './levels.mjs'
import { setupBoard, fit, pick, render } from './stage.js'
const el = (id) => document.getElementById(id),
  reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const names = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
]
let active = false,
  modal = false,
  stage = 0,
  cells = [],
  route = [],
  past = [],
  dir = 0,
  walk = null,
  busy = false,
  progress = 0,
  finished = 0
try {
  progress = Math.min(
    levels.length,
    Math.max(0, Number(localStorage.getItem('parchhai.v1')) || 0),
  )
} catch {}
let cleared = new Set(Array.from({ length: progress }, (_, i) => i)),
  gold = new Set(),
  rewind = 0,
  hints = 0,
  undos = 0
try {
  const stats = JSON.parse(localStorage.getItem('parchhai.v2'))
  if (stats) {
    cleared = new Set(stats.cleared)
    gold = new Set(stats.gold)
  }
} catch {}
function checkpoint() {
  progress = 0
  while (cleared.has(progress) && progress < levels.length) progress++
}
checkpoint()
let audio,
  vol,
  on = false,
  noiseBuffer
function fx(hz = 500, decay = 0.2) {
  if (!on) return
  for (let r of [1, 2.74, 4.18]) {
    let osc = audio.createOscillator(),
      g = audio.createGain(),
      s = audio.currentTime
    osc.frequency.value = hz * r
    osc.frequency.exponentialRampToValueAtTime(hz * r * 0.936, s + decay)
    g.gain.setValueAtTime(0.0001, s)
    g.gain.exponentialRampToValueAtTime(0.118 / r, s + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, s + decay)
    osc.connect(g).connect(vol)
    osc.start()
    osc.stop(s + decay + 0.01)
  }
}
el('sound').onclick = () => {
  if (!audio) {
    audio = new AudioContext()
    vol = audio.createGain()
    vol.connect(audio.destination)
    let b = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate),
      arr = b.getChannelData(0)
    for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1
    noiseBuffer = b
    let n = audio.createBufferSource(),
      f = audio.createBiquadFilter(),
      g = audio.createGain()
    f.frequency.value = 350
    f.type = 'lowpass'
    g.gain.value = 0.044
    n.buffer = b
    n.loop = true
    n.connect(f).connect(g).connect(vol)
    n.start()
  }
  on = !on
  audio.resume()
  vol.gain.setTargetAtTime(on ? 1 : 0, audio.currentTime, 0.04)
  el('sound')
    .querySelector('use')
    .setAttribute('href', on ? '#speaker' : '#mute')
  el('sound').title = on ? 'Mute' : 'Turn on sound'
  el('sound').setAttribute('aria-label', el('sound').title)
  fx(570, 0.65)
}
// Each sinking stone displaces water. A filtered rush trails the impact.
function splash(pan, long) {
  if (!on) return
  const now = audio.currentTime
  const n = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain(),
    side = audio.createStereoPanner()
  side.pan.value = pan * 0.55
  n.buffer = noiseBuffer
  f.type = 'bandpass'
  f.Q.value = 0.72
  f.frequency.setValueAtTime(long ? 850 : 660, now)
  f.frequency.exponentialRampToValueAtTime(128, now + 0.55)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(long ? 0.18 : 0.12, now + 0.08)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.91)
  n.connect(f).connect(g).connect(side).connect(vol)
  n.start(now, Math.random() * 3, 0.94)
}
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
// Reconstruct a saved board by replaying legal directions. Never deserialize geometry.
let bookmark = null
try {
  const s = JSON.parse(localStorage.getItem('parchhai.run'))
  if (
    s &&
    Number.isInteger(s.i) &&
    levels[s.i] &&
    Array.isArray(s.moves) &&
    s.moves.length > 0 &&
    s.moves.length <= 16 &&
    Number.isInteger(s.dir) &&
    vectors[s.dir] &&
    [s.hints, s.undos].every((n) => Number.isSafeInteger(n) && n >= 0)
  ) {
    const b = board(s.i),
      r = start(b)
    for (const d of s.moves) {
      const c = Number.isInteger(d) && vectors[d] && next(b, r, d)
      if (!c) throw Error('Invalid bookmark')
      r.push(c)
    }
    if (!complete(b, r)) bookmark = s
  }
} catch {}
function saveRun() {
  bookmark =
    past.length && !complete(cells, route)
      ? { i: stage, moves: past.slice(), dir, hints, undos }
      : null
  try {
    if (bookmark) localStorage.setItem('parchhai.run', JSON.stringify(bookmark))
    else localStorage.removeItem('parchhai.run')
  } catch {}
}
function title() {
  dirty = true
  active = false
  close()
  walk = null
  el('world').hidden = el('play').hidden = true
  el('home').hidden = false
  el('start').querySelector('span').textContent = bookmark
    ? 'Resume  ·  ' + names[bookmark.i]
    : !progress
      ? 'Begin journey'
      : progress === levels.length
        ? 'Play again'
        : 'Continue'
  for (const id of ['air', 'sky']) el(id).classList.remove('daybreak')
  paint(true)
}
function change(fn) {
  if (busy) return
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
    reduced ? 0 : 340,
  )
}
function close() {
  hideGallery()
  el('trace').hidden = el('postcard').hidden = el('illustration').hidden = true
  el('dialog').classList.remove('letter')
  el('dialog').classList.remove('atlas', 'paused')
  for (let id of ['play', 'home']) el(id).inert = false
  el('sound').inert = false
  modal = false
  el('dialog').hidden = true
}
function dialog(top, name, text, btn, fn, secondary, other) {
  el('dialog').classList.remove('atlas', 'paused')
  el('trace').hidden = el('postcard').hidden = el('illustration').hidden = true
  el('dialog').classList.remove('letter')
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
function chapters(page = Math.floor((progress % levels.length) / 4)) {
  dialog(
    'Journey   ·   ' +
      cleared.size +
      ' / 16 complete    ·    ' +
      gold.size +
      ' gold',
    'Chapters',
    '',
    '',
    null,
    'Return',
    close,
  )
  el('dialog').classList.add('atlas')
  illustrate(page * 4)
  const rail = document.createElement('div')
  rail.className = 'acts'
  const desc = [
    'Learn to cast a bridge. Leave each stone only once.',
    'Gold crosses send you straight. Blue crosses send you diagonally.',
    'Stretch the shadow over water. Save a long crossing for when you need it.',
    'Move two Keepers in turns. Share one path to the same gate.',
  ]
  const namesOfActs = ['Sunrise', 'Signs', 'Dusk', 'Twins']
  for (let j = 0; j < 4; j++) {
    const tab = document.createElement('button')
    tab.textContent = namesOfActs[j]
    tab.ariaPressed = String(page === j)
    tab.onclick = () => chapters(j)
    rail.appendChild(tab)
  }
  el('choices').appendChild(rail)
  const rules = document.createElement('p')
  rules.textContent = desc[page]
  el('choices').appendChild(rules)
  for (let i = page * 4; i < page * 4 + 4; i++) {
    const button = document.createElement('button')
    button.innerHTML =
      '<small>' +
      names[i] +
      '</small><b>' +
      levels[i][0] +
      '</b><span>' +
      (gold.has(i)
        ? 'Gold ◆'
        : cleared.has(i)
          ? 'Cleared ✓'
          : i === progress
            ? 'Next →'
            : '→') +
      '</span>'
    const motif = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    motif.setAttribute('viewBox', '0 0 40 40')
    motif.setAttribute('aria-hidden', 'true')
    for (const c of board(i)) {
      const mark = document.createElementNS(motif.namespaceURI, 'circle')
      mark.setAttribute('cx', (4 - levels[i][1][0].length) * 5 + 5 + c.x * 10)
      mark.setAttribute('cy', (4 - levels[i][1].length) * 5 + 5 + c.z * 10)
      mark.setAttribute('r', 'SGT'.includes(c.kind) ? 3.8 : 1.95)
      mark.setAttribute(
        'fill',
        c.kind === 'G'
          ? '#ffe09f'
          : c.kind === 'S'
            ? '#ff9169'
            : c.kind === 'T'
              ? '#86e6ff'
              : '#e0c5ae91',
      )
      motif.append(mark)
    }
    button.querySelector('b').before(motif)
    button.onclick = () => change(() => enter(i))
    el('choices').appendChild(button)
  }
  let note = document.createElement('div')
  note.className = 'note'
  note.textContent = 'Earn gold by finishing without hints or undo.'
  el('choices').appendChild(note)
}
function pause() {
  if (locked()) return
  const rules = [
    'Visit each lamp once, then reach the dome. The stone behind you sinks. Tap a stone to aim and tap again to cross.',
  ]
  if (cells.some((c) => c.kind === 'x' || c.kind === '+'))
    rules.push('Leave + in a straight line and × diagonally.')
  if (cells.limit)
    rules.push(
      'A blue bridge skips one gap or sunken stone. Each costs one long shadow. Standing stones block the way.',
    )
  if (cells.players === 2)
    rules.push(
      'Move the marked Keeper. Turns alternate. Both must reach the gate and share any long shadows.',
    )
  dialog(
    'Chapter ' + names[stage],
    levels[stage][0],
    rules.join('\n'),
    'Resume',
    close,
    'Restart chapter',
    () => change(() => enter(stage)),
  )
  el('dialog').classList.add('paused')
  let map = document.createElement('button')
  map.textContent = 'Choose chapter'
  map.onclick = () => chapters(Math.floor(stage / 4))
  el('choices').append(map)
}
function showTrace() {
  const src = el('trace')
  src.hidden = false
  let paths = '',
    pts = ''
  const at = (c) => [18 + c.x * 30, 16 + c.z * 26]
  const w = 36 + 30 * Math.max(...cells.map((c) => c.x)),
    h = 32 + 26 * Math.max(...cells.map((c) => c.z))
  for (let i = cells.players; i < route.length; i++) {
    const c = route[i],
      from = route[i - cells.players],
      [x, y] = at(from),
      [X, Y] = at(c)
    const col = i % cells.players ? '#82ecff' : '#ffcd70'
    paths +=
      '<path pathLength="1" style="--delay:' +
      (i - cells.players) * 0.09 +
      's" stroke="' +
      col +
      '" d="M' +
      x +
      ' ' +
      y +
      'L' +
      X +
      ' ' +
      Y +
      '"/>'
  }
  for (const c of cells) {
    const [x, y] = at(c),
      start = 'ST'.includes(c.kind)
    pts +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (start || c.kind === 'G' ? 4.8 : 2.8) +
      '" fill="' +
      (c.kind === 'G'
        ? '#fff7cc'
        : c.kind === 'T'
          ? '#7ff4ff'
          : c.kind === 'S'
            ? '#ffcd70'
            : '#36213a') +
      '" stroke="#ffe4ae"/>'
  }
  src.innerHTML =
    '<svg viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" role="img" aria-label="Your completed path across the lake"><g stroke-width="2" fill="none">' +
    paths +
    '</g>' +
    pts +
    '</svg>'
}
function enter(i, saved = null) {
  close()
  stage = i
  cells = board(i)
  route = start(cells)
  rewind = hints = undos = 0
  past = []
  dir = i === 0 ? 0 : 6
  walk = null
  finished = 0
  if (saved) {
    past = saved.moves.slice()
    for (const d of past) route.push(next(cells, route, d))
    ;({ dir, hints, undos } = saved)
  }
  try {
    setupBoard(cells, dir)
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
  el('home').hidden = true
  el('world').hidden = el('play').hidden = false
  active = true
  el('num').textContent = 'Chapter  ' + names[i] + '  /  XVI'
  el('name').textContent = levels[i][0]
  for (const id of ['air', 'sky']) el(id).classList.remove('daybreak')
  paint(false, i)
  update()
  fx(434, 0.93)
}
function win() {
  cleared.add(stage)
  const flawless = !hints && !undos
  if (flawless) gold.add(stage)
  checkpoint()
  try {
    localStorage.setItem('parchhai.v1', Math.min(8, progress))
    localStorage.setItem(
      'parchhai.v2',
      JSON.stringify({ cleared: [...cleared], gold: [...gold] }),
    )
  } catch {}
  fx(610, 1.7)
  const last = stage === levels.length - 1
  dialog(
    (flawless ? '◆ Gold  ·  ' : '') +
      (cleared.size === 16
        ? 'All 16 complete'
        : cleared.size + ' of 16 complete'),
    last ? 'Daybreak' : levels[stage][0],
    levels[stage][2],
    last
      ? progress === 16
        ? 'Return to title'
        : 'Continue journey'
      : 'Next chapter',
    () =>
      change(
        last && progress === 16
          ? title
          : () => enter(last ? progress : stage + 1),
      ),
    flawless ? 'Play again' : 'Try for gold',
    () => change(() => enter(stage)),
  )
  el('dialog').classList.add('letter')
  illustrate(stage)
  el('postcard').hidden = false
  el('postcard').onclick = () =>
    souvenir(stage, names[stage], route, cells.players, flawless)
  showTrace()
}
function target() {
  return next(cells, route, dir)
}
function tip(message) {
  el('tip').textContent = message
}
function update(message) {
  if (!walk) saveRun()
  dirty = true
  const q = actor(cells, route),
    count = lamps(cells, route),
    total = cells.total,
    goal = target()
  const pair = cells.players === 2,
    blue = pair && route.length % 2 === 1
  const long = goal && distance(q, goal) === 2
  el('count').textContent =
    count + ' / ' + total + (total === 1 ? ' lamp' : ' lamps')
  const gems = el('gems')
  if (gems.children.length !== total)
    gems.replaceChildren(
      ...Array.from({ length: total }, () => document.createElement('i')),
    )
  for (const [i, dot] of [...gems.children].entries())
    dot.classList.toggle('lit', i < count)
  el('cross').disabled = !goal || !!walk
  el('cross').textContent = long ? 'Stretch' : 'Cross'
  el('cross').classList.toggle('long', !!long)
  el('undoBtn').disabled = !past.length || !!walk
  for (const id of ['left', 'right', 'help', 'rules']) el(id).disabled = !!walk
  el('guide').textContent =
    stage === 0
      ? 'Turn the sun  ·  Cross the shadow'
      : 'Tap a stone to aim  ·  Tap again to cross'
  const info = []
  if (pair) info.push(blue ? 'Moon’s turn' : 'Sun’s turn')
  if (cells.limit)
    info.push('Long shadows  ' + remaining(cells, route) + ' / ' + cells.limit)
  el('turn').textContent = info.join('   ·   ')
  el('turn').classList.toggle('moon', !!blue)
  el('reclaim').hidden = !rewind || !!walk
  if (finished || message) return tip(message || 'The gate opens.')
  if (walk)
    return tip(
      long ? 'The last light stretches over water.' : 'Follow the shadow.',
    )
  if (!vectors.some((_, d) => next(cells, route, d))) {
    if (!rewind) locateFork()
    return tip('No crossing remains.')
  }
  if (long) return tip('Stretch over one gap. Costs one long shadow.')
  if (pair && count === total)
    return tip(
      goal
        ? 'Cross to the gate.'
        : route.at(-1).kind === 'G'
          ? 'Bring the other Keeper to the gate.'
          : 'Lead both Keepers to the gate.',
    )
  if (goal?.kind === 'G') return tip('Cross into the open gate.')
  if (count === total) return tip('The sunstone has risen. Aim for the gate.')
  if (q.kind === 'x') return tip('This stone only casts diagonal shadows.')
  if (q.kind === '+') return tip('This stone casts straight shadows only.')
  if (stage === 0)
    return tip(
      goal
        ? 'The bridge is lit. Press Cross.'
        : dir === 0
          ? 'Turn right once to reach the lamp.'
          : 'Aim the shadow at the glowing lamp.',
    )
  if (!count && stage === 8)
    return tip('Tap the upper left lamp to stretch across the gap.')
  if (!count && stage === 12)
    return tip('Two Keepers take turns. Move the one with the diamond.')
  if (!count && stage === 14) return tip('Both Keepers share one long shadow.')
  if (!count && stage === 10)
    return tip('You can stretch across a stone after it sinks.')
  if (!count && stage === 15)
    return tip('Take turns. Save both long shadows for later.')
  if (goal?.kind === 'x')
    return tip('The blue × casts diagonally when you leave it.')
  if (goal?.kind === '+')
    return tip('The gold + casts straight when you leave it.')
  if (stage === 1 && !count)
    return tip('Light every lamp. Each stone sinks behind you.')
  tip(goal ? 'Cross to collect the lamp.' : 'Aim at a lamp or tap it to turn.')
}
function locateFork() {
  rewind = 1
  while (rewind < past.length && !solve(cells, route.slice(0, -rewind)))
    rewind++
  el('reclaim').textContent =
    'Rewind ' + rewind + (rewind === 1 ? ' move' : ' moves') + ' ↶'
  el('reclaim').hidden = false
}
function locked() {
  return !active || modal || busy || walk || finished
}
function aim(n) {
  if (locked()) return
  dir = (n + 8) % 8
  update()
  fx(target() ? 614 : 304, 0.136)
}
function cross() {
  if (locked() || !target()) return
  rewind = 0
  const long = distance(actor(cells, route), target()) === 2
  walk = {
    end: target(),
    start: performance.now(),
    phase: 0,
    duration: long ? 1020 : 735,
  }
  update()
  fx(180, 0.35)
}
function undo(steps = 1) {
  if (locked() || !past.length) return
  undos += steps
  rewind = 0
  for (let j = 0; j < steps && past.length; j++) {
    route.pop()
    dir = past.pop()
  }
  update()
  fx(214, 0.31)
}
function help() {
  if (locked()) return
  hints++
  saveRun()
  const path = solve(cells, route)
  if (path) {
    aim(path[0])
    tip('The shadow points along a safe path.')
  } else {
    locateFork()
    const n = rewind
    tip(
      'Undo ' + n + (n === 1 ? ' move' : ' moves') + ' to find a way through.',
    )
  }
}
el('start').onclick = () =>
  change(() => enter(bookmark?.i ?? progress % levels.length, bookmark))
el('chapters').onclick = () => chapters()
el('rules').onclick = pause
el('reclaim').onclick = () => undo(rewind)
el('galleryBtn').onclick = () => viewGallery(dialog, close)
el('homeBtn').onclick = () => {
  if (!locked()) change(title)
}
el('left').onclick = () => aim(dir - 1)
el('right').onclick = () => aim(dir + 1)
el('cross').onclick = cross
el('undoBtn').onclick = () => undo()
el('help').onclick = help
let down,
  tabbing = false
window.addEventListener('pointerdown', () => (tabbing = false))
el('world').onpointerdown = (e) => {
  if (!locked()) {
    down = [e.clientX, e.clientY]
    e.target.setPointerCapture(e.pointerId)
  }
}
el('world').onpointerup = (e) => {
  if (locked() || !down) return
  let [x, y] = down
  down = null
  if (Math.abs(e.clientX - x) > 31) return aim(dir + (e.clientX > x ? 1 : -1))
  let c = pick(x, y)
  if (!c) return
  const p = actor(cells, route),
    len = distance(p, c),
    d = vectors.findIndex(
      ([dx, dz]) => c.x - p.x === dx * len && c.z - p.z === dz * len,
    )
  if (c === p) return
  if (route.includes(c) && c.kind !== 'G' && c !== route.at(-1))
    return tip('That stone has already sunk.')
  if (cells.players === 2 && c === route.at(-1) && c.kind !== 'G')
    return tip('The other Keeper is standing there.')
  if (c.kind === 'G' && route.length < cells.length - 1)
    return tip('Light every lamp to open the gate.')
  if (d < 0 || len > 2) return tip('Aim along a straight line or diagonal.')
  if (len === 2 && !remaining(cells, route))
    return tip(
      cells.limit
        ? 'No long shadows left.'
        : 'Only neighbouring stones are within reach.',
    )
  if (len === 2 && next(cells, route, d) !== c)
    return tip('A long shadow needs an empty gap and a legal direction.')
  if (dir === d && target() === c) return cross()
  aim(d)
  if (target() === c && len === 1 && c.kind === 'o')
    tip('Tap again or press Cross.')
}
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey || busy) return
  if (e.key === 'Tab') {
    tabbing = true
    return
  }
  const k = e.key.toLowerCase()
  if (k === 'escape') {
    if (modal && el('dialog').classList.contains('paused')) close()
    else if (modal && el('next').hidden) el('dismiss').click()
    else if (modal) change(title)
    else if (active) pause()
    return
  }
  if (
    (k === 'enter' || k === ' ') &&
    document.activeElement.matches('button:focus-visible') &&
    tabbing
  )
    return
  if (
    ![' ', 'enter', 'arrowleft', 'arrowright', 'a', 'd', 'h', 'z'].includes(k)
  )
    return
  e.preventDefault()
  if (modal) {
    if (k === 'enter' && !el('next').hidden) el('next').click()
    return
  }
  if (!active) {
    if (k === 'enter' || k === ' ') el('start').click()
    return
  }
  if (k === 'arrowleft' || k === 'arrowright' || k === 'a' || k === 'd')
    tabbing = false
  if (k === 'arrowleft' || k === 'a') aim(dir - 1)
  if (k === 'arrowright' || k === 'd') aim(dir + 1)
  if (k === 'enter' || k === ' ') cross()
  if (k === 'h') help()
  if (k === 'z') undo()
})
let old = 0,
  dirty = true
function frame(now) {
  requestAnimationFrame(frame)
  if (document.hidden || now - old < (active && (!reduced || walk) ? 14 : 32))
    return
  if (reduced && !dirty && !walk && !finished) return
  dirty = false
  const dt = Math.min(0.15, (now - old) / 1000)
  old = now
  const t = reduced ? 0 : now * 0.001
  breeze(t, active ? lamps(cells, route) / cells.total : 0, reduced)
  if (!active || modal) return
  if (walk) {
    let f = Math.max(
      0,
      Math.min(1, (now - walk.start) / (reduced ? 65 : walk.duration)),
    )
    walk.phase = f * f * (3 - 2 * f)
    if (f >= 1) {
      splash(-vectors[dir][0], distance(walk.end, actor(cells, route)) === 2)
      past.push(dir)
      route.push(walk.end)
      walk = null
      if (complete(cells, route)) {
        const sunrise = stage === levels.length - 1
        finished = now + (sunrise && !reduced ? 2100 : 380)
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
  render(t, dt, route, dir, target(), walk, reduced)
  if (finished && now > finished) win()
}
window.addEventListener('resize', () => {
  dirty = true
  paint(!active, stage)
  if (active) fit()
})
window.addEventListener('artready', () => (dirty = true))
title()
const link = /^#chapter=(1[0-6]|[1-9])$/.exec(location.hash)
if (link) enter(Number(link[1]) - 1)
if (location.hash === '#collection') el('galleryBtn').click()
// Consume a launch link once so a refresh can offer the current save.
if (link || location.hash === '#collection') {
  try {
    history.replaceState(null, '', location.href.split('#')[0])
  } catch {}
}
requestAnimationFrame(frame)
