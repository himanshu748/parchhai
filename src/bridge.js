import * as T from 'three'
const pi = Math.PI
const basic = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
export function createBridge() {
  const bridge = new T.Group()
  function block(x, y, z, w, b, d, color) {
    const m = new T.Mesh(new T.BoxGeometry(w, b, d), basic(color))
    m.position.set(x, y, z)
    bridge.add(m)
    return m
  }
  block(0, -0.004, 0.5, 0.49, 0.174, 1, 0x161326)
  const rails = [-0.255, 0.255].map((x) => block(x, 0.085, 0.5, 0.025, 0.018, 1, 0xffdb92))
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
    new T.MeshBasicMaterial({ map: fabric }),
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

  function pose({ origin, angle, direction, spacing, long, showSteps, t }) {
    if (!bridge.visible) return
    for (const rail of rails) rail.material.color.set(long ? 0x65ecff : 0xffdb92)
    fabric.repeat.y = (long ? 2 : 1) * (direction % 2 ? 9 : 6)
    bridge.position.copy(origin)
    bridge.rotation.y = pi - angle
    // Leave room on the landing for the Keeper’s feet and contact shadow.
    bridge.position.x += Math.sin(angle) * 0.33
    bridge.position.z -= Math.cos(angle) * 0.33
    bridge.scale.z =
      (spacing * (long ? 2 : 1)) /
        Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))) -
      0.68
    steps.visible = showSteps
    steps.position.z = (t * 0.22) % 0.28
  }
  return { root: bridge, pose }
}
