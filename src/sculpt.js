import * as T from 'three'
import { stoneFinish } from './patina.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = 2 * Math.PI,
  stone = 0xb96049,
  sun = 0xffd680,
  clay = 0xeb9562,
  sepia = 0x532644,
  marble = 0xffd696,
  ink = 0x321e38
const lit = stoneFinish()
export function art() {
  const parts = []
  function add(g, c, x, y, z, r = 0) {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv')
    g.rotateY(r)
    g.translate(x, y, z)
    const colors = new Float32Array(g.attributes.position.count * 3),
      v = new T.Color(c)
    for (let i = 0; i < colors.length; i += 3) v.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }
  const box = (x, y, z, a, b, d, c, r) => add(new T.BoxGeometry(a, b, d), c, x, y, z, r)
  const cyl = (x, y, z, a, b, H, c, n = 16, r = 0) =>
    add(new T.CylinderGeometry(a, b, H, n), c, x, y, z, r)
  const bead = (x, y, z, a, H, c) =>
    add(new T.SphereGeometry(1, 12, 8).scale(a, H, a), c, x, y, z)
  const ring = (x, y, z, a, d, c, n = 36) =>
    add(new T.TorusGeometry(a, d, 5, n).rotateX(Math.PI / 2), c, x, y, z)
  const finish = () => new T.Mesh(mergeGeometries(parts), lit)
  return { add, box, cyl, bead, ring, finish }
}
export function court(k) {
  const { box, cyl, ring, finish } = art()
  // Layers taper like carved, inverted balconies
  cyl(0, -1.32, 0, 0.21, 0.024, 0.58, sepia, 8)
  cyl(0, -1.06, 0, 0.39, 0.27, 0.11, sun, 8)
  cyl(0, -0.78, 0, 0.79, 0.32, 0.5, stone, 8)
  cyl(0, -0.58, 0, 0.78, 0.78, 0.09, sepia, 8)
  for (let i = 0; i < 8; i++) {
    let a = (TAU * i) / 8
    cyl(Math.sin(a) * 0.56, -0.64, Math.cos(a) * 0.56, 0.125, 0.046, 0.4, clay, 6)
  }
  box(0, -0.48, 0, 1.48, 0.16, 1.48, stone)
  box(0, -0.39, 0, 1.61, 0.045, 1.61, sun)
  box(0, -0.26, 0, 1.57, 0.22, 1.57, sepia)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    for (let j = -3; j <= 3; j++) {
      let x = 0.219 * j
      box(
        x * Math.cos(a) + 0.79 * Math.sin(a),
        -0.255,
        0.79 * Math.cos(a) - x * Math.sin(a),
        0.102,
        0.16,
        0.046,
        j % 2 ? stone : clay,
        a,
      )
    }
  }
  box(0, -0.14, 0, 1.73, 0.065, 1.73, clay)
  box(0, -0.062, 0, 1.66, 0.1, 1.66, marble)
  box(0, -0.013, 0, 1.54, 0.028, 1.54, stone)
  // Dark glazed tiles give the gold inlay and light a contrasting ground.
  box(0, 0.002, 0, 1.47, 0.014, 1.47, k === 'o' ? 0x286064 : k === 'x' ? 0x263e60 : 0x80303a)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      box(i * 0.635, 0.017, j * 0.635, 0.112, 0.024, 0.112, clay, Math.PI / 4)
      cyl(i * 0.635, 0.035, j * 0.635, 0.036, 0.047, 0.028, sun, 8)
    }
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    box(
      Math.sin(a) * 0.58,
      0.013,
      Math.cos(a) * 0.58,
      0.064,
      0.012,
      0.12,
      i % 2 ? sun : clay,
      a + Math.PI / 4,
    )
  }
  ring(0, 0.016, 0, 0.517, 0.013, stone)
  cyl(0, 0.012, 0, 0.452, 0.46, 0.025, k === 'x' ? 0x254653 : sepia, 24)
  ring(0, 0.031, 0, 0.423, 0.012, sun)
  if (k === '+' || k === 'x')
    for (let i = 0; i < 4; i++) {
      let a = (i * Math.PI) / 2 + (k === 'x' ? Math.PI / 4 : 0)
      box(
        0.37 * Math.sin(a),
        0.052,
        0.37 * Math.cos(a),
        0.112,
        0.03,
        0.56,
        k === 'x' ? 0x44ece6 : ink,
        a,
      )
      box(0.328 * Math.sin(a), 0.072, 0.328 * Math.cos(a), 0.04, 0.012, 0.44, sun, a)
    }
  return finish()
}
export function gate() {
  const { box, cyl, bead, ring, add, finish } = art()
  for (const x of [-0.59, 0.59])
    for (const z of [-0.45, 0.22]) {
      box(x, 0.17, z, 0.28, 0.34, 0.28, stone)
      cyl(x, 0.78, z, 0.097, 0.12, 1, clay, 8)
      for (const h of [0.13, 0.26, 0.49, 1.09])
        ring(x, h, z, h < 0.3 ? 0.143 : 0.117, 0.014, marble, 12)
      for (const h of [0.35, 0.42, 1.14, 1.23]) box(x, h, z, 0.24, 0.052, 0.24, sun)
    }
  for (const z of [-0.45, 0.22]) {
    const a = new T.Shape()
    a.moveTo(-0.69, 1.55)
    a.lineTo(-0.69, 0.9)
    a.lineTo(-0.49, 0.9)
    a.bezierCurveTo(-0.46, 1.31, -0.21, 1.19, 0, 1.45)
    a.bezierCurveTo(0.21, 1.19, 0.46, 1.31, 0.49, 0.9)
    a.lineTo(0.69, 0.9)
    a.lineTo(0.69, 1.55)
    a.closePath()
    add(
      new T.ExtrudeGeometry(a, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSegments: 1,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        curveSegments: 7,
      }),
      stone,
      0,
      0,
      z - 0.06,
    )
  }
  // Brass edging follows the pointed arch above the entry.
  for (const side of [-1, 1]) {
    const a = new T.CubicBezierCurve3(
      new T.Vector3(0.49 * side, 0.9, 0.3),
      new T.Vector3(0.46 * side, 1.31, 0.3),
      new T.Vector3(0.21 * side, 1.19, 0.3),
      new T.Vector3(0, 1.45, 0.3),
    )
    add(new T.TubeGeometry(a, 14, 0.017, 5, false), marble, 0, 0, 0)
    for (let j = 0; j < 7; j++) {
      const p = a.getPointAt(j / 7)
      add(new T.OctahedronGeometry(0.026), sun, p.x + side * 0.037, p.y + 0.047, 0.29)
    }
    for (let j = 0; j < 3; j++) {
      const x = (0.49 + 0.052 * j) * side
      cyl(x, 1.388, 0.3, 0.015, 0.015, 0.128, marble, 6)
    }
  }
  box(0, 1.492, -0.12, 1.59, 0.041, 1.175, sepia)
  for (let i = -7; i <= 7; i++)
    box(i * 0.103, 1.538, 0.497, 0.044, 0.043, 0.021, i % 2 ? marble : sepia, Math.PI / 4)
  box(0, 1.54, -0.12, 1.65, 0.1, 1.22, clay)
  box(0, 1.62, -0.12, 1.78, 0.065, 1.33, sun)
  box(0, 1.69, -0.12, 1.43, 0.093, 1.18, stone)
  for (let i = -3; i <= 3; i++) cyl(i * 0.195, 1.79, 0.385, 0.022, 0.085, 0.18, marble, 4)
  cyl(0, 1.8, -0.12, 0.5, 0.55, 0.15, sepia)
  bead(0, 2, -0.12, 0.5, 0.405, 0x257575)
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12
    const pts = Array.from({ length: 9 }, (_, i) => {
      const b = i * 0.155 - 0.22
      return new T.Vector3(
        0.5 * Math.sin(a) * Math.cos(b),
        0.405 * Math.sin(b),
        0.5 * Math.cos(a) * Math.cos(b),
      )
    })
    add(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 8, 0.008, 4, false),
      0xe5ac4f,
      0,
      2,
      -0.12,
    )
  }
  ring(0, 1.91, -0.12, 0.499, 0.019, sun)
  ring(0, 1.865, -0.12, 0.493, 0.014, marble)
  cyl(0, 2.377, -0.12, 0.085, 0.354, 0.189, sun)
  bead(0, 2.49, -0.12, 0.08, 0.092, clay)
  cyl(0, 2.65, -0.12, 0, 0.046, 0.27, sun)
  return finish()
}
export function traveller() {
  const { box, cyl, bead, add, finish } = art()
  cyl(0, 0.48, 0, 0.17, 0.33, 0.65, 0xb82626, 12)
  cyl(0, 0.205, 0, 0.304, 0.329, 0.055, sun)
  cyl(0, 0.6, 0, 0.171, 0.211, 0.073, ink)
  bead(0, 0.805, 0, 0.207, 0.227, 0xda3020)
  bead(0, 0.8, 0.094, 0.15, 0.159, ink)
  for (let x of [-0.07, 0.07]) {
    bead(x, 0.828, 0.23, 0.019, 0.028, sun)
    box(x, 0.09, 0, 0.115, 0.16, 0.175, ink)
  }
  cyl(0, 0.97, 0, 0.123, 0.189, 0.091, 0xff6330)
  cyl(0.25, 0.563, 0.02, 0.02, 0.028, 1.082, sun, 8)
  add(new T.TorusGeometry(0.104, 0.026, 6, 18), sun, 0.25, 1.16, 0.02)
  bead(0.25, 1.16, 0.02, 0.045, 0.045, marble)
  return finish()
}
export function gem() {
  let m = new T.Group(),
    a = art()
  a.cyl(0, 0, 0, 0.15, 0.23, 0.105, ink, 8)
  a.cyl(0, 0.075, 0, 0.185, 0.114, 0.094, sun, 8)
  m.add(a.finish())
  let lamp = new T.Mesh(
    new T.OctahedronGeometry(0.145),
    new T.MeshBasicMaterial({ color: 0xfff6ab }),
  )
  lamp.scale.y = 1.7
  lamp.position.y = 0.398
  m.add(lamp)
  return m
}
export function aura() {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [t, col] of [
    [0, '#fffda1'],
    [0.21, '#ffbf47a3'],
    [0.54, '#ff732436'],
    [1, '#ff742000'],
  ])
    g.addColorStop(t, col)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const material = new T.SpriteMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  return new T.Sprite(material)
}
