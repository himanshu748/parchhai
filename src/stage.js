import { lithograph } from './lithograph.js'
import { createGhat } from './ghat.js'
import { createBridge } from './bridge.js'
import { createBatches } from './batches.js'
import { prepareStride, stride } from './stride.js'
import { actor, complete, remaining, distance } from './levels.mjs'
import { pieces, loaded } from './assets.js'
import * as T from 'three'
import { court, gate, traveller, gem, aura } from './sculpt.js'

let twin, moon, red, indicator, activeLight
// Reuse a shallow pair of wake rings on each landing.
let lake,
  wake,
  previousLength = 0,
  sankAt = -10
function makeWater() {
  const group = new T.Group()
  const g = new T.RingGeometry(0.959, 1, 52)
  for (let n = 0; n < 2; n++) {
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        color: n ? 0xffbe82 : 0xffedb4,
        transparent: true,
        depthWrite: false,
      }),
    )
    m.rotation.x = -pi / 2
    group.add(m)
  }
  return group
}
let cast, renderer, scene, camera, light, player, scarf, bridge, glow, door, ring
let cells = [],
  models = {},
  keeper,
  batches,
  tiles = [],
  currentGate,
  angle = 0,
  compass,
  marker,
  signs,
  projection,
  burst,
  arrival = -10,
  lastStone
const point = new T.Vector3(),
  space = 3,
  pi = Math.PI,
  down = 0.728
const basic = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
function init() {
  renderer = new T.WebGLRenderer({
    canvas: document.querySelector('#world'),
    alpha: true,
    antialias: true,
  })
  scene = new T.Scene()
  batches = createBatches(scene)
  lake = new T.Group()
  wake = makeWater()
  scene.add(lake, wake)
  camera = new T.OrthographicCamera(-6, 6, 6, -6, 0.1, 100)
  scene.add(new T.HemisphereLight(0xffedd9, 0xdf8fbb, 1.48))
  light = new T.DirectionalLight(0xffdf9e, 2.13)
  scene.add(light)
  const rim = new T.DirectionalLight(0xff9766, 1.3)
  rim.position.set(-4, 3, -4)
  scene.add(rim)
  player = new T.Group()
  player.add(traveller())
  glow = aura()
  glow.position.set(0.25, 1.16, 0.02)
  glow.scale.setScalar(0.64)
  player.add(glow)
  scarf = new T.Mesh(new T.PlaneGeometry(1, 1, 18, 1), basic(0xff4a1e))
  scarf.frustumCulled = false
  player.add(scarf)
  scene.add(player)
  const shadow = new T.Mesh(new T.CircleGeometry(0.37, 24), basic(0x1c1831))
  shadow.rotation.x = -pi / 2
  shadow.position.y = 0.044
  player.add(shadow)
  bridge = createBridge()
  scene.add(bridge.root)
  // Flatten the traveller's geometry along the light ray, retaining the staff and hood.
  projection = new T.Group()
  cast = new T.Mesh(player.children[0].geometry, basic(0x1b152a))
  cast.rotation.x = pi / 2
  cast.scale.set(1.22, 1, 0.01)
  projection.add(cast)
  scene.add(projection)
  const dust = new T.BufferGeometry(),
    points = []
  for (let i = 0; i < 32; i++) {
    const a = i * 2.39996,
      r = 0.48 + (i % 7) / 13
    points.push(r * Math.cos(a), 0.4 + (i % 11) * 0.139, r * Math.sin(a))
  }
  dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  burst = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffea95,
      transparent: true,
      depthWrite: false,
      size: 3,
      sizeAttenuation: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(burst)
  // A sun bead moves opposite the shadow on a brass orbit.
  compass = new T.Group()
  const orbit = new T.Mesh(new T.TorusGeometry(0.68, 0.014, 4, 48), basic(0xffde91))
  orbit.rotation.x = -pi / 2
  compass.add(orbit)
  marker = new T.Mesh(new T.SphereGeometry(0.091, 10, 8), basic(0xfffbca))
  marker.position.set(0, 0.13, 0.68)
  compass.add(marker)
  const spark = glow.clone()
  spark.scale.setScalar(0.65)
  marker.add(spark)
  for (let i = 0; i < 8; i++) {
    const a = (pi * i) / 4,
      m = new T.Mesh(new T.OctahedronGeometry(0.04), basic(0xffe8a1))
    m.position.set(0.68 * Math.sin(a), 0, 0.68 * Math.cos(a))
    compass.add(m)
  }
  scene.add(compass)
  signs = {}
  for (let symbol of ['+', 'x']) {
    const g = (signs[symbol] = new T.Group())
    for (let j of [0, 1]) {
      let bar = new T.Mesh(
        new T.BoxGeometry(0.112, 0.467, 0.097),
        basic(symbol === '+' ? 0xfff49a : 0x5cffff),
      )
      bar.rotation.z = (j * pi) / 2 + (symbol === '+' ? 0 : pi / 4)
      g.add(bar)
    }
    g.position.y = 0.45
    g.rotation.x = -down
  }
  ring = new T.Mesh(new T.TorusGeometry(0.655, 0.036, 5, 36), basic(0xfff3b1))
  ring.rotation.x = -pi / 2
  scene.add(ring)
  models = {
    o: court('o'),
    x: court('x'),
    '+': court('+'),
    gate: gate(),
    gem: gem(),
  }
  const putKeeper = () => {
    if (!pieces.keeper || keeper) return
    keeper = pieces.keeper.clone()
    prepareStride(keeper, cast)
    player.children[0].visible = false
    player.add(keeper)
    red = keeper.material
    moon = red.clone()
    moon.color.set(0xfffaff)
    moon.emissiveMap = null
    moon.emissive.set(0x0a73e3)
    // Swap the red and blue channels in the reflection's cloth, keeping the texture detail.
    moon.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb=diffuseColor.bgr * vec3(.70,1.25,1.60);',
      )
    }
    moon.emissiveIntensity = 0.095
    const other = pieces.keeper.clone()
    other.rotation.x = -0.19
    twin.clear()
    twin.add(other)
    glow.position.set(-0.42, 0.59, 0.145)
    glow.scale.setScalar(0.43)
    cast.scale.set(1, 0.9, 0.012)
    scarf.visible = false
  }
  twin = new T.Group()
  scene.add(twin)
  const placeholder = traveller()
  placeholder.material = new T.MeshLambertMaterial({ color: 0x5ad8ff })
  twin.add(placeholder)
  const token = new T.Mesh(new T.OctahedronGeometry(0.122), basic(0xffed96))
  token.scale.y = 1.5
  token.position.y = 1.72
  indicator = token
  player.add(token)
  activeLight = new T.Mesh(new T.TorusGeometry(0.65, 0.033, 6, 36), basic(0xffed96))
  activeLight.rotation.x = -pi / 2
  activeLight.position.y = 0.104
  player.add(activeLight)
  putKeeper()
  loaded.then(() => {
    putKeeper()
    for (const c of tiles) install(c)
    batches.rebuild(tiles)
    window.dispatchEvent(new Event('artready'))
  })
  const fill = new T.DirectionalLight(0xfff1d7, 1.24)
  fill.position.set(-2, 2, 5)
  scene.add(fill)
}
function install(c) {
  if (c.kind === 'G' && pieces.prism && !c.prism) {
    c.prism = pieces.prism.clone()
    c.prism.position.set(0, 0.06, 0.095)
    c.prism.scale.setScalar(0.84)
    c.tower.add(c.prism)
    currentGate = c
  }
  if (!c.lamp || c.kind !== 'o' || !pieces.lantern || c.relic) return
  c.lamp.children[1].visible = false
  c.relic = pieces.lantern.clone()
  c.relic.position.y = 0.097
  c.relic.scale.setScalar(1.16)
  c.lamp.add(c.relic)
  c.flare.position.set(0, 0.43, 0.21)
}
let paperStage
export function supportsFilm() {
  return !paperStage
}
export function setupBoard(list, d) {
  if (!renderer && !paperStage) {
    const canvas = document.getElementById('world')
    if (canvas.getContext('webgl2', { alpha: true, antialias: true })) init()
    else {
      paperStage = lithograph(canvas)
      document.documentElement.dataset.stage = 'ink'
    }
  }
  if (paperStage) return paperStage.setup(list)
  batches.clear()
  for (let c of tiles) scene.remove(c.tower)
  currentGate = null
  sankAt = -10
  previousLength = 0
  lake.clear()
  if (!models.shade) {
    const shade = new T.Mesh(
      new T.CircleGeometry(1, 32),
      new T.MeshBasicMaterial({
        color: 0x15132c,
        transparent: true,
        opacity: 0.19,
        depthWrite: false,
      }),
    )
    shade.rotation.x = -pi / 2
    models.shade = shade
  }
  const cool = list.players === 2
  light.color.set(cool ? 0xffedcd : 0xffdf9e)
  light.intensity = cool ? 1.2 : 1.82
  for (const [i, m] of wake.children.entries())
    m.material.color.set(cool ? (i ? 0x51b9fc : 0x9ccffe) : i ? 0xfd995e : 0xffedb4)
  cells = list
  // Only this view owns scene nodes. The logical board is reusable and
  // can be frozen, serialized, or passed to a second view without mutation.
  tiles = list.map((source) => ({
    source,
    id: source.id,
    kind: source.kind,
    x: source.x,
    z: source.z,
  }))
  const centerX = Math.max(...cells.map((c) => c.x)) * 0.5,
    centerZ = Math.max(...cells.map((c) => c.z)) * 0.5
  for (const c of tiles) {
    c.p = new T.Vector3((c.x - centerX) * space, 0, (c.z - centerZ) * space)
    const t = (c.tower = new T.Group())
    t.position.copy(c.p)
    c.shade = models.shade.clone()
    c.shade.position.copy(c.p)
    c.shade.position.y = -0.91
    lake.add(c.shade)
    scene.add(t)
    c.stone = (models[c.kind] || models.o).clone()
    t.add(c.stone)
    if (c.kind === 'G') {
      door = glow.clone()
      door.scale.set(2.8, 3.5, 1)
      door.position.set(0, 0.73, 0.16)
      t.add(models.gate.clone(), door)
    } else if (c.kind !== 'S' && c.kind !== 'T') {
      c.lamp = models.gem.clone()
      c.pedestal = c.lamp.children[0]
      t.add(c.lamp)
      c.flare = glow.clone()
      c.flare.position.set(0, 0.41, 0)
      c.flare.scale.setScalar(1.05)
      c.lamp.add(c.flare)

      if (signs[c.kind]) {
        c.lamp.children[1].visible = false
        c.lamp.add(signs[c.kind].clone())
        c.flare.position.y = 0.15
      }
    }
    install(c)
  }
  batches.rebuild(tiles)
  angle = (d * pi) / 4
  lastStone = null
  arrival = -10
  fit()
}
export function resetWater() {
  if (paperStage) return
  for (const tile of tiles) tile.sink = 0
  previousLength = 0
  lastStone = null
  arrival = sankAt = -10
}
export function fit() {
  if (paperStage) return paperStage.fit()
  if (!renderer) return
  const W = innerWidth,
    H = innerHeight,
    aspect = W / H
  renderer.setPixelRatio(Math.min(1.8, devicePixelRatio, Math.sqrt(3200000 / (W * H))))
  renderer.setSize(W, H, false)
  let depth = Math.max(...cells.map((c) => c.z)) * space,
    width = Math.max(...cells.map((c) => c.x)) * space
  let span = Math.max(
    (width + 2.92) / aspect,
    (depth * Math.sin(down) + 4.52) / (H < 550 ? 0.65 : 0.632),
  )
  camera.left = (-span * aspect) / 2
  camera.right = -camera.left
  camera.top = span / 2
  camera.bottom = -span / 2
  let offset = span * (H < 550 ? -0.017 : -0.042) + 0.31
  camera.position.set(0, offset + 26 * Math.sin(down), 26 * Math.cos(down))
  camera.lookAt(0, offset, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
export function pick(x, y) {
  if (paperStage) return paperStage.pick(x, y)
  let best,
    dist = Infinity
  for (const c of tiles) {
    if (!c.tower.visible) continue
    point.copy(c.p)
    point.y = c.kind === 'G' ? 0.67 : 0.18
    point.project(camera)
    let dx = ((point.x + 1) * innerWidth) / 2 - x,
      dy = ((1 - point.y) * innerHeight) / 2 - y
    let r = (innerHeight / camera.top) * 0.5
    let q = Math.hypot(dx, dy * (c.kind === 'G' ? 0.75 : 1.15))
    if (q < dist && q < Math.max(23, 1.31 * r)) {
      best = c
      dist = q
    }
  }
  return best?.source
}
// Track the actual moving mesh. Keep the gameplay camera intact for picking.
// The camera cuts between the alternating Keepers, following each at water level.
const shot = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 100)
const center = new T.Vector3()
const eye = new T.Vector3()
function trackingShot(t, p, target, waiting) {
  const aspect = innerWidth / innerHeight
  const half = Math.max(2.8, 1.88 / aspect)
  shot.top = half
  shot.right = half * aspect
  shot.bottom = -half
  shot.left = -shot.right
  const yaw = 0.52 * Math.sin(0.46 * t - 0.7)
  const pitch = 0.38 + 0.09 * Math.sin(0.7 * t)
  eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
  center.copy(player.position)
  center.y = 0.76
  shot.position.copy(center).addScaledVector(eye, 26)
  shot.lookAt(center)
  shot.updateProjectionMatrix()
  // Nearby rooftops between the lens and the moving actor can obscure a landing.
  for (const c of tiles) {
    if (c === p || c === target) continue
    const dx = c.p.x - center.x,
      dz = c.p.z - center.z
    if (dx * eye.x + dz * eye.z > 1.35 && Math.abs(dx * eye.z - dz * eye.x) < 1.52) {
      c.tower.visible = c.shade.visible = false
      if (c === waiting) twin.visible = false
    }
  }
  batches.draw(renderer, shot)
}
export function render(t, dt, route, d, target, walk, reduced, tracking = false) {
  if (paperStage) return paperStage.draw(t, dt, route, d, target, walk)
  const p = tiles[actor(cells, route).id],
    f = walk?.phase || 0
  const pair = cells.players === 2,
    blue = pair && route.length % 2 === 1,
    waiting = pair ? tiles[route.at(-1).id] : null
  const end = complete(cells, route)
  target = target && tiles[target.id]
  const long = target && distance(p, target) === 2
  twin.visible = !!waiting && waiting.kind !== 'G'
  if (pair) {
    twin.position.copy(waiting.p)
    twin.position.y = 0.08
    twin.rotation.y = blue ? 0.27 : -0.27
    if (keeper) twin.children[0].material = blue ? red : moon
  }
  if (keeper) keeper.material = blue ? moon : red
  indicator.visible = activeLight.visible = pair && !walk && !end
  indicator.material.color.set(blue ? 0x86fbff : 0xffdc68)
  activeLight.material.color.copy(indicator.material.color)
  indicator.position.y = 1.77 + 0.055 * Math.sin(t * 3)
  player.visible = !end
  if (walk) angle = (d * pi) / 4
  const diff = (d * pi) / 4 - angle
  angle += Math.atan2(Math.sin(diff), Math.cos(diff)) * (reduced ? 1 : 1 - Math.exp(-dt * 17))
  let a = angle
  compass.position.copy(p.p)
  compass.position.y = 0.093
  compass.rotation.y = -a
  compass.visible = !walk && !end
  light.position.set(-6 * Math.sin(a), 7, 6 * Math.cos(a))
  player.position.copy(p.p)
  player.position.y = 0.078
  if (walk) {
    player.position.lerp(tiles[walk.end.id].p, f)
    player.position.y += 0.085 + 0.036 * Math.abs(Math.sin(f * 6 * pi))
  }
  const facing = Math.sin(a) * 0.68
  player.rotation.y = facing
  if (keeper) {
    stride(keeper, walk && !reduced ? f : 0)
    keeper.rotation.x = -0.19
    keeper.rotation.z = walk && !reduced ? 0.032 * Math.sin(6 * pi * f) : 0
    keeper.rotation.y =
      walk && !reduced
        ? Math.sin(pi * f) *
          Math.atan2(Math.sin(Math.PI - a - facing), Math.cos(Math.PI - a - facing))
        : 0
    glow.visible = !walk
  }
  const attr = scarf.geometry.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const q = (i % 19) / 18
    attr.setXYZ(
      i,
      -0.06 - q * 0.778,
      0.763 +
        0.095 * Math.sin(6 * q + 5 * t) * q -
        0.13 * q -
        (i >= 19 ? 0.114 - 0.075 * q : 0),
      -0.12 - q * 0.32,
    )
  }
  attr.needsUpdate = true
  // A sinking courtyard sends two waves across its own position, even
  // when the turn has already passed to the other Keeper.
  if (previousLength && previousLength + 1 === route.length && !reduced) {
    sankAt = t
    wake.position.copy(tiles[route.at(-1 - cells.players).id].p)
    wake.position.y = -0.76
  }
  if (previousLength > route.length) {
    sankAt = arrival = -10
    lastStone = null
  }
  previousLength = route.length
  for (const [i, m] of wake.children.entries()) {
    const q = (t - sankAt - i * 0.19) / 1.12
    m.visible = q >= 0 && q < 1
    if (!m.visible) continue
    m.scale.setScalar(0.55 + 1.48 * (1 - (1 - q) ** 3))
    m.material.opacity = Math.sin(Math.PI * Math.sqrt(q)) * 0.69
  }
  if (lastStone !== p) {
    if (lastStone && route.includes(lastStone.source)) arrival = t
    else arrival = -10
    lastStone = p
  }
  const age = Math.min(1, (t - arrival) * 1.03)
  burst.visible = !reduced && age < 1
  if (burst.visible) {
    burst.position.copy(tiles[route.at(-1).id].p)
    burst.rotation.y = age * 1.2
    burst.scale.set(0.18 + 0.8 * age, 0.12 + 1.2 * age, 0.18 + 0.8 * age)
    burst.material.opacity = 1 - age
  }
  bridge.root.visible = !!target
  projection.visible = !target && !end
  projection.position.copy(p.p)
  projection.position.y = 0.105
  projection.rotation.y = pi - a
  if (keeper && projection.visible) {
    // Project along the local light ray, preserving the pose and its depth.
    const yaw = facing - projection.rotation.y,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    cast.matrixAutoUpdate = false
    cast.matrix.set(c, 0, s, 0, 0, 0.003, 0, 0, -0.49 * s, 0.94, 0.49 * c, 0, 0, 0, 0, 1)
    cast.matrixWorldNeedsUpdate = true
  }
  projection.scale.z =
    cells.limit && remaining(cells, route) > 0 && !cells.rays[p.id][d][0] ? 2.6 : 1.81
  const ready = !!target && Math.cos(diff) > 0.99
  bridge.pose({
    origin: p.p,
    angle: a,
    direction: d,
    spacing: space,
    long,
    showSteps: ready && !walk,
    t,
  })
  ring.material.color.set(long ? 0x78ffff : 0xfff3b1)
  ring.visible = ready && !walk
  if (target) {
    ring.position.copy(target.p)
    ring.position.y = 0.065
    ring.scale.setScalar(1 + 0.042 * Math.sin(t * 4))
  }
  door.visible = route.length >= cells.length - 1
  if (currentGate) {
    const open = door.visible
    const lock = currentGate.prism
    // The gimbal follows the sun until all the lamps have been visited.
    lock.rotation.y = open ? 0.45 * Math.sin(t * 1.7) : a
    const size = open ? 0.3 : 0.84
    lock.scale.setScalar(
      T.MathUtils.lerp(lock.scale.x, size, reduced ? 1 : 1 - Math.exp(-dt * 7)),
    )
    lock.position.y = T.MathUtils.lerp(
      lock.position.y,
      open ? 1.13 : 0.06,
      reduced ? 1 : 1 - Math.exp(-dt * 7),
    )
  }
  for (const c of tiles) {
    const gone = route.includes(c.source) && c !== p && c !== waiting && c.kind !== 'G'
    if (c.sink == null || reduced) c.sink = Number(gone)
    else c.sink = T.MathUtils.clamp(c.sink + dt * (gone ? 2.6 : -5), 0, 1)
    if (c === p || c === waiting) c.sink = 0
    c.tower.visible = c.shade.visible = c.sink < 1
    const f = c.sink * c.sink
    c.tower.scale.set(1 - f * 0.58, 1 - f, 1 - f * 0.58)
    c.tower.position.y = -0.98 * f
    c.shade.scale.setScalar((1 - f) * (1.04 + 0.032 * Math.cos(1.74 * t + c.id)))
    if (c.lamp) {
      c.lamp.visible = !route.includes(c.source)
      c.lamp.position.y = 0.072 + 0.061 * Math.sin(t * 2 + c.x + c.z * 3)
      c.lamp.rotation.y = c.kind === 'o' ? 0.5 * Math.sin(t + c.x) + 0.24 : 0
      c.flare.scale.setScalar(c.kind === 'o' ? (c === target ? 1.25 : 0.68) : 0.5)
    }
  }
  if (tracking) trackingShot(t, p, target, waiting)
  else batches.draw(renderer, camera)
}

// Use the same orthographic matrix as the board and pointer picking.
export function project(cell) {
  if (paperStage) return paperStage.project(cell)
  point.copy(tiles[cell.id].p)
  point.y = 0.1
  point.project(camera)
  return [
    ((point.x + 1) * innerWidth) / 2,
    ((1 - point.y) * innerHeight) / 2,
    innerHeight / (camera.top * 2),
  ]
}

let veranda
export function storyShot(end, t) {
  if (!veranda) veranda = createGhat(renderer, keeper, red, moon)
  veranda(end, t)
}
