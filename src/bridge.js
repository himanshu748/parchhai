import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const pi = Math.PI
const basic = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
export function createBridge() {
  const bridge = new T.Group()
  function block(x, y, z, w, b, material) {
    const m = new T.Mesh(new RoundedBoxGeometry(w, b, 1, 1, b * 0.28), material)
    m.position.set(x, y, z)
    bridge.add(m)
    return m
  }
  const backing = new T.MeshStandardMaterial({ color: 0x35203e, roughness: 0.72 })
  block(0, 0.026, 0.5, 0.49, 0.114, backing)
  const braid = new T.MeshStandardMaterial({ metalness: 0.44, roughness: 0.34 })
  for (const x of [-0.251, 0.251]) block(x, 0.084, 0.5, 0.032, 0.026, braid)
  // The red thread from the sisters’ shawl runs through a woven indigo band.
  // All repeats share one texture and one draw, including on long crossings.
  const weave = document.createElement('canvas')
  weave.width = weave.height = 128
  const ctx = weave.getContext('2d')
  ctx.fillStyle = '#251633'
  ctx.fillRect(0, 0, 128, 128)
  for (const x of [7, 117]) {
    ctx.fillStyle = '#a0655c'
    ctx.fillRect(x, 0, 4, 128)
  }
  ctx.strokeStyle = '#985555'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(64, 0)
  ctx.lineTo(111, 64)
  ctx.lineTo(64, 128)
  ctx.lineTo(17, 64)
  ctx.closePath()
  ctx.stroke()
  ctx.fillStyle = '#dd7050'
  ctx.fillRect(62, 0, 4, 128)
  ctx.translate(64, 64)
  ctx.rotate(pi / 4)
  ctx.fillStyle = '#edb374'
  ctx.fillRect(-12, -12, 24, 24)
  const fabric = new T.CanvasTexture(weave)
  fabric.colorSpace = T.SRGBColorSpace
  fabric.anisotropy = 4
  fabric.wrapT = T.RepeatWrapping
  fabric.repeat.y = 7
  const ribbon = new T.Mesh(
    new T.PlaneGeometry(0.485, 1),
    new T.MeshStandardMaterial({
      map: fabric,
      roughness: 0.87,
      emissiveMap: fabric,
      emissive: 0xffd2ae,
      emissiveIntensity: 0.22,
    }),
  )
  ribbon.position.set(0, 0.085, 0.5)
  ribbon.rotation.x = -pi / 2
  bridge.add(ribbon)

  const steps = new T.Group()
  bridge.add(steps)
  for (let j = 0; j < 3; j++) {
    const m = new T.Mesh(new T.OctahedronGeometry(0.064), basic(0xffe3a6))
    m.position.set(0, 0.13, 0.37 + j * 0.071)
    steps.add(m)
  }

  let source, destination, elapsed
  function pose({
    origin,
    target,
    angle,
    direction,
    spacing,
    long,
    showSteps,
    t,
    dt,
    reveal,
  }) {
    if (source !== origin || destination !== target) elapsed = 0
    source = origin
    destination = target
    bridge.visible = !!target
    if (!target) return
    elapsed += dt
    // Anchor the pattern at the near end while the seam runs out. A move
    // can start immediately, even in the first frame of the reveal.
    const length = reveal ? T.MathUtils.smoothstep(elapsed, 0, 0.43) : 1
    braid.color.set(long ? 0x65ecff : 0xffcf75)
    braid.emissive.copy(braid.color)
    braid.emissiveIntensity = 0.46 + (1 - length) * 0.54
    fabric.repeat.y = length * (long ? 2 : 1) * (direction % 2 ? 9 : 6)
    fabric.offset.y = -fabric.repeat.y
    bridge.position.copy(origin)
    bridge.rotation.y = pi - angle
    // Leave room on the landing for the Keeper’s feet and contact shadow.
    bridge.position.x += Math.sin(angle) * 0.33
    bridge.position.z -= Math.cos(angle) * 0.33
    bridge.scale.z =
      (spacing * (long ? 2 : 1)) /
        Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))) -
      0.68
    bridge.scale.z *= Math.max(0.001, length)
    steps.visible = showSteps
    steps.position.z = (t * 0.22) % 0.28
  }
  return { root: bridge, pose }
}
