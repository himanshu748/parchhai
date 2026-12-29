import { forecast } from './preview.js'
import { workshop } from './workshop.js'
import { unseal, inspect, seal, slip } from './boats.mjs'
import { lake } from './daily.mjs'
import { illustrate, souvenir, atlas, boatCard } from './album.js'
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
let extra = null, theatre = null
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
  if (Array.isArray(stats?.cleared) && Array.isArray(stats.gold)) {
    cleared = new Set(stats.cleared.filter(i => Number.isInteger(i) && levels[i]))
    gold = new Set(stats.gold.filter(i => cleared.has(i)))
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
let soundWanted = false
try { soundWanted = localStorage.getItem('parchhai.sound') === 'yes' } catch {}
function labelAudio() {
  el('audioState').textContent = soundWanted ? 'Sound on' : 'Sound off'
  el('sound').querySelector('use').setAttribute('href',soundWanted ? '#speaker' : '#mute')
  el('sound').title = soundWanted ? 'Mute' : 'Turn on sound'
  el('sound').setAttribute('aria-label', el('sound').title)
}
labelAudio()
function sound(enabled) {
  soundWanted = enabled
  labelAudio()
  try { localStorage.setItem('parchhai.sound',enabled ? 'yes' : 'no') } catch {}
  if (!enabled && !audio) return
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
  on = enabled
  audio.resume()
  vol.gain.setTargetAtTime(on ? 1 : 0, audio.currentTime, 0.04)
}
el('sound').onclick = () => {
  sound(!soundWanted)
  fx(570, 0.65)
}
// Browsers require a gesture before restoring a previously enabled soundscape.
for (const event of ['pointerdown','keydown']) {
  window.addEventListener(event, e => {
    if (soundWanted && !audio && !el('sound').contains(e.target)) sound(true)
  },true)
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
  if (extra) return
  bookmark =
    past.length && !complete(cells, route)
      ? { i: stage, moves: past.slice(), dir, hints, undos }
      : null
  try {
    if (bookmark) localStorage.setItem('parchhai.run', JSON.stringify(bookmark))
    else localStorage.removeItem('parchhai.run')
  } catch {}
}
function refreshLake() {
  const date = lake().date
  let badge = ''
  try {
    const last = JSON.parse(localStorage.getItem('parchhai.day'))
    if (last?.date === date) badge = last.gold ? ' ◆' : ' ✓'
  } catch {}
  el('daily').textContent = 'Daily' + badge
  el('daily').title = date + ' · A new lake at midnight UTC'
}
function title() {
  extra = null
  refreshLake()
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
  el('invitation').hidden = el('trace').hidden = el('postcard').hidden = el('illustration').hidden = true
  el('dialog').classList.remove('letter')
  el('dialog').classList.remove('atlas', 'paused','reading','bookshelf')
  for (let id of ['play', 'home']) el(id).inert = false
  el('sound').inert = false
  modal = false
  el('dialog').hidden = true
  dirty = true
}
function dialog(top, name, text, btn, fn, secondary, other) {
  el('dialog').classList.remove('atlas', 'paused','reading','bookshelf')
  el('invitation').hidden = el('trace').hidden = el('postcard').hidden = el('illustration').hidden = true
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
  el('atlasPrint').onclick = () => atlas(cleared, gold)
  const read = el('readStory')
  read.disabled = !cleared.size
  read.title = cleared.size ? 'Read the pages you collected' : 'Finish a chapter to unlock its page'
  read.onclick = () => story([...cleared].sort((a,b)=>a-b)[0],page)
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
  note.textContent = cleared.size ? 'Earn gold by finishing without hints or undo.' : 'Finish a chapter to unlock its illustrated page.'
  el('choices').appendChild(note)
}
// The book only lists completed chapters. Visits here never start a run or
// change the current story bookmark, even when opened from the pause menu.
function story(i, previous) {
  const available = [...cleared].sort((a,b)=>a-b)
  const idx = available.indexOf(i)
  if (idx<0) return
  dialog('Chapter ' + names[i] + '   ·   ' + available.length + ' / 16 collected',
    levels[i][0], levels[i][2], '', null,
    typeof previous === 'function' ? 'Back to crossing' : 'Back to chapters',
    typeof previous === 'function' ? previous : () => chapters(previous))
  el('dialog').classList.add('reading')
  illustrate(i,true)
  const rail = el('choices')
  for (const step of [-1,1]) {
    const b = document.createElement('button')
    b.id = step<0 ? 'pageBack' : 'pageForward'
    b.textContent = step<0 ? '← Previous' : 'Next →'
    b.disabled = !Number.isInteger(available[idx+step])
    b.onclick = () => {
      story(available[idx+step],previous)
      if (tabbing) {
        const which = el(b.id)
        const opposite = el(step<0?'pageForward':'pageBack')
        ;(which.disabled ? opposite : which).focus({preventScroll:true})
      }
    }
    rail.appendChild(b)
  }
}
// Swiping a page should leave the running puzzle and its history untouched.
let pageOrigin
const book = el('illustration')
book.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0 || !el('dialog').classList.contains('reading')) return
  pageOrigin = { id:e.pointerId, x:e.clientX, y:e.clientY }
  book.setPointerCapture(e.pointerId)
}
book.onpointercancel = book.onlostpointercapture = e => {
  if (e.pointerId===pageOrigin?.id) pageOrigin=null
}
book.onpointerup = e => {
  if (e.pointerId !== pageOrigin?.id) return
  const dx=e.clientX-pageOrigin.x, dy=e.clientY-pageOrigin.y
  pageOrigin=null
  if (Math.abs(dx)>38 && Math.abs(dx)>1.4*Math.abs(dy) && el('dialog').classList.contains('reading'))
    el(dx<0?'pageForward':'pageBack').click()
}
function pause() {
  if (locked()) return
  const rules = [
    'Visit every lamp, then enter the domed gate. Each stone sinks when you leave.',
    'Tap a stone to aim, then tap again to cross. Swipe left or right to turn one step.',
  ]
  rules.push('Hold Cross or Stretch to preview the next turn for free. Lift to cancel. Finish without hints or undo for gold.')
  if (matchMedia('(any-pointer:fine)').matches || tabbing)
    rules.push('← / → turn · Space crosses · Hold P to preview · Z undoes · H gives a hint.')
  if (cells.some((c) => c.kind === 'x' || c.kind === '+'))
    rules.push('Leave + in a straight line and × diagonally.')
  if (cells.limit)
    rules.push(
      'A blue bridge skips one gap or sunken stone. Each costs one long shadow. Standing stones block the way.',
    )
  if (cells.players === 2)
    rules.push(
      'Move the marked Keeper. Sun wears red and Moon wears blue. They take turns, share long shadows and both need to reach the gate.',
    )
  dialog(
    extra?.code ?? extra?.date ?? 'Chapter ' + names[stage],
    el('name').textContent,
    rules.join('\n'),
    'Resume',
    close,
    extra?.boat ? 'Restart boat' : extra ? 'Restart daily' : 'Restart chapter',
    () => change(() => enter(stage, null, extra)),
  )
  el('dialog').classList.add('paused')
  let map = document.createElement('button')
  map.textContent = extra?.boat ? 'Edit this boat' : 'Choose chapter'
  map.onclick = extra?.boat ? editBoat : () => chapters(Math.floor(stage / 4))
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
function enter(i, saved = null, day = null) {
  extra = day
  close()
  stage = i
  // Restarting requires fresh cells because the stage attaches geometry to them.
  cells = day?.boat ? slip(day.boat) : day ? lake(Date.parse(day.date)).cells : board(i)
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
  el('num').textContent = day?.boat ? 'Boat  ·  '+day.code : day ? day.date+' · UTC' : 'Chapter  ' + names[i] + '  /  XVI'
  el('name').textContent = day?.boat ? 'Paper Boats' : day ? 'Daily Lake' : levels[i][0]
  for (const id of ['air', 'sky']) el(id).classList.remove('daybreak')
  paint(false, i)
  update()
  fx(434, 0.93)
}
function win() {
  const flawless = !hints && !undos
  fx(610, 1.7)
  if (extra?.boat) {
    dialog((flawless ? '◆ Gold  ·  ' : '') + extra.code, 'Paper Boats',
      extra.line, 'Back to drawing', editBoat,
      flawless ? 'Play again' : 'Try for gold', () => change(() => enter(stage,null,extra)))
  } else if (extra) {
    try {
      const last = JSON.parse(localStorage.getItem('parchhai.day'))
      const gold = flawless || (last?.date === extra.date && last.gold)
      if (!last?.date || last.date <= extra.date)
        localStorage.setItem('parchhai.day',JSON.stringify({ date:extra.date, gold }))
    } catch {}
    dialog((flawless ? '◆ Gold  ·  ' : '') + extra.date, 'Daily Lake',
      extra.line, 'Return to title', () => change(title),
      flawless ? 'Play again' : 'Try for gold', () => change(() => enter(stage,null,extra)))
  } else {
    finishChapter(flawless)
    return chapterLetter(flawless)
  }
  showLetter(flawless)
}
function showLetter(flawless) {
  el('dialog').classList.add('letter')
  illustrate(stage,!extra)
  el('invitation').hidden = !extra?.date
  if (extra?.date) {
    const draft = extra.map
    el('invitation').onclick = () => boatCard(draft,seal(draft))
  }
  el('postcard').hidden = false
  el('postcard').onclick = () =>
    souvenir(stage, extra?.code ?? extra?.date ?? names[stage], route, cells.players, flawless, extra)
  showTrace()
}
function finishChapter(flawless) {
  cleared.add(stage)
  if (flawless) gold.add(stage)
  checkpoint()
  try {
    localStorage.setItem('parchhai.v1', Math.min(8, progress))
    localStorage.setItem(
      'parchhai.v2',
      JSON.stringify({ cleared: [...cleared], gold: [...gold] }),
    )
  } catch {}
}
// Returning from the book must not award a chapter twice or touch its save.
function chapterLetter(flawless) {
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
  showLetter(flawless)
  if (cleared.size>1) {
    el('dialog').classList.add('bookshelf')
    const read = el('readStory')
    read.disabled=false
    read.title='Read the pages you collected'
    read.onclick=()=>story(Math.min(...cleared),()=>chapterLetter(flawless))
  }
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
      ? goal ? 'Hold Cross to preview  ·  Tap to cross' : 'Turn the sun  ·  Cross the shadow'
      : goal && !walk
        ? 'Hold ' + (long ? 'Stretch' : 'Cross') + ' to see the next turn'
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
  if (!extra && stage === 12 && count === 1 && blue && !goal)
    return tip('Now move Tara, the Keeper in blue.')
  if (q.kind === 'x') return tip('This stone only casts diagonal shadows.')
  if (q.kind === '+') return tip('This stone casts straight shadows only.')
  if (stage === 0)
    return tip(
      goal
        ? 'The bridge is lit. Press Cross.'
        : dir === 0
          ? 'Tap the lamp or turn right once.'
          : 'Aim the shadow at the glowing lamp.',
    )
  if (extra?.boat && !count)
    return tip(pair ? 'Take turns. Both Keepers must reach the gate.' : 'Light every lamp, then enter the gate.')
  if (extra && !count)
    return tip(pair ? 'Take turns. Share one long shadow.' :
      cells.limit ? 'Save one stretch for an empty gap.' : 'Leave + straight and × diagonally.')
  if (!count && stage === 8)
    return tip('Tap the upper left lamp to stretch across the gap.')
  if (!count && stage === 12)
    return tip('Tara takes the next turn. Follow the diamond.')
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
  return !active || modal || busy || walk || finished || peek
}
function aim(n) {
  if (locked()) return
  dir = (n + 8) % 8
  update()
  fx(target() ? 614 : 304, 0.136)
}
function cross() {
  if (locked() || !target()) return
  clearTimeout(hold)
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
    const to=target()
    const nextStep=path[1]
    if (to.kind==='G') tip(path.length===1 ? 'The last crossing. Step through the gate.' : 'Enter the gate. Your partner follows.')
    else if (distance(actor(cells,route),to)===2) {
      const gap=cells.rays[actor(cells,route).id][dir][0]
      tip(gap ? 'Stretch across the stone that sank.' : 'Use a long shadow across the water.')
    } else if (to.kind==='x' || to.kind==='+') {
      tip(to.kind==='x' ? 'Take the blue ×. Leave it diagonally.' : 'Take the gold +. Leave it straight.')
    } else if (cells.players===2) tip(route.length%2 ? 'Move Moon here. Sun goes next.' : 'Move Sun here. Moon goes next.')
    else if (nextStep!=null) {
      const after=next(cells,[...route,to],nextStep)
      tip(after.kind==='G' ? 'Take the last lamp, then the gate.' :
        distance(to,after)===2 ? 'Cross here. Save your stretch for the next move.' :
        'Cross here. Your next exit is '+(nextStep%2?'diagonal.':'straight.'))
    }
  } else {
    locateFork()
    const n = rewind
    tip(
      'Undo ' + n + (n === 1 ? ' move' : ' moves') + ' to find a way through.',
    )
  }
}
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
  const line = twin ? 'Two hands unfold the same sheet of paper.' :
    'The lake fits in my pocket, folded into four.'
  change(() => enter(twin ? 14 : boat[16] === '0' ? 5 : 10, null, { boat, code, line }))
}
const openBoats = workshop(playBoat,fx)
el('start').onclick = () =>
  change(() => enter(bookmark?.i ?? progress % levels.length, bookmark))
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
  change(() => enter(day.theme,null,day))
}
el('chapters').onclick = () => chapters()
el('rules').onclick = pause
el('reclaim').onclick = () => undo(rewind)
el('galleryBtn').onclick = () => viewGallery(dialog, close)
el('leaveLake').onclick = () => change(title)
el('homeBtn').onclick = () => {
  if (!locked()) change(title)
}
el('left').onclick = () => aim(dir - 1)
el('right').onclick = () => aim(dir + 1)
// Preview only while held. A release after a long press never commits a move.
let peek = null, hold = null, blockClick = false
const crossButton=el('cross')
function preview(input) {
  if (locked() || !target()) return
  peek = { input, tip: el('tip').textContent, turn:el('turn').textContent, guide:el('guide').textContent }
  const look = forecast(cells, route, target())
  el('forecast').innerHTML = look.html
  el('forecast').hidden = false
  tip(look.description)
  el('turn').textContent = look.sub
  el('guide').textContent = 'Release to return  ·  No move spent'
  crossButton.textContent = 'Looking'
}
function endPreview() {
  clearTimeout(hold)
  hold = null
  if (!peek) return
  el('forecast').hidden = true
  el('turn').textContent=peek.turn
  el('guide').textContent=peek.guide
  tip(peek.tip)
  crossButton.textContent=target() && distance(actor(cells,route),target())===2 ? 'Stretch' : 'Cross'
  peek = null
}
crossButton.onpointerdown=e=>{
  if (!e.isPrimary || e.button!==0 || locked() || !target()) return
  blockClick=false
  crossButton.setPointerCapture(e.pointerId)
  hold=setTimeout(()=>{
    blockClick=true
    preview('touch')
  },380)
}
crossButton.oncontextmenu=e=>e.preventDefault()
crossButton.onlostpointercapture=crossButton.onpointercancel=crossButton.onpointerup=e=>{
  if (e.isPrimary && peek?.input!=='keyboard') {
    if (e.type==='pointercancel') blockClick=true
    if (e.type==='pointerup') {
      const r=crossButton.getBoundingClientRect()
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) blockClick=true
    }
    endPreview()
  }
}
crossButton.onclick=e=>{
  if (blockClick && e.detail!==0) {blockClick=false;return}
  cross()
}
window.addEventListener('keyup',e=>{
  if (peek?.input==='keyboard' && e.key.toLowerCase()==='p') endPreview()
})
function cancelPreview() {
  if (hold !== null || peek?.input === 'touch') blockClick = true
  endPreview()
}
window.addEventListener('blur',cancelPreview)
window.addEventListener('resize',cancelPreview)
document.addEventListener('visibilitychange',cancelPreview)

el('undoBtn').onclick = () => undo()
el('help').onclick = help
let down,
  tabbing = false
window.addEventListener('pointerdown', () => (tabbing = false))
el('world').onpointerdown = (e) => {
  if (!locked() && e.isPrimary && e.button === 0) {
    down = {x:e.clientX, y:e.clientY, id:e.pointerId}
    e.target.setPointerCapture(e.pointerId)
  }
}
function cancelAim(e) {
  if (e.pointerId == null || e.pointerId === down?.id) down = null
}
el('world').onpointercancel = el('world').onlostpointercapture = cancelAim
window.addEventListener('blur', cancelAim)
window.addEventListener('resize', cancelAim)
el('world').onpointerup = (e) => {
  if (!down || down.id !== e.pointerId) return
  const {x, y} = down
  down = null
  if (locked()) return
  const dx = e.clientX - x, dy = e.clientY - y
  if (Math.abs(dx) > 31 && Math.abs(dx) > Math.abs(dy) * 1.2)
    return aim(dir + Math.sign(dx))
  // A vertical scroll or a cancelled drag must never spend a move.
  if (Math.hypot(dx,dy) > 18) return
  let c = pick(x, y)
  if (!c) return
  const p = actor(cells, route),
    len = distance(p, c),
    d = vectors.findIndex(
      ([dx, dz]) => c.x - p.x === dx * len && c.z - p.z === dz * len,
    )
  if (c === p) return tip('Aim at a lamp or the open gate.')
  if (route.includes(c) && c.kind !== 'G' && c !== route.at(-1))
    return tip('That stone has already sunk.')
  if (cells.players === 2 && c === route.at(-1) && c.kind !== 'G')
    return tip('The other Keeper is standing there.')
  if (c.kind === 'G' && route.length < cells.length - 1)
    return tip('Light every lamp to open the gate.')
  if (d < 0 || len > 2) return tip('Aim along a straight line or diagonal.')
  if (p.kind === '+' && d % 2) return tip('Leave the gold + straight, never diagonally.')
  if (p.kind === 'x' && !(d % 2)) return tip('Leave the blue × diagonally.')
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
  if (target() === c)
    tip(len === 2 ? 'Tap again to spend one long shadow.' :
      c.kind === 'G' ? 'Tap the gate again to enter.' : 'Tap again or press Cross.')
}
window.addEventListener('keydown', (e) => {
  if (!el('paper').hidden) {
    if (e.key==='Escape') el('paperExit').click()
    return
  }
  if (e.metaKey || e.altKey || e.ctrlKey || busy) return
  if (e.key === 'Tab') {
    tabbing = true
    return
  }
  const k = e.key.toLowerCase()
  // Auto-repeat is useful for rotating, but must never spend a second move.
  if (e.repeat && [' ','enter','z','h','p','escape'].includes(k)) {
    e.preventDefault()
    return
  }
  if (theatre) {
    if (k === 'escape') stopFilm()
    if (k === ' ' && !tabbing) {
      e.preventDefault()
      pauseFilm()
    }
    return
  }
  if (peek) {
    if (k === 'escape') endPreview()
    e.preventDefault()
    return
  }
  if (k === 'p' && !e.repeat && !modal && active) {
    e.preventDefault()
    preview('keyboard')
    return
  }
  if (modal && el('dialog').classList.contains('reading') &&
      (k==='arrowright'||k==='arrowleft')) {
    e.preventDefault()
    el(k==='arrowright' ? 'pageForward':'pageBack').click()
    return
  }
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
  if (k === 'enter' || k === ' ') {
    if (locked()) return
    if (target()) cross()
    else tip('Aim the shadow at a reachable stone first.')
  }
  if (k === 'h') help()
  if (k === 'z') undo()
})
// Read the winning trail. Replays have their own clock and never call move,
// saveRun or win. A slow frame or a suspended tab cannot skip a crossing.
const beat = 1720
function stopFilm() {
  theatre = null
  el('cinema').hidden = true
  el('play').hidden = el('dialog').hidden = false
  fit()
  render(0, 0, route, dir, null, null, true)
  if (tabbing) el('replay').focus({preventScroll:true})
}
function pauseFilm() {
  theatre.paused = !theatre.paused
  theatre.last = null
  el('freeze').textContent = theatre.paused ? 'Resume' : 'Pause'
}
el('freeze').onclick = pauseFilm
el('endFilm').onclick = stopFilm
el('replay').onclick = () => {
  if (busy || theatre || !complete(cells, route)) return
  theatre = { elapsed: 0, last: null, paused: false, step: -1 }
  el('dialog').hidden = el('play').hidden = true
  el('cinema').hidden = false
  el('freeze').textContent = 'Pause'
  el('slate').textContent = extra ? (extra.code ?? extra.date) : names[stage] + '  /  ' + levels[stage][0]
  if (tabbing) el('freeze').focus({preventScroll:true})
  for (const c of cells) c.sink = 0
  projectFilm(performance.now())
}
function projectFilm(now) {
  const film = theatre
  const dt = film.last === null || film.paused ? 0 : Math.max(0, Math.min(150, now - film.last))
  film.elapsed += dt
  film.last = now
  const length = past.length * beat + 1350
  if (film.elapsed >= length) return stopFilm()
  const i = Math.floor(film.elapsed / beat)
  const r = route.slice(0, cells.players + i)
  const goal = route[r.length]
  const moved = film.step !== i
  if (moved && i) {
    splash(-vectors[past[i-1]][0],distance(r.at(-1),r[i-1]) === 2)
    fx(goal ? 776 : 610, 1.1)
  }
  film.step = i
  const fraction = film.elapsed / beat - i
  const q = Math.max(0, Math.min(1, (fraction - 0.21) / 0.79))
  const motion = !reduced && goal ? { end:goal, phase:q*q*(3-2*q) } : null
  const t = reduced ? 0 : film.elapsed / 1000
  el('take').textContent = Math.min(i+1,past.length) + ' / ' + past.length
  el('timebar').firstChild.style.transform = 'scaleX(' + film.elapsed/length + ')'
  breeze(t, lamps(cells,r)/cells.total, reduced)
  render(t, dt/1000, r, past[i] ?? dir, goal, motion, reduced, !reduced)
}
document.addEventListener('visibilitychange', () => {
  if (theatre) theatre.last = null
  if (!active && !document.hidden) refreshLake()
})
let old = 0,
  dirty = true
function frame(now) {
  requestAnimationFrame(frame)
  if (document.hidden || now - old < (active && (!reduced || walk) ? 14 : 32))
    return
  if (theatre) {
    old = now
    if (dirty || !theatre.paused) projectFilm(now)
    dirty = false
    return
  }
  if (!el('paper').hidden || modal || (reduced && !dirty && !walk && !finished)) return
  // Keep the slow drift when watching a still board, full speed while aiming.
  if (!walk && !finished && !dirty && now - old < 29) return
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
  if (active) {
    fit()
    if (theatre) {
      theatre.last = null
      projectFilm(performance.now())
    } else if (modal) {
      render(reduced ? 0 : performance.now()/1000, 0, route, dir, target(), null, reduced)
    }
  }
})
window.addEventListener('artready', () => (dirty = true))
title()
const link = /^#chapter=(1[0-6]|[1-9])$/.exec(location.hash)
const hasBoat = location.hash.startsWith('#boat=')
if (hasBoat) {
  const draft = unseal(location.hash.slice(6))
  if (draft && inspect(draft).wins) playBoat(draft)
  else openBoats(null,'This boat code is invalid. Open a code to try again.')
}
if (link) enter(Number(link[1]) - 1)
if (location.hash === '#daily') el('daily').click()
if (location.hash === '#collection') el('galleryBtn').click()
// Consume a launch link once so a refresh can offer the current save.
if (hasBoat || link || location.hash === '#collection' || location.hash === '#daily') {
  try {
    history.replaceState(null, '', location.href.split('#')[0])
  } catch {}
}
requestAnimationFrame(frame)
