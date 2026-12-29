import { el } from './ui.js'
// Two stitches in the hem of the last route, matching the sisters’ thread colours.
function swallow(x, y, flip, ink) {
  return `<g transform="translate(${x} ${y}) scale(${flip} 1)" fill="${ink}"><polygon points="16,-3 11,-1 7,3 -1,5 -14,13 -7,4 -17,5 -5,1 -13,-14 -6,-11 2,-1 1,-15 6,-8 7,-3 11,-4"/><circle cx="10" cy="-2" r="0.9" fill="#33172a"/></g>`
}
export function showTrace({ route, cells }, pair = false) {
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
    '<svg viewBox="' +
    (pair ? '-38' : '0') +
    ' 0 ' +
    (pair ? w + 76 : w) +
    ' ' +
    h +
    '" role="img" aria-label="Your completed path across the lake"><g stroke-width="2" fill="none">' +
    paths +
    '</g>' +
    pts +
    (pair
      ? swallow(-17, h * 0.67, 1, '#ffcd70') + swallow(w + 17, h * 0.33, -1, '#82ecff')
      : '') +
    '</svg>'
}
