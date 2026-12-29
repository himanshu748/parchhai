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

// The return to the lake. This set starts with no long shadows. Each
// completed knot mends one span, which either sister can then use.
export const mending = [
  {
    name: 'A Loose End',
    theme: 8,
    rows: ['ooG', 'oo.', 'S.T'],
    knots: [0],
    line: 'On the way home, Tara catches her sleeve on a nail. “That was my good one,” she says.',
  },
  {
    name: 'The Darning Egg',
    theme: 9,
    rows: ['oG.', 'ox+', 'SoT'],
    knots: [5],
    line: 'I slip a guava into the sleeve to hold it round. She takes a bite through the hole.',
  },
  {
    name: 'The Inside',
    theme: 12,
    rows: ['+Gxo', 'xooo', 'SooT'],
    knots: [2, 6],
    line: 'I turn the sleeve inside out. Seven rows of tiny red stitches. One for each monsoon.',
  },
  {
    name: 'A Pair of Swallows',
    theme: 15,
    rows: ['G.o', '.oo', '+oo', 'SoT'],
    knots: [5, 9],
    line: 'We sew two swallows over the tear. On the walk back, she keeps flapping her arm.',
  },
]
export function mend(i) {
  const { rows, knots } = mending[i]
  const cells = layout(rows, knots.length)
  cells.knots = knots
  cells.mend = true
  return cells
}
