// One run has a single source of truth. A crossing only counts after landing.
// Rendering and time never determine which destinations are legal.
import {
  actor,
  board,
  complete,
  distance,
  levels,
  next,
  solve,
  start,
  vectors,
} from './levels.mjs'

const isDirection = (d) => Number.isInteger(d) && d >= 0 && d < vectors.length
const count = (n) => Number.isSafeInteger(n) && n >= 0

export class Run {
  hints = 0
  undos = 0
  rewind = 0
  past = []
  pending = null

  constructor(cells, direction) {
    if (!isDirection(direction)) throw new RangeError('Invalid direction')
    this.cells = cells
    this.route = start(cells)
    this.dir = direction
  }
  get won() {
    return complete(this.cells, this.route)
  }
  get gold() {
    return this.won && !this.hints && !this.undos
  }
  get target() {
    return next(this.cells, this.route, this.dir)
  }
  turn(n) {
    if (this.pending || this.won || !Number.isSafeInteger(n)) return false
    this.dir = ((n % vectors.length) + vectors.length) % vectors.length
    return true
  }
  begin() {
    if (this.pending) return null
    const end = this.target
    if (!end) return null
    this.rewind = 0
    this.pending = Object.freeze({
      end,
      dir: this.dir,
      long: distance(actor(this.cells, this.route), end) === 2,
    })
    return this.pending
  }
  land(move) {
    // Identity matters. Discard double callbacks and stale animations from a reset.
    if (!move || move !== this.pending) return false
    this.pending = null
    this.past.push(move.dir)
    this.route.push(move.end)
    return true
  }
  undo(steps = 1) {
    if (this.pending || this.won || !count(steps) || !steps || !this.past.length) return false
    const n = Math.min(steps, this.past.length)
    this.undos += n
    this.rewind = 0
    this.dir = this.past[this.past.length - n]
    this.past.length -= n
    this.route.length -= n
    return true
  }
  recovery() {
    if (this.pending || this.won) return 0
    let n = 0
    while (
      n < this.past.length &&
      !solve(this.cells, this.route.slice(0, this.route.length - n))
    )
      n++
    return (this.rewind = n)
  }
  hint() {
    if (this.pending || this.won) return null
    this.hints++
    const path = solve(this.cells, this.route)
    if (path) this.turn(path[0])
    else this.recovery()
    return path
  }
  bookmark(i) {
    // Rewinding to the pier or asking for the first direction still uses help.
    if (this.won || (!this.past.length && !this.hints && !this.undos)) return null
    return {
      i,
      moves: this.past.slice(),
      dir: this.dir,
      hints: this.hints,
      undos: this.undos,
    }
  }

  // Rebuild each landing with the same rules as live input. A stored route
  // contains directions only, never mutable scene data or a trusted win flag.
  static restore(save) {
    if (
      !save ||
      !Number.isInteger(save.i) ||
      !levels[save.i] ||
      !Array.isArray(save.moves) ||
      (!save.moves.length && !save.hints && !save.undos) ||
      !isDirection(save.dir) ||
      !count(save.hints) ||
      !count(save.undos)
    )
      return null
    const cells = board(save.i)
    if (save.moves.length >= cells.length - 1) return null
    const run = new Run(cells, save.dir)
    for (const d of save.moves) {
      if (!isDirection(d) || !run.turn(d) || !run.land(run.begin())) return null
    }
    run.turn(save.dir)
    run.hints = save.hints
    run.undos = save.undos
    return run
  }
}
