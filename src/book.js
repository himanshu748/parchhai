import { el, names, focusMode } from './ui.js'
import { board, levels } from './levels.mjs'
import { atlas, illustrate } from './album.js'

export function createBook({ library, dialog, close, choose }) {
  const { cleared, gold } = library
  function chapters(page = Math.floor((library.next % levels.length) / 4)) {
    const progress = library.next
    dialog(
      'Journey   ·   ' + cleared.size + ' / 16 complete    ·    ' + gold.size + ' gold',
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
    read.title = cleared.size
      ? 'Read the pages you collected'
      : 'Finish a chapter to unlock its page'
    read.onclick = () => story([...cleared].sort((a, b) => a - b)[0], page)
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
        (library.resume(i)
          ? 'Resume →'
          : gold.has(i)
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
      button.onclick = () => choose(i)
      el('choices').appendChild(button)
    }
    let note = document.createElement('div')
    note.className = 'note'
    note.textContent = !library.durable
      ? 'Progress is saved for this session only.'
      : cleared.size
        ? 'Earn gold by finishing without hints or undo.'
        : 'Finish a chapter to unlock its illustrated page.'
    el('choices').appendChild(note)
  }
  // The book only lists completed chapters. Visits here never start a run or
  // change the current story bookmark, even when opened from the pause menu.
  function story(i, previous) {
    const available = [...cleared].sort((a, b) => a - b)
    const idx = available.indexOf(i)
    if (idx < 0) return
    dialog(
      'Chapter ' + names[i] + '   ·   ' + available.length + ' / 16 collected',
      levels[i][0],
      levels[i][2],
      '',
      null,
      typeof previous === 'function' ? 'Back to crossing' : 'Back to chapters',
      typeof previous === 'function' ? previous : () => chapters(previous),
    )
    el('dialog').classList.add('reading')
    illustrate(i, true)
    const rail = el('choices')
    for (const step of [-1, 1]) {
      const b = document.createElement('button')
      b.id = step < 0 ? 'pageBack' : 'pageForward'
      b.textContent = step < 0 ? '← Previous' : 'Next →'
      b.disabled = !Number.isInteger(available[idx + step])
      b.onclick = () => {
        story(available[idx + step], previous)
        if (focusMode.keyboard) {
          const which = el(b.id)
          const opposite = el(step < 0 ? 'pageForward' : 'pageBack')
          ;(which.disabled ? opposite : which).focus({ preventScroll: true })
        }
      }
      rail.appendChild(b)
    }
  }
  // Swiping a page should leave the running puzzle and its history untouched.
  let pageOrigin
  const book = el('illustration')
  book.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || !el('dialog').classList.contains('reading')) return
    pageOrigin = { id: e.pointerId, x: e.clientX, y: e.clientY }
    book.setPointerCapture(e.pointerId)
  }
  book.onpointercancel = book.onlostpointercapture = (e) => {
    if (e.pointerId === pageOrigin?.id) pageOrigin = null
  }
  book.onpointerup = (e) => {
    if (e.pointerId !== pageOrigin?.id) return
    const dx = e.clientX - pageOrigin.x,
      dy = e.clientY - pageOrigin.y
    pageOrigin = null
    if (
      Math.abs(dx) > 38 &&
      Math.abs(dx) > 1.4 * Math.abs(dy) &&
      el('dialog').classList.contains('reading')
    )
      el(dx < 0 ? 'pageForward' : 'pageBack').click()
  }
  return { chapters, story }
}
