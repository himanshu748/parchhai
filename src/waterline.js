import * as T from 'three'
import { reflectionBudget, reflectionSize } from './mirror.mjs'
import { floatingLamps } from './diyas.js'
import { lensFraming } from './framing.mjs'

// A second, lower-resolution view reflects the actual moving geometry.
// Draw it for a replay or a water-level crossing. Overhead picking stays stable.
export function waterline(scene) {
  const budget = reflectionBudget()
  const previousEye = new T.Vector3(Infinity, Infinity, Infinity)
  let prevYaw, prevPitch, prevAspect, prevBoard, prevTarget, prevCount
  const shot = new T.PerspectiveCamera(36, 1, 0.12, 88)
  const mirror = new T.PerspectiveCamera()
  const center = new T.Vector3(),
    eye = new T.Vector3(),
    look = new T.Vector3()
  const tex = new T.WebGLRenderTarget(480, 270, { depthBuffer: true })
  const uniforms = {
    view: { value: tex.texture },
    time: { value: 0 },
    tint: { value: new T.Color() },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: true,
    vertexShader: `
    varying vec3 world;
    varying vec4 clip;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      world=p.xyz;
      clip=projectionMatrix*viewMatrix*p;
      gl_Position=clip;
    }`,
    fragmentShader: `
    varying vec3 world;
    varying vec4 clip;
    uniform sampler2D view;
    uniform float time;
    uniform vec3 tint;
    void main(){
      vec2 uv=.5+.5*clip.xy/clip.w;
      vec2 q=world.xz;
      float line=sin(q.y*31.+2.*time+1.2*sin(q.x*2.+q.y*6.));
      float swell=sin(q.x*2.4+q.y*8.-time*1.8)+.6*line;
      vec2 delta=vec2(.003*swell,.004*line+.004*swell);
      vec4 light=texture2D(view,vec2(uv.x,1.-uv.y)+delta);
      float rim=pow(max(0.,line),14.)*smoothstep(.54,1.4,swell);
      float fade=(1.-smoothstep(7.,22.,clip.w))*smoothstep(.0,.3,uv.y);
      vec3 shade=mix(tint,light.rgb,.63);
      gl_FragColor=vec4(shade+vec3(.20,.124,.072)*rim,fade*(light.a*.62+rim*.36));
      #include <colorspace_fragment>
    }`,
  })
  const surface = new T.Mesh(new T.PlaneGeometry(80, 80), mat)
  surface.rotation.x = -Math.PI / 2
  const level = -0.8
  const lamps = floatingLamps(scene, shot, level)
  const haze = new T.Fog()
  const sky = document.getElementById('sky')
  const air = document.getElementById('air')
  surface.renderOrder = -1
  surface.position.y = level
  surface.visible = false
  scene.add(surface)
  const clipPlane = [new T.Plane(new T.Vector3(0, 1, 0), -level)]
  return (
    renderer,
    batches,
    t,
    player,
    tiles,
    current,
    target,
    waiting,
    twin,
    orbit,
    waitingFoot,
    dt,
    count,
    age,
    moving,
  ) => {
    const aspect = innerWidth / innerHeight
    budget.update(dt, !!orbit)
    const [width, height] = reflectionSize(aspect, budget.limited)
    const resized = tex.width !== width || tex.height !== height
    if (resized) tex.setSize(width, height)
    shot.aspect = aspect
    const yaw = orbit?.yaw ?? 0.49 * Math.sin(0.52 * t - 0.68)
    // Descend into the shot without delaying input. Ease the camera's lead
    // back in after a landing, so the next target can't pull it away at once.
    const approach = orbit ? T.MathUtils.smoothstep(orbit.approach, 0, 1) : 0
    if (orbit) orbit.approach = Math.max(0, orbit.approach - dt)
    const pitch = orbit
      ? orbit.pitch + approach * 0.11
      : 0.19 + 0.091 * Math.sin(0.83 * t - 0.32)
    eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    center.copy(player.position)
    center.y = orbit ? 0.45 : 0.685
    const dx = target ? target.p.x - center.x : 0
    const dz = target ? target.p.z - center.z : 0
    const framing = lensFraming(
      aspect,
      !!orbit,
      t,
      dx * Math.cos(yaw) - dz * Math.sin(yaw),
      -dx * eye.x - dz * eye.z,
    )
    const lead = orbit ? framing.lead * T.MathUtils.smoothstep(age, 0.1, 0.68) : framing.lead
    const distance = framing.distance * (1 + approach * 0.16)
    center.x += dx * lead
    center.z += dz * lead
    shot.position.copy(center).addScaledVector(eye, distance)
    shot.lookAt(center)
    shot.updateProjectionMatrix()
    shot.updateMatrixWorld()
    lamps(tiles, t)
    if (orbit) {
      // A finite painted backdrop: project the camera's orbit and tracking
      // motion onto the far bank. Move window lights with their reflections.
      orbit.origin ??= { x: center.x, z: center.z, yaw }
      const anchor = orbit.origin
      const travel =
        (center.x - anchor.x) * Math.cos(yaw) - (center.z - anchor.z) * Math.sin(yaw)
      const lateral = distance * Math.sin(yaw - anchor.yaw) - travel
      const x = 8.5 * Math.tanh(lateral / 6)
      const y = -4.3 * Math.tanh((pitch - 0.19) * 6)
      const transform = `translate(${x.toFixed(3)}%,${y.toFixed(3)}%) scale(1.19)`
      if (sky.style.getPropertyValue('--bank') !== transform) {
        sky.style.setProperty('--bank', transform)
        air.style.setProperty('--bank', transform)
      }
    }
    for (const c of tiles) {
      if (c === current || (!orbit && c === target)) continue
      const dx = c.p.x - center.x,
        dz = c.p.z - center.z
      const front = dx * eye.x + dz * eye.z
      if (
        front > 1.2 &&
        Math.abs(dx * eye.z - dz * eye.x) < (orbit ? 1.07 : 1.4) &&
        !(c === target && c.kind !== 'G')
      ) {
        // The arch may block the Keeper from behind. Its landing must
        // still carry the bridge when the camera looks back at the trail.
        if (c.portal) c.portal.visible = false
        else c.tower.visible = c.shade.visible = false
        if (c === waiting) waitingFoot.visible = twin.visible = false
      }
    }
    uniforms.time.value = t
    uniforms.tint.value.set(waiting ? 0x102447 : 0x391633)
    const changed =
      !orbit ||
      moving ||
      age < 1 ||
      resized ||
      prevYaw !== yaw ||
      prevPitch !== pitch ||
      prevAspect !== aspect ||
      prevBoard !== tiles ||
      prevTarget !== target ||
      prevCount !== count ||
      previousEye.distanceToSquared(shot.position) > 1e-10
    if (budget.refresh(t, changed)) {
      previousEye.copy(shot.position)
      prevYaw = yaw
      prevPitch = pitch
      prevAspect = aspect
      prevBoard = tiles
      prevTarget = target
      prevCount = count
      mirror.copy(shot)
      mirror.position.y = 2 * level - shot.position.y
      look.copy(center)
      look.y = 2 * level - look.y
      mirror.lookAt(look)
      const oldTarget = renderer.getRenderTarget(),
        oldPlanes = renderer.clippingPlanes
      try {
        // The bottom of the mirror is outside the water plane. Bound the
        // reflected region by the projected horizon for this camera pitch.
        const horizon = Math.min(
          1,
          0.55 + Math.tan(pitch) / (2 * Math.tan((shot.fov * Math.PI) / 360)),
        )
        tex.scissor.set(
          0,
          Math.floor(tex.height * (1 - horizon)),
          tex.width,
          Math.ceil(tex.height * horizon),
        )
        tex.scissorTest = true
        renderer.setRenderTarget(tex)
        renderer.clippingPlanes = clipPlane
        // In a slow lens the mirrored plane keeps the solid architecture.
        // Skip the tiny bright overlays and moving meshes in that pass only.
        if (budget.limited) mirror.layers.set(2)
        batches.draw(renderer, mirror)
      } finally {
        renderer.setRenderTarget(oldTarget)
        renderer.clippingPlanes = oldPlanes
      }
    }
    // Cut the submerged masonry at the same plane as its mirror. Haze
    // starts beyond the Keeper so portrait and landscape retain contrast.
    const planes = renderer.clippingPlanes,
      fog = scene.fog
    haze.color.set(waiting ? 0x475178 : 0xa05d56)
    haze.near = distance + 0.4
    haze.far = distance + 18
    scene.fog = haze
    renderer.clippingPlanes = clipPlane
    surface.visible = true
    try {
      batches.draw(renderer, shot)
    } finally {
      scene.fog = fog
      renderer.clippingPlanes = planes
      surface.visible = false
    }
  }
}
