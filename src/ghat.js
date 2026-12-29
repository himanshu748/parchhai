import * as T from 'three'
import { art, gate, traveller, aura } from './sculpt.js'
import { stride } from './stride.js'

// A carved veranda seen once from the steps, once from inside the tea stall.
// All masonry and inlay are baked into a single mesh.
function veranda() {
  const { box, cyl, bead, ring, add, finish } = art()
  const clay = 0xb34b31,
    buff = 0xffbc75,
    ink = 0x462435,
    teal = 0x1d6571
  for (let j = 0; j < 5; j++) {
    const y = -0.087 - j * 0.145
    box(0, y, 0.12 + j * 0.23, 12, 0.17, 2.3, j % 2 ? 0xbd6543 : 0xda895b)
    box(0, y + 0.044, 1.274 + j * 0.23, 12, 0.026, 0.024, buff)
  }
  for (let i = -10; i <= 10; i++) {
    box(i * 0.55, 0.006, 1, 0.185, 0.01, 0.185, teal, Math.PI / 4)
    box(i * 0.55, 0.014, 1, 0.091, 0.009, 0.091, buff, Math.PI / 4)
  }
  for (const x of [-4.5, -1.5, 1.5, 4.5]) {
    box(x, 0.14, -0.75, 0.46, 0.28, 0.46, clay)
    cyl(x, 1.24, -0.75, 0.112, 0.154, 2, 0xea9764, 8)
    for (const y of [0.3, 0.41, 1.98, 2.12, 2.22]) {
      cyl(x, y, -0.75, 0.21, 0.216, 0.065, buff, 8)
      ring(x, y - 0.048, -0.75, 0.17, 0.022, ink)
    }
  }
  const arch = new T.Shape()
  arch.moveTo(-1.5, 3.18)
  arch.lineTo(-1.5, 2)
  arch.lineTo(-1.31, 2)
  arch.bezierCurveTo(-1.31, 2.37, -1.06, 2.28, -1.06, 2.46)
  arch.bezierCurveTo(-1, 2.69, -0.72, 2.57, -0.62, 2.74)
  arch.bezierCurveTo(-0.43, 2.92, -0.22, 2.77, 0, 3.04)
  arch.bezierCurveTo(0.22, 2.77, 0.43, 2.92, 0.62, 2.74)
  arch.bezierCurveTo(0.72, 2.57, 1, 2.69, 1.06, 2.46)
  arch.bezierCurveTo(1.06, 2.28, 1.31, 2.37, 1.31, 2)
  arch.lineTo(1.5, 2)
  arch.lineTo(1.5, 3.18)
  arch.closePath()
  for (const x of [-3, 0, 3]) {
    for (const [dy, z, c] of [
      [-0.05, -0.89, buff],
      [0, -0.82, clay],
    ])
      add(
        new T.ExtrudeGeometry(arch, { depth: 0.29, curveSegments: 6, bevelEnabled: false }),
        c,
        x,
        dy,
        z,
      )
    for (const side of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const angle = (j * Math.PI) / 4
        bead(
          x + side * 1.2 + 0.115 * Math.sin(angle),
          2.822 + 0.115 * Math.cos(angle),
          -0.52,
          0.042,
          0.044,
          buff,
        )
      }
  }
  box(0, 3.18, -0.75, 9.6, 0.08, 1.1, teal)
  box(0, 3.29, -0.75, 9.85, 0.14, 1.24, buff)
  return finish()
}
function tray() {
  const { cyl, ring, finish } = art()
  cyl(0, 0.11, 0, 0.28, 0.32, 0.22, 0x693d38, 12)
  ring(0, 0.22, 0, 0.28, 0.015, 0xffc253)
  for (const x of [-0.123, 0.123]) {
    cyl(x, 0.302, 0, 0.074, 0.045, 0.16, 0xd97742, 12)
    cyl(x, 0.384, 0, 0.067, 0.067, 0.005, 0x582513)
    ring(x, 0.381, 0, 0.074, 0.007, 0xffcd8a)
  }
  return finish()
}
export function createGhat(renderer, red, moon) {
  const set = new T.Scene(),
    cam = new T.PerspectiveCamera(37, 1, 0.1, 70)
  const rim = new T.DirectionalLight(0xffd38b, 3.2)
  rim.position.set(-3, 4, -3)
  const sun = new T.DirectionalLight(0xffdec1, 2.25)
  sun.position.set(4, 4, 3)
  const fill = new T.HemisphereLight(0xffecd2, 0xef9ab0, 1.8)
  const tea = tray()
  tea.position.set(0, 0.01, 0.48)
  const far = gate()
  far.position.set(0.85, -0.43, -5.9)
  const signal = aura()
  signal.position.set(0.85, 0.48, -5.45)
  const flicker = new T.PointLight(0xff812b, 2, 3)
  flicker.position.set(0.85, 0.48, -5.4)
  set.add(veranda(), rim, sun, fill, far, signal, flicker, tea)
  const actors = [red, moon].map((keeper, i) => {
    const root = new T.Group(),
      body = keeper ? keeper.clone() : traveller()
    if (keeper) {
      body.rotation.set(0, 0, 0)
      body.visible = true
    }
    const shade = new T.Mesh(
      new T.CircleGeometry(0.32, 32),
      new T.MeshBasicMaterial({ color: 0x392036, transparent: true, opacity: 0.48 }),
    )
    shade.rotation.x = -Math.PI / 2
    shade.position.y = 0.012
    shade.scale.y = 0.61
    const glow = aura()
    glow.position.set(0, i ? 0.94 : 1.01, i ? 0.245 : 0.3)
    glow.material.color.set(i ? 0x75ddff : 0xffb742)
    root.add(body, shade, glow)
    set.add(root)
    root.rotation.y = i ? -1.25 : 1.25
    return { root, body, glow }
  })
  const steam = Array.from({ length: 14 }, () => {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: signal.material.map,
        color: 0xfff6ee,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    set.add(s)
    return s
  })
  return (end, t) => {
    const approach = T.MathUtils.smoothstep(t, 0, 3.95)
    cam.aspect = innerWidth / innerHeight
    const d = Math.max(4.05, (end ? 3.81 : 3.33) / cam.aspect)
    cam.position.set(
      end ? -0.59 + 0.16 * t : 0.39 - 0.11 * t,
      end ? 1.1 + 0.14 * approach : 1.08 + 0.24 * approach,
      d + (end ? 0.7 : 1.17) - 0.67 * approach,
    )
    cam.lookAt(0, end ? 0.72 : 0.91, 0)
    cam.updateProjectionMatrix()
    tea.visible = end
    signal.visible = far.visible = !end
    const pulse = [2.05, 2.86].reduce((v, n) => v + Math.exp(-((t - n) ** 2) / 0.036), 0)
    signal.scale.setScalar(0.08 + 1.94 * pulse + (t > 3 ? 0.64 : 0))
    flicker.intensity = end ? 0 : 1.5 + pulse * 9
    for (const [i, { root, body, glow }] of actors.entries()) {
      root.visible = !i || end
      const p = i ? T.MathUtils.smoothstep(t, 0.41, 4.35) : approach
      const x = end ? 1.15 - 0.69 * p : 0.52
      root.position.set(
        i ? x : -x,
        0.01 + (end ? 0.046 * Math.abs(Math.sin(6 * Math.PI * p)) : 0),
        0.17,
      )
      root.rotation.y = end ? (i ? -1.03 : 1.03) : 1.42 + 0.73 * approach
      if (body.morphTargetInfluences) stride(body, end ? p : 0)
      glow.scale.setScalar(
        (0.52 + 0.03 * Math.sin(12 * t)) *
          (end ? 1 - T.MathUtils.smoothstep(t, 3.9, 4.7) : 1),
      )
    }
    steam.forEach((s, i) => {
      const age = (t * 0.61 + i / 14) % 1
      s.visible = end
      s.position.set(
        (i % 2 ? 0.123 : -0.123) + Math.sin(age * 6 + t * 2) * age * 0.052,
        0.4 + 0.56 * age,
        0.5,
      )
      s.material.opacity = 0.27 * Math.sin(Math.PI * age)
      s.scale.setScalar(0.09 + 0.22 * age)
    })
    renderer.render(set, cam)
  }
}
