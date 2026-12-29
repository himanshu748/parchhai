import { el } from './ui.js'
export function showTrace({ route, cells }) {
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
