import { gateOpen, woven } from './knots.mjs'
// . water   S start   G gate   o lamp   + cardinal   x diagonal
export const levels = [
  [
    'First Light',
    ['..G', '.o.', 'S..'],
    'For seven monsoons I’ve lit a lamp for my sister. Tonight her window answers.',
  ],
  [
    'The Stepwell',
    ['.oG', 'o..', 'So.'],
    '“Tara!” I call down the well. My echo calls me by my pet name. “Chutki!”',
  ],
  [
    'Jasmine Court',
    ['ooG', '.oo', 'So.'],
    'Jasmine on the latch. When we were little, it meant “Come and find me.”',
  ],
  [
    'The Crossroads',
    ['o+G', '.o.', 'S+o'],
    'The crossing bell rings once for each traveller. I stand alone. It rings twice.',
  ],
  [
    'Mirror Lake',
    ['.oG', 'oxo', 'S.o'],
    'My reflection lifts her lamp. I keep mine still. She points to my shawl.',
  ],
  [
    'The Weaver',
    ['..oG', 'ox+o', '.ox.', 'So..'],
    'Tara and I wove this shawl. I tease out a red thread and lower it into the lake.',
  ],
  [
    'The Observatory',
    ['oo.G', '.xoo', 'oo+.', 'S+o.'],
    'I ran ahead to see the first star. The flood took the bridge between us.',
  ],
  [
    'Dawn Gate',
    ['.o+G', 'o+x.', '.xo+', 'So.o'],
    'Where the steps run out, I feel two tugs. Our old signal for “I’m here.”',
  ],
  [
    'The Broken Pier',
    ['ooG', '..o', 'S..'],
    'The pier is gone. I stretch its shadow across the gap.',
    1,
  ],
  [
    'The Ferryman',
    ['oooG', 'oo..', 'S.o+'],
    '“She waited here every evening,” says the ferryman. “On the other shore.”',
    1,
  ],
  [
    'Vanishing Steps',
    ['o..G', 'o.x+', 'oo.o', 'So.o'],
    'I tie my end to the last stone. Two tugs to tell her I’m still here.',
    2,
  ],
  [
    'The Longest Dusk',
    ['ooxG', 'o.o.', 'o+.o', 'So+o'],
    'I lift my lamp above my head. Across the water, a second sun rises.',
    2,
  ],
  [
    'Two Flames',
    ['oG.', 'ooo', 'S.T'],
    'Tara wrings out her shawl. “You still walk too fast,” she says.',
  ],
  [
    'The Crossing',
    ['.G..', 'xooo', '.+oo', 'S.oT'],
    'For once I don’t run ahead. I sit beside her until she’s ready to lead.',
  ],
  [
    'A Shared Sky',
    ['.Goo', 'ox+.', 'oo..', 'SooT'],
    'At the blue door she tugs my sleeve twice. I take her hand.',
    1,
  ],
  [
    'First Dawn',
    ['.Gox', 'ox.o', '+ooo', 'SooT'],
    'At dawn we put out both lamps. For the first time in seven monsoons, I make tea for two.',
    2,
  ],
]
export const vectors = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
]
// A second trail begins on T. Appending one step automatically passes
// control back to the other Keeper. Both trails finish on the same gate.
export function layout(rows, limit = 0) {
  const cells = []
  rows.forEach((row, z) =>
    [...row].forEach((kind, x) => {
      if (kind !== '.') cells.push({ kind, x, z, id: cells.length })
    }),
  )
  cells.players = 1 + Number(cells.some((c) => c.kind === 'T'))
  cells.limit = limit
  cells.total = cells.length - 1 - cells.players
  cells.mapXY = new Map(cells.map((c) => [c.x + 16 * c.z, c]))
  cells.rays = cells.map((c) =>
    vectors.map(([x, z]) =>
      [1, 2].map((n) => cells.mapXY.get(c.x + n * x + 16 * (c.z + n * z))),
    ),
  )
  return cells
}
export function board(n) {
  return layout(levels[n][1], levels[n][3])
}
export function start(cells) {
  return ['S', 'T'].map((k) => cells.find((c) => c.kind === k)).filter(Boolean)
}
export const actor = (b, r) => r.at(-b.players)
export const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z))
export const lamps = (b, r) => Math.min(b.total, r.length - b.players)
export const complete = (b, r) => r.length === b.length + b.players - 1
export function remaining(b, r) {
  let n = b.mend ? woven(b, r) : b.limit
  for (let i = b.players; i < r.length; i++) if (distance(r[i], r[i - b.players]) === 2) n--
  return n
}
// A single ray test for moves, previews and explanations. The solver
// sees only destinations, while input can describe a specific obstruction.
export function inspectRay(b, r, d) {
  if (complete(b, r)) return 'finished'
  const p = actor(b, r)
  if (p.kind === '+' && d % 2) return 'straight'
  if (p.kind === 'x' && !(d % 2)) return 'diagonal'
  const [near, far] = b.rays[p.id][d]
  const short =
    near && (near.kind === 'G' || !r.includes(near) || (b.players === 2 && r.at(-1) === near))
  const c = short ? near : far
  if (!c) return 'gap'
  if (!short && !b.limit) return near ? 'sunk' : 'short'
  if (!short && remaining(b, r) <= 0) return 'spent'
  if (c.kind === 'G') {
    if (gateOpen(b, r)) return c
    return r.length < b.length - 1 ? 'gate' : 'ring'
  }
  if (b.players === 2 && c === r.at(-1)) return 'keeper'
  return r.includes(c) ? 'sunk' : c
}
export function next(b, r, d) {
  const result = inspectRay(b, r, d)
  return typeof result === 'string' ? null : result
}
// Inspect only the next turn. A warning never solves the puzzle for the player.
export function stranded(b, route, destination) {
  if (!destination) return false
  const after = [...route, destination]
  return !complete(b, after) && !vectors.some((_, d) => next(b, after, d))
}
export function solve(b, r) {
  if (complete(b, r)) return []
  for (let d = 0; d < 8; d++) {
    const c = next(b, r, d)
    if (c) {
      const path = solve(b, [...r, c])
      if (path) return [d, ...path]
    }
  }
  return null
}
