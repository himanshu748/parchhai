import { el, focusMode, reduced } from './ui.js'
import { fit, render, resetWater } from './stage.js'
import { lamps, vectors, distance } from './levels.mjs'
import { breeze } from './city.js'
export function createReplay({ splash, fx }, restoreSky) {
  let theatre = null
  // Read the winning trail. Replays have their own clock and never call move,
  // saveRun or win. A slow frame or a suspended tab cannot skip a crossing.
  const beat = 1720
  function stopFilm() {
    if (!theatre) return
    const { route, dir } = theatre
    theatre = null
    el('cinema').hidden = true
    el('play').hidden = el('dialog').hidden = false
    restoreSky()
    fit()
    render(0, 0, route, dir, null, null, true)
    if (focusMode.keyboard) el('replay').focus({ preventScroll: true })
  }
  function pauseFilm() {
    if (!theatre) return
    theatre.paused = !theatre.paused
    theatre.last = null
    el('freeze').textContent = theatre.paused ? 'Resume' : 'Pause'
  }
  el('freeze').onclick = pauseFilm
  el('endFilm').onclick = stopFilm
  function play(run, label) {
    if (theatre || !run.won) return
    theatre = {
      cells: run.cells,
      route: run.route.slice(),
      past: run.past.slice(),
      dir: run.dir,
      elapsed: 0,
      last: null,
      paused: false,
      step: -1,
    }
    el('dialog').hidden = el('play').hidden = true
    el('cinema').hidden = false
    el('freeze').textContent = 'Pause'
    el('slate').textContent = label
    if (focusMode.keyboard) el('freeze').focus({ preventScroll: true })
    resetWater()
    projectFilm(performance.now())
  }
  function projectFilm(now) {
    const film = theatre
    const { cells, route, past, dir } = film
    const dt =
      film.last === null || film.paused ? 0 : Math.max(0, Math.min(150, now - film.last))
    film.elapsed += dt
    film.last = now
    const length = past.length * beat + 1350
    if (film.elapsed >= length) return stopFilm()
    const i = Math.floor(film.elapsed / beat)
    const r = route.slice(0, cells.players + i)
    const goal = route[r.length]
    const moved = film.step !== i
    if (moved && i) {
      splash(-vectors[past[i - 1]][0], distance(r.at(-1), r[i - 1]) === 2)
      fx(goal ? 776 : 610, 1.1)
    }
    film.step = i
    const fraction = film.elapsed / beat - i
    const q = Math.max(0, Math.min(1, (fraction - 0.21) / 0.79))
    const motion = !reduced && goal ? { end: goal, phase: q * q * (3 - 2 * q) } : null
    const t = reduced ? 0 : film.elapsed / 1000
    el('take').textContent = Math.min(i + 1, past.length) + ' / ' + past.length
    el('timebar').firstChild.style.transform = 'scaleX(' + film.elapsed / length + ')'
    breeze(t, lamps(cells, r) / cells.total, reduced)
    render(t, dt / 1000, r, past[i] ?? dir, goal, motion, reduced, !reduced)
  }

  return {
    play,
    stop: stopFilm,
    pause: pauseFilm,
    frame: projectFilm,
    resetTime() {
      if (theatre) theatre.last = null
    },
    get active() {
      return !!theatre
    },
    get paused() {
      return !!theatre?.paused
    },
  }
}
