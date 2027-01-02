import { answer, voice, splitShore } from './journey.mjs'
import { stitches } from './knots.mjs'
import { el, focusMode } from './ui.js'
import { actor, distance, lamps, remaining, next, stranded, vectors } from './levels.mjs'
export function tip(message) {
  el('tip').textContent = message
}
export function refreshHud(run, { stage, extra, walk, finished, message, water, aimed }) {
  const { cells, route, past, dir, rewind } = run
  const q = actor(cells, route),
    count = lamps(cells, route),
    total = cells.total,
    goal = run.target
  const pair = cells.players === 2,
    blue = pair && route.length % 2 === 1
  const long = goal && distance(q, goal) === 2
  el('count').textContent = count + ' / ' + total + (total === 1 ? ' lamp' : ' lamps')
  const gems = el('gems')
  if (gems.children.length !== total)
    gems.replaceChildren(...Array.from({ length: total }, () => document.createElement('i')))
  for (const [i, dot] of [...gems.children].entries()) dot.classList.toggle('lit', i < count)
  const split = !walk && !extra && stage === 1 && splitShore(cells, route)
  const risk = !walk && stranded(cells, route, goal)
  const line =
    walk || finished || (!split && (risk || rewind)) || message
      ? ''
      : voice(stage, run, extra)
  if (el('voice').textContent !== line) el('voice').textContent = line
  el('cross').classList.toggle('risk', risk)
  el('cross').disabled = !goal || !!walk
  el('cross').textContent = long ? 'Stretch' : 'Cross'
  el('cross').classList.toggle('long', !!long)
  el('undoBtn').disabled = !past.length || !!walk
  for (const id of ['help', 'rules']) el(id).disabled = !!walk
  el('guide').textContent =
    stage === 0
      ? goal
        ? 'Hold Cross to preview  ·  Tap to cross'
        : 'Turn the sun  ·  Cross the shadow'
      : goal && !walk
        ? 'Hold ' + (long ? 'Stretch' : 'Cross') + ' to see the next turn'
        : 'Tap a stone to aim  ·  Tap again to cross'
  if (!walk && !goal && (!past.length || cells.knots))
    el('guide').textContent = 'Drag from the Keeper   ·   Or tap to aim'
  if (!walk && !pair && !past.length && !goal && !extra)
    el('guide').textContent = 'Drag through two stones  ·  Or tap to aim'
  if (risk) el('guide').textContent = 'Hold to preview  ·  Cross to go anyway'
  const info = []
  if (pair)
    info.push(
      extra ? (blue ? 'Moon’s turn' : 'Sun’s turn') : blue ? 'Tara · Moon' : 'Chutki · Sun',
    )
  const rings = cells.knots && stitches(cells, route)
  const done = rings?.filter((n) => n === 3).length
  if (rings) info.push(done + '/' + rings.length + (rings.length === 1 ? ' knot' : ' knots'))
  if (cells.limit)
    info.push(
      (rings ? 'Long ' : 'Long shadows  ') +
        remaining(cells, route) +
        ' / ' +
        cells.limit +
        (long && !walk ? ' (−1)' : ''),
    )
  el('turn').textContent = info.join('   ·   ')
  el('turn').classList.toggle('moon', !!blue)
  el('fresh').hidden = el('reclaim').hidden = !rewind || !!walk
  if (finished || message) return tip(message || 'The gate opens.')
  if (walk)
    return tip(
      long
        ? 'One long shadow spans the gap.'
        : !extra && stage < 2 && !past.length
          ? 'The step sinks as you leave it.'
          : 'Follow the shadow.',
    )
  if (!vectors.some((_, d) => next(cells, route, d))) {
    el('voice').textContent = ''
    showRewind(run)
    return tip(
      rings && done < rings.length
        ? 'An open ring remains. Try another path.'
        : count === total
          ? 'The gate is out of reach.'
          : total - count === 1
            ? 'One lamp is out of reach.'
            : total - count + ' lamps are out of reach.',
    )
  }
  if (split) {
    showRewind(run)
    el('guide').textContent = 'Two exits  ·  Both need this step'
    return tip('Leave here and one lamp is cut off.')
  }
  if (aimed && !extra && !goal && !rewind) return tip(answer(cells, route, dir))
  if (risk)
    return tip(
      pair
        ? (blue ? 'Sun' : 'Moon') + ' would have no way out.'
        : 'There’s no exit from that stone.',
    )
  if (cells.mend && extra.tug === 0 && count === total && !goal)
    return tip(
      route.at(-1).kind === 'G'
        ? 'Moon can stretch across the gap now.'
        : 'Knot tied. Save the stretch for Moon.',
    )
  if (long)
    return tip(
      pair
        ? 'Stretch spends one shared long shadow.'
        : 'Stretch across the gap for one long shadow.',
    )
  if (pair && count === total)
    return tip(
      goal
        ? 'Cross to the gate.'
        : route.at(-1).kind === 'G'
          ? 'Bring the other Keeper to the gate.'
          : 'Lead both Keepers to the gate.',
    )
  if (goal?.kind === 'G')
    return tip(
      !extra && stage === 0 ? 'The gate is lit. Cross again.' : 'Cross into the open gate.',
    )
  if (count === total) return tip('The sunstone has risen. Aim for the gate.')
  if (!extra && stage === 12 && count === 1 && blue)
    return tip(
      water
        ? goal
          ? 'Cross with Tara.'
          : 'Move Tara. Turn the sun to aim.'
        : 'Move Tara to a blue ring.',
    )
  if (q.kind === 'x') return tip('This stone only casts diagonal shadows.')
  if (q.kind === '+') return tip('This stone casts straight shadows only.')
  if (rings) {
    if (done === rings.length && cells.mend)
      return tip(
        remaining(cells, route)
          ? 'Knot tied. A long shadow is ready.'
          : 'Knots tied. Gather the remaining lamps.',
      )
    if (done === rings.length)
      return tip(
        rings.length === 1
          ? 'Knot tied. Gather the remaining lamps.'
          : 'Knots tied. Gather the remaining lamps.',
      )
    if (cells.mend) {
      if (!count && extra.tug === 0) return tip('Move Sun to the lamp directly above her.')
      if (count === 1 && extra.tug === 0) return tip('Move Moon up and left, to the ring.')
      if (extra.tug === 0 && count === 2) return tip('Take Sun diagonally through the ring.')
      if (rings.includes(blue ? 1 : 2))
        return tip('Cross the other diagonal to earn a stretch.')
      if (!done) return tip('Tie a knot to earn a long shadow.')
      if (remaining(cells, route) > 0) return tip('Either sister can use the new stretch.')
      return tip('Tie the next knot to earn a stretch.')
    }
    if (extra.tug === 0 && count < 2)
      return tip(!count ? 'Move Sun one step right.' : 'Move Moon one step left.')
    if (extra.tug === 0 && count === 2)
      return tip('Move Sun diagonally through the gold ring.')
    if (rings.includes(blue ? 1 : 2)) return tip('Cross the other diagonal to tie the knot.')
    return tip('Both sisters must cross each ring diagonally.')
  }
  if (stage === 0)
    return tip(
      goal
        ? 'Cross your shadow to the lamp.'
        : water
          ? 'Turn the sun until a bridge appears.'
          : dir === 0
            ? 'Drag from Chutki through the lamp to the gate.'
            : 'Aim the shadow at the glowing lamp.',
    )
  if (extra?.boat && !count)
    return tip(
      pair
        ? 'Take turns. Both Keepers must reach the gate.'
        : 'Light every lamp, then enter the gate.',
    )
  if (extra && !count)
    return tip(
      pair
        ? 'Take turns. Share one long shadow.'
        : cells.limit
          ? 'Save one stretch for an empty gap.'
          : 'Leave + straight and × diagonally.',
    )
  if (!count && stage === 8)
    return tip(
      water
        ? 'Aim for the upper left lamp in Overhead.'
        : 'Tap the upper left lamp to stretch across the gap.',
    )
  if (!count && stage === 12) return tip('Tara takes the next turn. Follow the diamond.')
  if (!count && stage === 14) return tip('Both Keepers share one long shadow.')
  if (!count && stage === 10) return tip('You can stretch across a stone after it sinks.')
  if (!count && stage === 15) return tip('Take turns. Save both long shadows for later.')
  if (goal?.kind === 'x') return tip('The blue × casts diagonally when you leave it.')
  if (goal?.kind === '+') return tip('The gold + casts straight when you leave it.')
  if (stage === 1 && !count && !extra && !water)
    return tip(
      goal
        ? 'Hold Cross to see your exits for free.'
        : 'Light all three lamps. Each step sinks.',
    )
  if (!extra && stage === 8 && count === 1 && !goal)
    return tip('Stretch spent. Turn to the next lamp.')
  tip(
    goal
      ? 'Cross to collect the lamp.'
      : water
        ? 'Use the arrows to turn the sun.'
        : 'Aim at a lamp or tap it to turn.',
  )
}
export function showRewind(run) {
  const rewind = run.rewind || run.recovery()
  el('reclaim').textContent = 'Rewind ' + rewind + (rewind === 1 ? ' move' : ' moves') + ' ↶'
  el('fresh').hidden = el('reclaim').hidden = !rewind
  el('guide').textContent = focusMode.keyboard
    ? 'Rewind to a way through  ·  R to restart'
    : 'Rewind to continue  ·  Restart for gold'
}

export function explainHint(run, path) {
  const { cells, route, dir } = run
  if (path) {
    const to = run.target
    const nextStep = path[1]
    if (to.kind === 'G')
      tip(
        path.length === 1
          ? 'The last crossing. Step through the gate.'
          : 'Enter the gate. Your partner follows.',
      )
    else if (distance(actor(cells, route), to) === 2) {
      const gap = cells.rays[actor(cells, route).id][dir][0]
      tip(gap ? 'Stretch across the stone that sank.' : 'Use a long shadow across the water.')
    } else if (to.kind === 'x' || to.kind === '+') {
      tip(
        to.kind === 'x'
          ? 'Take the blue ×. Leave it diagonally.'
          : 'Take the gold +. Leave it straight.',
      )
    } else if (cells.players === 2)
      tip(
        route.length % 2
          ? 'Move Moon here. Sun goes next.'
          : 'Move Sun here. Moon goes next.',
      )
    else if (nextStep != null) {
      const after = next(cells, [...route, to], nextStep)
      tip(
        after.kind === 'G'
          ? 'Take the last lamp, then the gate.'
          : distance(to, after) === 2
            ? 'Cross here. Save your stretch for the next move.'
            : 'Cross here. Your next exit is ' + (nextStep % 2 ? 'diagonal.' : 'straight.'),
      )
    }
  } else {
    showRewind(run)
    const n = run.rewind
    tip('Undo ' + n + (n === 1 ? ' move' : ' moves') + ' to find a way through.')
  }
}
