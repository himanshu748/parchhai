import { threshold } from './sunset.js'
import { contact } from './patina.js'
import { gateOpen } from './knots.mjs'
import { reflections } from './reflections.js'
import { waterline } from './waterline.js'
import { lotus, steps, lattice } from './terraces.js'
import { carving } from './courts.mjs'
import { lithograph } from './lithograph.js'
import { createGhat } from './ghat.js'
import { createBridge } from './bridge.js'
import { createBatches } from './batches.js'
import { prepareStride, stride } from './stride.js'
import { actor, complete, remaining, distance } from './levels.mjs'
import { pieces, warmBoard } from './assets.js'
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
let foot,
  waitingFoot,
  cast,
  renderer,
  scene,
  camera,
  light,
  player,
  scarf,
  bridge,
  glow,
  door,
  ring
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
  renderer.domElement.addEventListener(
    'webglcontextrestored',
    () => (invalidateMirror = true),
  )
  scene = new T.Scene()
  batches = createBatches(scene)
  lake = new T.Group()
  wake = makeWater()
  scene.add(lake, wake)
  camera = new T.OrthographicCamera(-6, 6, 6, -6, 0.1, 100)
  const skylight = new T.HemisphereLight(0xffe4d4, 0x84619a, 1.14)
  scene.add(skylight)
  light = new T.DirectionalLight(0xffdf9e, 2.13)
  scene.add(light)
  const rim = new T.DirectionalLight(0xffb879, 1.68)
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
  foot = contact()
  waitingFoot = contact()
  scene.add(foot, waitingFoot)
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
    steps: steps(),
    lotus: lotus(),
    jali: lattice(),
    gate: gate(),
    portal: threshold(),
    gem: gem(),
  }
  const putKeeper = () => {
    if (!pieces.sun || !pieces.tara || keeper) return
    red = pieces.sun.clone()
    moon = pieces.tara.clone()
    prepareStride(red, cast)
    prepareStride(moon, cast)
    for (const body of [red, moon]) {
      body.material = body.material.clone()
      body.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          float edge = 1. - clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          float backlight = smoothstep(-.15,.85,normal.x*.8+normal.y*.6);
          outgoingLight+=vec3(1.,.45,.095)*edge*edge*backlight*.92;
          #include <opaque_fragment>
        `,
        )
      }
    }
    player.children[0].visible = false
    player.add(red, moon)
    keeper = red
    twin.clear()
    twin.add(pieces.sun.clone(), pieces.tara.clone())
    for (const body of twin.children) body.rotation.x = -0.12
    glow.position.set(0, 0.98, 0.28)
    glow.scale.setScalar(0.36)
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
  if (!keeper || !pieces.prism || !pieces.lantern)
    warmBoard().then(() => {
      putKeeper()
      invalidateMirror = true
      veranda = undefined
      for (const c of tiles) install(c)
      batches.rebuild(tiles)
    })
  const fill = new T.DirectionalLight(0xfff1d7, 0.79)
  fill.position.set(-2, 2, 5)
  scene.add(fill)
  for (const source of [skylight, light, rim, fill]) source.layers.enable(2)
}
function install(c) {
  if (c.kind === 'G' && pieces.prism && !c.prism) {
    c.prism = pieces.prism.clone()
    c.prism.position.set(0, 0.06, 0.095)
    c.prism.scale.setScalar(0.84)
    c.portal.add(c.prism)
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
let paperStage, glimmers
export function supportsFilm() {
  return !paperStage
}
let firstLight = false,
  chapter = -1
export function setupBoard(list, d, stage = -1) {
  chapter = stage
  firstLight = chapter === 0
  if (!renderer && !paperStage) {
    glimmers = reflections(document.getElementById('tide'))
    const canvas = document.getElementById('world')
    if (canvas.getContext('webgl2', { alpha: true, antialias: true })) init()
    else {
      paperStage = lithograph(canvas)
      warmBoard()
      document.documentElement.dataset.stage = 'ink'
    }
  }
  cells = list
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
    c.stone = (models[carving(c)] || models.o).clone()
    c.stone.layers.enable(2)
    t.add(c.stone)
    if (c.kind === 'G') {
      door = glow.clone()
      door.material = models.doorGlow ??= glow.material.clone()
      door.scale.set(2.8, 3.5, 1)
      door.position.set(0, 0.73, 0.16)
      const arch = models.gate.clone()
      arch.layers.enable(2)
      c.portal = new T.Group()
      c.sun = models.portal.clone()
      c.portal.add(arch, door, c.sun)
      t.add(c.portal)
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
  const ratio = Math.min(1.8, devicePixelRatio, Math.sqrt(2600000 / (W * H)))
  // setPixelRatio also resizes the drawing buffer. Reuse it between chapters.
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
  const canvas = renderer.domElement
  if (canvas.width !== Math.floor(W * ratio) || canvas.height !== Math.floor(H * ratio))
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
    point.y = c.kind === 'G' ? 0.93 : 0.18
    point.project(camera)
    let dx = ((point.x + 1) * innerWidth) / 2 - x,
      dy = ((1 - point.y) * innerHeight) / 2 - y
    let r = (innerHeight / camera.top) * 0.5
    let q = Math.hypot(dx, dy * (c.kind === 'G' ? 0.65 : 1.15))
    if (q < dist && q < Math.max(23, 1.31 * r)) {
      best = c
      dist = q
    }
  }
  return best?.source
}
let trackingShot,
  invalidateMirror = true
export function render(t, dt, route, d, target, walk, reduced, tracking = false) {
  glimmers(cells, route, project, t, reduced, tracking)
  if (paperStage) return paperStage.draw(t, dt, route, d, target, walk)
  const p = tiles[actor(cells, route).id],
    f = walk?.phase || 0
  const pair = cells.players === 2,
    blue = pair && route.length % 2 === 1,
    waiting = pair ? tiles[route.at(-1).id] : null
  const end = complete(cells, route)
  const close = firstLight && !!tracking && typeof tracking === 'object'
  target = target && tiles[target.id]
  const long = target && distance(p, target) === 2
  twin.visible = !!waiting && waiting.kind !== 'G'
  if (pair) {
    twin.position.copy(waiting.p)
    twin.position.y = 0.08
    twin.rotation.y = blue ? 0.27 : -0.27
    if (keeper) {
      twin.children[0].visible = blue
      twin.children[1].visible = !blue
    }
  }
  if (keeper) {
    keeper = blue ? moon : red
    moon.visible = blue
    red.visible = !blue
    // Share the exact walking mesh with the shadow, including its hem pose.
    cast.geometry = keeper.geometry
    cast.morphTargetInfluences = keeper.morphTargetInfluences
    glow.material.color.set(blue ? 0x74daff : 0xffc04f)
    glow.position.set(0, blue ? 1.038 : 1.127, blue ? 0.205 : 0.256)
  }
  indicator.visible = activeLight.visible = pair && !walk && !end
  indicator.material.color.set(blue ? 0x86fbff : 0xffdc68)
  activeLight.material.color.copy(indicator.material.color)
  indicator.position.y = 1.91 + 0.055 * Math.sin(t * 3)
  player.visible = !end
  if (walk) angle = (d * pi) / 4
  const diff = (d * pi) / 4 - angle
  angle += Math.atan2(Math.sin(diff), Math.cos(diff)) * (reduced ? 1 : 1 - Math.exp(-dt * 17))
  let a = angle
  compass.position.copy(p.p)
  compass.position.y = 0.093
  compass.rotation.y = -a
  compass.visible = !walk && !end && !tracking
  waitingFoot.visible = twin.visible
  if (twin.visible) {
    waitingFoot.position.copy(twin.position)
    waitingFoot.position.y = 0.081
  }
  light.position.set(-6 * Math.sin(a), 7, 6 * Math.cos(a))
  player.position.copy(p.p)
  const tread = walk && !reduced ? Math.sin(pi * f * 6) : 0
  const onBridge = walk ? Math.min(1, Math.min(f, 1 - f) * 12) : 0
  if (walk) player.position.lerp(tiles[walk.end.id].p, f)
  const sole = tracking && keeper ? 0.026 : 0.058
  player.position.y = sole + (0.089 - sole) * onBridge + 0.014 * tread * tread
  foot.visible = !end
  foot.position.copy(player.position)
  foot.position.y = tracking && keeper ? 0.032 + 0.059 * onBridge : 0.085 + 0.006 * onBridge
  foot.rotation.z = -a
  foot.scale.set(1 - 0.44 * onBridge, 1 + 0.16 * onBridge, 1)
  foot.material.opacity = 0.93 - 0.23 * tread * tread
  const facing = Math.sin(a) * (close ? 0.31 : 0.68)
  player.rotation.y = facing
  if (keeper) {
    stride(keeper, walk && !reduced ? f : 0, close && !reduced ? t : 0)
    // A slight shift around the planted feet carries the lamp with it.
    const breath = tracking && !reduced ? Math.sin(t * 1.76) * (1 - onBridge) : 0
    keeper.rotation.x = close
      ? 0.022 * breath + 0.057 * onBridge
      : tracking
        ? 0.011 * breath + 0.035 * onBridge
        : -0.12
    keeper.rotation.z = close
      ? 0.039 * tread + 0.015 * breath
      : 0.024 * tread + 0.007 * breath
    keeper.rotation.y =
      walk && !reduced
        ? T.MathUtils.smoothstep(Math.min(f, 1 - f), 0, 0.19) *
          (close ? 0.7 : 1) *
          Math.atan2(Math.sin(Math.PI - a - facing), Math.cos(Math.PI - a - facing))
        : 0
    glow.visible = true
    glow.scale.setScalar((close ? 0.62 : 0.31) + 0.04 * Math.cos(6 * t))
    // Position the wick in the moving model's local coordinates.
    if (close) glow.position.y += keeper.morphTargetInfluences[3] * 0.069
    glow.position.applyQuaternion(keeper.quaternion)
  }
  if (scarf.visible) {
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
  }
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
    m.visible = !close && q >= 0 && q < 1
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
    travel: close && !reduced && walk ? f : null,
    target,
    dt,
    reveal: !!tracking && !walk && !reduced,
    angle: a,
    direction: d,
    spacing: space,
    long,
    showSteps: ready && !walk && !tracking,
    t,
  })
  ring.material.color.set(long ? 0x78ffff : 0xfff3b1)
  ring.visible = ready && !walk && !tracking
  if (target) {
    ring.position.copy(target.p)
    ring.position.y = 0.065
    ring.scale.setScalar(1 + 0.042 * Math.sin(t * 4))
  }
  door.visible = gateOpen(cells, route)
  // Two tugs. The window returns the signal when the last lamp opens
  // the gate. Use existing light geometry, also visible from overhead.
  const response =
    !reduced &&
    !end &&
    !walk &&
    age < 1 &&
    door.visible &&
    [0, 1, 3, 7, 10, 11].includes(chapter)
      ? Math.sin(age * 2 * pi) ** 2
      : 0
  door.material.opacity = close ? 0.43 + response * 0.53 : 1
  door.scale.set(2.8 + response * 1.9, 3.5 + response * 1.9, 1)
  if (pair) {
    const nod = !walk && !reduced ? Math.sin(age * pi) : 0
    twin.rotation.x = 0.09 * nod
    activeLight.scale.setScalar(1 + 0.26 * nod)
  }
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
    if (c.sun) {
      c.sun.visible = close && door.visible
      if (c.sun.visible) {
        c.sun.material.uniforms.time.value = t
        c.sun.material.uniforms.age.value =
          reduced || end ? 1 : T.MathUtils.smoothstep(age, 0, 0.73)
      }
    }
    if (c.portal) {
      c.portal.visible = true
      c.tower.rotation.y = close ? -pi / 4 : 0
    }
    const index = route.indexOf(c.source)
    const gone = index >= 0 && c !== p && c !== waiting && c.kind !== 'G'
    c.departed = gone
    c.cool = pair && index % 2 === 1
    if (c.sink == null || reduced) c.sink = Number(gone)
    else c.sink = T.MathUtils.clamp(c.sink + dt * (gone ? (close ? 1.05 : 2.6) : -5), 0, 1)
    if (c === p || c === waiting) c.sink = 0
    if (close && !reduced) {
      // Water swallows the plinth at full width. Start only after the
      // rear foot has cleared the court. No route changes before landing.
      if (c === p && walk) c.sink = 0.68 * T.MathUtils.smoothstep(walk.phase, 0.39, 1)
    }
    c.tower.visible = c.shade.visible = c.sink < 1
    const f = c.sink * c.sink
    if (close) c.tower.scale.setScalar(1)
    else c.tower.scale.set(1 - f * 0.58, 1 - f, 1 - f * 0.58)
    c.tower.position.y = close ? -1.1 * c.sink : -0.98 * f
    c.shade.position.y = tracking ? -0.787 : -0.91
    const radius = tracking ? (c.kind === 'G' ? 1.91 : 1.24) : 1.04
    c.shade.scale.setScalar((1 - f) * (radius + 0.032 * Math.cos(1.74 * t + c.id)))
    if (c.lamp) {
      c.lamp.visible = !route.includes(c.source)
      c.lamp.position.y = 0.056 + (tracking ? 0.004 : 0.036) * Math.sin(t * 2 + c.x + c.z * 3)
      c.lamp.rotation.y = c.kind === 'o' ? 0.5 * Math.sin(t + c.x) + 0.24 : 0
      if (c.relic) {
        c.flare.position.set(close ? -0.108 : 0, 0.42, close ? 0.235 : tracking ? 0.16 : 0.21)
        c.flare.scale.setScalar(close ? 1.38 : tracking ? 0.63 : c === target ? 1.1 : 0.68)
      } else c.flare.scale.setScalar(0.5)
    }
  }
  if (tracking) {
    trackingShot ??= waterline(scene)
    trackingShot(
      renderer,
      batches,
      t,
      player,
      tiles,
      p,
      target,
      waiting,
      twin,
      typeof tracking === 'object' ? tracking : null,
      waitingFoot,
      dt,
      route.length,
      reduced ? 1 : age,
      invalidateMirror ||
        !!walk ||
        Math.abs(Math.sin(diff / 2)) > 0.0005 ||
        t - sankAt < 1.35,
      close ? { phase: f, end, reduced, wake: wake.position, since: t - sankAt } : null,
    )
    invalidateMirror = false
  } else batches.draw(renderer, camera)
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
  if (glimmers) glimmers(null, null, null, 0, true, true)
  if (!veranda) veranda = createGhat(renderer, red, moon)
  veranda(end, t)
}
