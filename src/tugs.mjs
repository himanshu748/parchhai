import { layout } from './levels.mjs'

export const patterns = [
  {
    name: 'The Hem',
    theme: 1,
    rows: ['oGoo', '.oo.', 'SooT'],
    knots: [5],
    line: '“Hold still, Chutki.” Tara pinned the end of my scarf to hers. I was six, and the fair was crowded.',
  },
  {
    name: 'Kite String',
    theme: 5,
    rows: ['.Go.', 'ooo.', 'xooo', 'SooT'],
    knots: [9, 5],
    line: 'A paper kite snagged on the clock tower. I ran after it. One sharp tug at my neck. Wait.',
  },
  {
    name: 'The Lost Child',
    theme: 10,
    rows: ['.Goo', 'o.oo', 'o.oo', 'S.oT'],
    limit: 1,
    knots: [10, 6],
    line: 'The man with the loudspeaker asked my name. “I’m not lost,” I told him. “It’s my big sister.”',
  },
  {
    name: 'Two Tugs',
    theme: 13,
    rows: ['.Go.', 'oooo', 'SooT'],
    knots: [5, 6, 4],
    line: 'Two little pulls on the cloth. I pulled twice, too. We found each other by winding the scarves round our fists.',
  },
]
export function weave(i) {
  const { rows, limit, knots } = patterns[i]
  const cells = layout(rows, limit)
  cells.knots = knots
  return cells
}
