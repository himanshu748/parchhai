import { el, reduced } from './ui.js'

// Keep the chosen view across landings. Orbit never changes the light
// direction or the puzzle. Leaving the lens restores overhead picking.
export function createLens(onChange, locked, supportsFilm) {
  const world = el('world'),
    button = el('waterView')
  let orbit = null,
    active = null
  function set(enabled) {
    const startYaw = innerWidth < innerHeight ? -0.43 : -0.21
    active = enabled
      ? {
          yaw: startYaw,
          startYaw,
          pitch: 0.19,
          approach: reduced ? 0 : 1,
        }
      : null
    orbit = null
    document.body.classList.toggle('closeup', enabled)
    button.setAttribute('aria-pressed', String(enabled))
    button.querySelector('span').textContent = enabled ? 'Overhead' : 'Water view'
    button.title = enabled ? 'Return to the board (V)' : 'Look across the lake (V)'
  }
  function toggle() {
    if (locked() || button.hidden || el('play').hidden) return
    set(!active)
    onChange()
  }
  button.onclick = toggle
  world.addEventListener('pointerdown', (e) => {
    if (!active || locked() || !e.isPrimary || e.button !== 0) return
    orbit = { id: e.pointerId, x: e.clientX, y: e.clientY, ...active }
    world.setPointerCapture(e.pointerId)
  })
  world.addEventListener('pointermove', (e) => {
    if (!orbit || e.pointerId !== orbit.id || locked()) return
    active.yaw = orbit.yaw + ((orbit.x - e.clientX) * 5.3) / innerWidth
    active.pitch = Math.max(
      0.09,
      Math.min(0.52, orbit.pitch + ((e.clientY - orbit.y) * 1.4) / innerHeight),
    )
    onChange(true)
  })
  const release = () => {
    orbit = null
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    world.addEventListener(name, release)
  window.addEventListener('blur', release)
  window.addEventListener('resize', release)
  function reset() {
    set(false)
    button.hidden = !supportsFilm()
  }
  return {
    toggle,
    open() {
      if (supportsFilm()) set(true)
    },
    landed(won) {
      release()
      if (!won || !active) return false
      reset()
      return true
    },
    release,
    get view() {
      return active
    },
    reset,
  }
}
