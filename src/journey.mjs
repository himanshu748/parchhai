import { actor, distance, inspectRay, lamps, next, vectors } from './levels.mjs'

// The voice belongs to a landing, never to a timer. Undo, old saves, skipped
// chapters and two-stone drags all reconstruct the same conversation.
const lines = [
  ['“Tara, can you see my lamp?”', 'Her window answers. Twice.'],
  ['I lean over the well. “Tara?”', '“Chutki…” A voice in the well.', '“Chutki! Over here!”'],
  [
    'Only Tara calls me Chutki.',
    'A jasmine bud floats past.',
    'Another, caught in the latch.',
  ],
  ['A bell as I step out.', 'The bell falls silent.', 'Then who rang it again?'],
  ['I hold my lamp still.', 'Below me, a hand moves.', 'She points at my shawl.'],
  ['Tara wove the red border.', 'One loose end. I pull.', 'The thread touches water.'],
  ['Our first star, above the dome.', 'That night I ran ahead.', 'The bridge went under.'],
  ['I lower the thread again.', 'A tug against my wrist.', 'Two. I know that signal.'],
  ['She’s there. The pier is gone.', 'My shadow held!', 'I wind the thread around my wrist.'],
  ['“Have you seen my sister?”', 'He points across the water.', '“Every evening,” he says.'],
  ['How do I answer her?', 'I tie my end to the stone.', 'I give the thread two tugs.'],
  ['I lift my lamp.', 'A flicker through the mist.', 'She lifts hers.'],
  ['“Chutki, wait for me!”', '“Your turn, Tara.”', '“Save me a place.”'],
  ['This time I wait.', '“Go on, Tara.”', 'We reach the same door.'],
  ['One shadow between us.', '“You take it.”', 'Two tugs at my sleeve.'],
  ['The first birds are awake.', '“Did you bring the tea?”', '“I brought two cups.”'],
]
export function voice(stage, { cells, route }, extra) {
  if (extra) return ''
  const count = lamps(cells, route)
  const pair = cells.players === 2
  if (route.at(-1).kind === 'G') {
    if (!pair || route.at(-2).kind === 'G') return ''
    return route.length % 2 ? '“Tara, I’m here.”' : '“Come on, Chutki.”'
  }
  if (!count) return lines[stage][0]
  if (count === cells.total) return lines[stage].at(-1)
  if (pair && count === 2 && stage === 12) return '“Now you, Chutki.”'
  if (cells.limit && distance(route.at(-1), route.at(-1 - cells.players)) === 2) {
    if (stage === 8) return lines[stage][1]
    if (pair) return route.length % 2 ? '“I’ve got you, Chutki.”' : '“I’ve got you, Tara.”'
    if (stage === 10) {
      const [near] = cells.rays[route.at(-2).id].find((ray) => ray[1] === route.at(-1))
      if (near) return 'My shadow crosses a sunken step.'
    }
  }
  const middle = stage === 8 ? -1 : pair || stage === 1 ? 1 : Math.ceil(cells.total / 2)
  return count === middle ? lines[stage][1] : ''
}

// Never evaluate a proposed step. Once the player is standing on a
// cut vertex, leaving it strands one bank. A stretch or a second keeper
// would invalidate this test. Ignore carvings so warnings are conservative.
export function splitShore(cells, route) {
  if (cells.players !== 1 || cells.limit || route.length <= 1) return false
  const unlit = cells.filter((c) => c.kind !== 'G' && !route.includes(c))
  if (unlit.length < 2) return false
  const seen = new Set([unlit[0]])
  for (const from of seen)
    for (const lamp of unlit) if (distance(from, lamp) === 1) seen.add(lamp)
  return seen.size !== unlit.length
}

export function answer(cells, route, dir) {
  const why = inspectRay(cells, route, dir)
  if (typeof why !== 'string') return ''
  const [near] = cells.rays[actor(cells, route).id][dir]
  if (why === 'gap' && near) return 'That stone sank. Turn the sun.'
  return (
    {
      straight: 'Leave the gold + along a row or column.',
      diagonal: 'Leave the blue × diagonally.',
      keeper: 'Your sister stands there. Turn the sun.',
      gate: 'Light every lamp to open the gate.',
      ring: 'Cross each ring with both threads first.',
      gap: 'Only open water. Turn the sun.',
      short: 'Only neighbouring stones are within reach.',
      spent: 'No long shadows left. Aim one step away.',
      sunk: 'That stone has already sunk.',
    }[why] || ''
  )
}

// A handoff shows every legal step, including losing moves. It never
// selects a direction or looks beyond the current turn.
export function handoff(stage, { cells, route, pending }, extra) {
  if (extra || stage !== 12 || pending || route.length !== 3) return []
  return vectors.map((_, d) => next(cells, route, d)).filter(Boolean)
}

export const passages = [
  'A light after seven monsoons. I run down the steps.',
  '“Chutki!” Her voice leads me to a door scented with jasmine.',
  'Come and find me. I know the way to the crossing bell.',
  'A second peal rolls across the lake.',
  'In the water she points to a red thread.',
  'I follow it to the steps where we watched the stars.',
  'I won’t run ahead of you again, Tara.',
  'Two tugs. She’s there, beyond the broken pier.',
  'On the far bank, an oar taps the steps.',
  'Every evening. She was looking for me too.',
  'I send our signal back across the water.',
  'Two lamps. This time we cross together.',
  '“You still walk too fast,” she says. I stop.',
  'She takes the lead. Our thread draws tight.',
  'We step through the blue door hand in hand.',
]
