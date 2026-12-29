import { examples } from './paths.mjs'
import { el } from './ui.js'

export function viewPaths(draft, { unique, wins }) {
  const traces = examples(draft, unique),
    n = draft.includes('T') ? 2 : 1
  if (!traces.length) return
  let page = 0
  const coord = (cell) => [32 + 64 * (cell % 4), 32 + 64 * (cell >> 2)]
  const draw = () => {
    const { cells, fail } = traces[page]
    let lines = '',
      dots = ''
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i],
        [x, y] = coord(cell)
      const color = i === fail ? '#ff725f' : n === 2 && i % 2 ? '#7edfff' : '#ffcf7f'
      if (i + n < cells.length) {
        const [a, b] = coord(cells[i + n])
        const jump = Math.max(Math.abs(a - x), Math.abs(b - y)) > 64
        lines +=
          '<path d="M' +
          x +
          ' ' +
          y +
          'L' +
          a +
          ' ' +
          b +
          '" stroke="' +
          color +
          '" stroke-width="3" ' +
          (jump ? 'stroke-dasharray="6 6"' : '') +
          '/>'
      }
      if (i === cells.length - 1 && n === 2) continue
      const sign = unique?.[cell] ?? draft[cell]
      const title = i < n ? sign : draft[cell] === 'G' ? '◆' : i - n + 1
      dots +=
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')" fill="' +
        color +
        '"><circle r="15" fill="#28192e" stroke="' +
        color +
        '" stroke-width="1.6"/><text y="5">' +
        title +
        '</text>'
      if ('x+'.includes(sign))
        dots +=
          '<circle cx="13" cy="-12" r="9" fill="' +
          color +
          '"/><text x="13" y="-7" fill="#271630">' +
          (sign === 'x' ? '×' : '+') +
          '</text>'
      dots += '</g>'
    }
    el('routeArt').innerHTML = lines + dots
    el('routePage').textContent =
      'Route ' + (page + 1) + ' of ' + traces.length + (wins > traces.length ? ' shown' : '')
    el('routeWhy').textContent = unique
      ? fail < 0
        ? 'This route survives every proposed sign.'
        : 'Step ' +
          (fail + 1) +
          ' breaks the ' +
          (unique[cells[fail]] === 'x' ? 'diagonal' : 'straight') +
          ' rule at lamp ' +
          (fail - n + 1) +
          '.'
      : n === 2
        ? 'Sun and Moon alternate. Follow the numbers to the gate.'
        : 'Follow the numbers to the gate. Dashes mark a long shadow.'
  }
  for (const [id, d] of [
    ['prevRoute', -1],
    ['nextRoute', 1],
  ]) {
    el(id).disabled = traces.length === 1
    el(id).onclick = () => {
      page = (page + d + traces.length) % traces.length
      draw()
    }
  }
  draw()
  el('patterns').showModal()
}
