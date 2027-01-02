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

  // One transparent pass for the illuminated stitch, both selvedges
  // and the pool of lamp light travelling just ahead of each step.
  const flame = new T.Mesh(
    new T.PlaneGeometry(1.09, 1),
    new T.ShaderMaterial({
      uniforms: { foot: { value: 0 }, span: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 coord;
      void main(){coord=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 coord;
      uniform float foot,span;
      void main(){
        float x=abs(coord.x-.5), y=1.-coord.y;
        float d=abs(y-foot)*span;
        float bead=1./(1.+7.*d*d);
        float rim=abs(x-.23);
        float thread=1./(1.+520.*rim*rim);
        float dash=pow(.5+.5*cos(40.*(y-foot)),4.);
        float fall= smoothstep(0.,.09,y)*(1.-smoothstep(.9,1.,y));
        float power=(.09+.65*bead+.12*dash)*thread+.48*bead*(1.-smoothstep(.05,.29,x));
        gl_FragColor=vec4(vec3(1.,.39,.06)*power,fall);
        #include <colorspace_fragment>
      }`,
    }),
  )
  flame.rotation.x = -pi / 2
  flame.position.set(0, 0.103, 0.5)
  bridge.add(flame)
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
    travel,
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
    flame.visible = travel != null
    if (flame.visible) {
      const front = 0.91 * travel * travel
      const span = bridge.scale.z
      // Unweave from behind the heel as the old court submerges.
      bridge.position.x += Math.sin(angle) * span * front
      bridge.position.z -= Math.cos(angle) * span * front
      bridge.scale.z *= 1 - front
      fabric.repeat.y *= 1 - front
      flame.material.uniforms.span.value = bridge.scale.z
      flame.material.uniforms.foot.value = (travel - front) / (1 - front)
    }
    steps.visible = showSteps
    steps.position.z = (t * 0.22) % 0.28
  }
  return { root: bridge, pose }
}
