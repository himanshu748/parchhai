import { el } from './ui.js'
import { lessons } from './lessons.mjs'
import { actor } from './levels.mjs'

const gold = '#ffda93',
  ice = '#86e5eb'
function diagram(id, cells) {
  const mark = (x, y, r, ink = gold) =>
    `<circle cx="${x}" cy="${y}" r="${r}" stroke="${ink}" fill="#2c1a31"/>`
  const path = (d, c = gold) => `<path d="${d}" fill="none" stroke="${c}"/>`
  const star = (x, y, c = gold) => `<path d="M${x} ${y - 8}l4 8-4 8-4-8Z" fill="${c}"/>`
  const lake = path('M63 42q9-4 18 0t18 0 M71 47q8-3 16 0', '#98b0d6')
  const arch = path(
    'M127 38V19h26v19m-22 0V28q0-5 9-7 9 2 9 7v10M125 18h30m-26-2q3-6 11-9 8 3 11 9m-11-9V3',
  )
  if (id === 'knot')
    return (
      path('M43 43L117 9', '#ff8669') +
      path('M43 9L117 43', ice) +
      mark(80, 26, 11) +
      star(80, 26) +
      mark(43, 43, 5) +
      mark(43, 9, 5) +
      mark(117, 9, 5) +
      mark(117, 43, 5)
    )
  if (id === 'threads' && cells.players === 1)
    return (
      path('M20 36L59 11L95 35L135 12', '#f7987c') +
      mark(20, 36, 8) +
      mark(59, 11, 8) +
      mark(95, 35, 8) +
      mark(135, 12, 8)
    )
  if (id === 'signs') {
    let signs = ''
    if (cells.some((c) => c.kind === '+'))
      signs +=
        mark(49, 26, 20) +
        path('M49 12v28M35 26h28M45 16l4-4 4 4M45 36l4 4 4-4M39 22l-4 4 4 4M59 22l4 4-4 4')
    if (cells.some((c) => c.kind === 'x'))
      signs +=
        mark(111, 26, 20, ice) +
        path('M101 16l20 20m0-20-20 20m0-14v-6h6m8 0h6v6m0 8v6h-6m-8 0h-6v-6', ice)
    return cells.some((c) => c.kind === '+') && cells.some((c) => c.kind === 'x')
      ? signs
      : `<g transform="translate(${cells.some((c) => c.kind === '+') ? 31 : -31} 0)">${signs}</g>`
  }
  if (id === 'twins' || id === 'shared' || id === 'threads')
    return (
      path('M18 13H53L81 39H110L133 30', '#fb8961') +
      path('M18 39H53L81 13H110L133 30', ice) +
      mark(18, 13, 9, '#fb8961') +
      star(18, 13) +
      mark(18, 39, 9, ice) +
      star(18, 39, ice) +
      arch
    )
  if (id === 'stretch' || id === 'gap' || id === 'sink')
    return (
      lake +
      mark(23, 26, 13) +
      mark(137, 26, 13) +
      star(23, 26) +
      star(137, 26) +
      path('M35 21Q80 4 125 21 M35 25Q80 9 125 25', id === 'sink' ? '#bc9477' : ice) +
      path('M68 33q12-5 24 0l-12 4Z', '#b99382')
    )
  if (id === 'preview')
    return (
      path('M18 26h60L115 9M78 26l37 17M78 26h64') +
      mark(18, 26, 10) +
      star(18, 26) +
      mark(78, 26, 11) +
      [mark(115, 9, 6), mark(115, 43, 6), mark(142, 26, 6)].join('')
    )
  return (
    path('M21 33h119M21 37h119') +
    mark(21, 35, 10) +
    mark(80, 35, 10) +
    star(80, 35) +
    arch +
    path('M16 16Q42-3 74 18l-8 1m8-1-2-8')
  )
}
export function primer(run, chapter) {
  const pages = lessons(run.cells, chapter, actor(run.cells, run.route).kind)
  const show = (n) => {
    const { id, title, text } = pages[n]
    el('figure').innerHTML = diagram(id, run.cells)
    el('lesson').textContent = title
    el('copy').textContent = text
    el('folio').textContent = n + 1 + ' / ' + pages.length
    el('priorRule').onclick = () => show((n + pages.length - 1) % pages.length)
    el('nextRule').onclick = () => show((n + 1) % pages.length)
  }
  show(0)
}
