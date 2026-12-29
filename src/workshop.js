import { viewPaths } from './path-view.js'
import { inspect, seal, unseal, valid } from './boats.mjs'
import { boatCard } from './album.js'

const $ = (id) => document.getElementById(id)
const labels = {
  '.': 'Water',
  o: 'Lamp',
  '+': 'Straight',
  x: 'Diagonal',
  S: 'Sun Keeper',
  T: 'Moon Keeper',
  G: 'Gate',
}
const signs = {
  '.': '<path d="M4 17q3-3 6 0t6 0t6 0t6 0M10 22q3-3 6 0t6 0"/>',
  o: '<path d="M10 10q6-9 12 0M9 10h14l-2 14H11ZM10 26h12M16 6V3"/><path fill="#ffdf91" d="M16 13q-6 8 0 8q6 0 0-8Z"/>',
  '+': '<path stroke-width="3.3" d="M6 16H26M16 6V26"/>',
  x: '<path stroke-width="3.3" d="M8 8L24 24M8 24L24 8"/>',
  S: '<circle cx="16" cy="16" r="6.5" fill="currentColor"/><path d="M16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M6 26l3-3M23 9l3-3"/>',
  T: '<path d="M17 5a11 11 0 1 0 10 15A11 11 0 0 1 17 5Z" fill="currentColor"/><path d="M23 6v7m-3.5-3.5h7"/>',
  G: '<path fill="#419395" d="M7 15Q5 10 16 4Q27 10 25 15Z"/><path d="M4 16h24M7 17v10M25 17v10M11 27v-4q5-9 10 0v4M3 28h26M16 4V2"/>',
}
const icon = (kind) => '<svg viewBox="0 0 32 32" aria-hidden="true">' + signs[kind] + '</svg>'
const presets = ['..oGo.ooooo.S...0', '.Goo.o.ooo..SooT1']
const blanks = ['...G........S...0', '.G..........S..T1']
const mode = (draft) => Number(draft.includes('T'))
const key = 'parchhai.boats'
const prompts = {
  '.': 'Tap a stone to sink it.',
  o: 'Tap water to add a lamp. Tap a lamp again to remove it.',
  '+': 'Leave a gold plus horizontally or vertically.',
  x: 'Leave a blue cross diagonally.',
}
export function workshop(play, sound) {
  const panel = $('paper'),
    grid = $('pond'),
    code = $('boatCode')
  const drafts = presets.slice(),
    undo = [[], []]
  let selected = 0,
    pen = 'o',
    result
  try {
    const state = JSON.parse(localStorage.getItem(key))
    for (const i of [0, 1]) {
      if (valid(state?.[i]) && mode(state[i]) === i) drafts[i] = state[i]
    }
    selected = state?.[2] === 1 ? 1 : 0
  } catch {}
  function message(s) {
    $('brushTip').textContent = s
  }
  function draw(changed) {
    const draft = drafts[selected]
    result = inspect(draft)
    $('traceBoat').disabled = !result.wins
    $('traceBoat').onclick = () => viewPaths(draft, result)
    for (const [i, b] of [...grid.children].entries()) {
      const kind = draft[i]
      b.disabled = 'SGT'.includes(kind)
      b.dataset.mark = kind
      b.setAttribute('aria-label', 'ABCD'[i % 4] + (1 + (i >> 2)) + ' · ' + labels[kind])
      b.innerHTML = icon(kind)
      if (changed && changed[i] !== kind) b.firstChild.classList.add('inked')
    }
    $('boatTally').textContent = result.lamps + ' / 9 lamps'
    $('oneWay').textContent =
      result.wins === 0
        ? 'No route yet'
        : result.wins === 1
          ? 'One way home'
          : result.wins.toLocaleString('en') + ' ways home'
    const carve = $('carve')
    carve.hidden = !result.unique
    carve.textContent =
      'Make unique · ' + result.changes + (result.changes === 1 ? ' sign' : ' signs')
    $('routeNote').textContent = result.unique
      ? ''
      : !result.lamps
        ? 'Place lamps between the sun and the gate.'
        : !result.wins
          ? 'Move a lamp, ease a sign or try a longer shadow.'
          : result.wins === 1
            ? 'Only one route lights every lamp and reaches the gate.'
            : 'Signs alone cannot narrow this to one route. Move a lamp.'
    $('sail').disabled = $('fold').disabled = !result.wins
    $('boatUndo').disabled = !undo[selected].length
    $('erase').disabled = draft === blanks[selected]
    for (const id of ['keepers', 'lengths']) {
      const val = id === 'keepers' ? selected : Number(draft[16])
      for (const [i, b] of [...$(id).children].entries())
        b.setAttribute('aria-pressed', i === val)
    }
    message(prompts[pen])
    try {
      localStorage.setItem(key, JSON.stringify([...drafts, selected]))
    } catch {}
  }
  function change(next) {
    const before = drafts[selected]
    if (next === before) return
    if (!valid(next)) return message('Nine lamps fit on a boat. Remove one to make room.')
    undo[selected].push(before)
    if (undo[selected].length > 60) undo[selected].shift()
    drafts[selected] = next
    sound(436, 0.21)
    draw(before)
  }
  function choose(kind) {
    pen = kind
    for (const b of $('brushes').children)
      b.setAttribute('aria-pressed', b.dataset.mark === kind)
    message(prompts[kind])
  }
  for (const kind of ['o', '+', 'x', '.']) {
    const b = document.createElement('button')
    b.dataset.mark = kind
    b.innerHTML = icon(kind) + labels[kind]
    b.onclick = () => choose(kind)
    $('brushes').append(b)
  }
  for (let i = 0; i < 16; i++) {
    const b = document.createElement('button')
    b.onclick = () => {
      const draft = drafts[selected]
      const mark = draft[i] === pen ? '.' : pen
      change(draft.slice(0, i) + mark + draft.slice(i + 1))
    }
    grid.append(b)
  }
  for (const [i, b] of [...$('keepers').children].entries())
    b.onclick = () => {
      selected = i
      draw()
    }
  for (const [i, b] of [...$('lengths').children].entries())
    b.onclick = () => change(drafts[selected].slice(0, 16) + i)
  $('boatUndo').onclick = () => {
    const prev = undo[selected].pop()
    if (prev) {
      drafts[selected] = prev
      draw()
    }
  }
  $('erase').onclick = () => change(blanks[selected])
  $('sample').onclick = () => change(presets[selected])
  $('carve').onclick = () => {
    if (!result.unique) return
    const n = result.changes
    change(result.unique)
    message(
      n === 1
        ? 'One sign was enough. Undo to see the difference.'
        : n + ' signs added. Fewer would leave a second solution.',
    )
  }
  function sheet(show) {
    $('paperTools').hidden = show
    $('paperMail').hidden = !show
    $('boatStatus').textContent = ''
    panel.scrollTop = 0
    grid.inert = show
    $('boatType').inert = show
    $('boatTools').inert = show
    $('paperExit').focus({ preventScroll: true })
  }
  function open(draft, problem = '') {
    panel.hidden = false
    $('sound').inert = $('home').inert = true
    sheet(false)
    choose('o')
    if (draft) {
      selected = mode(draft)
      change(draft)
    }
    draw()
    if (problem) message(problem)
    $('paperExit').focus({ preventScroll: true })
  }
  function close() {
    panel.hidden = true
    $('sound').inert = $('home').inert = false
    $('boats').focus({ preventScroll: true })
  }
  $('boats').onclick = () => open()
  $('paperExit').onclick = close
  $('mailBack').onclick = () => sheet(false)
  $('sail').onclick = () => {
    if (result.wins) {
      close()
      play(drafts[selected])
    }
  }
  const online = location.protocol === 'https:' || location.protocol === 'http:'
  function mail(receive) {
    sheet(true)
    $('mailTitle').textContent = receive ? 'Open a boat' : 'For a friend'
    $('mailText').textContent = receive
      ? 'Enter an eight-character boat code or paste a puzzle link.'
      : 'Send this code to a friend. They can open it in Paper Boats on any copy of Parchhai.'
    $('receive').hidden = !receive
    $('outgoing').hidden = receive
    code.readOnly = !receive
    code.value = receive ? '' : seal(drafts[selected])
    $('copyBoat').textContent = online ? 'Copy link' : 'Copy code'
    if (receive) code.focus()
  }
  $('fold').onclick = () => mail(false)
  $('readBoat').onclick = () => mail(true)
  $('copyBoat').onclick = async () => {
    try {
      const link = online
        ? location.origin + location.pathname + '#boat=' + code.value
        : code.value
      await navigator.clipboard.writeText(link)
      $('boatStatus').textContent = online ? 'Puzzle link copied.' : 'Boat code copied.'
    } catch {
      code.focus()
      code.select()
      $('boatStatus').textContent = 'Select and copy the code above.'
    }
  }
  $('saveBoat').onclick = () => boatCard(drafts[selected], seal(drafts[selected]))
  $('receive').onclick = () => {
    const value = unseal(code.value.split('#boat=').at(-1))
    if (!value || !inspect(value).wins) {
      $('boatStatus').textContent = 'Check the code. It needs to open a solvable lake.'
      return
    }
    // Play received puzzles directly. Importing is a separate edit on return.
    close()
    play(value)
  }
  code.onkeydown = (e) => {
    if (e.key === 'Enter' && !code.readOnly) $('receive').click()
  }
  panel.onkeydown = (e) => {
    if (e.key === 'Escape') {
      if (!$('paperMail').hidden) sheet(false)
      else close()
      e.stopPropagation()
    }
  }
  return open
}
