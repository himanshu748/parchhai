import * as T from 'three'

// A second, lower-resolution view reflects the actual moving geometry.
// Draw it for a replay or a water-level crossing. Overhead picking stays stable.
export function waterline(scene) {
  const shot = new T.PerspectiveCamera(36, 1, 0.12, 88)
  const mirror = new T.PerspectiveCamera()
  const center = new T.Vector3(),
    eye = new T.Vector3(),
    look = new T.Vector3()
  const tex = new T.WebGLRenderTarget(640, 360, { depthBuffer: true })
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
  surface.position.y = level
  surface.visible = false
  scene.add(surface)
  const clipPlane = [new T.Plane(new T.Vector3(0, 1, 0), -level)]
  return (renderer, batches, t, player, tiles, current, target, waiting, twin, orbit) => {
    const aspect = innerWidth / innerHeight
    shot.aspect = aspect
    const yaw = orbit?.yaw ?? 0.49 * Math.sin(0.52 * t - 0.68)
    const pitch = orbit?.pitch ?? 0.19 + 0.091 * Math.sin(0.83 * t - 0.32)
    eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    center.copy(player.position)
    center.y = 0.69
    const dist = Math.max(
      orbit ? 6.45 : 5.9 + 0.63 * Math.cos(t * 0.86),
      (orbit ? 3.6 : 4.93) / aspect,
    )
    shot.position.copy(center).addScaledVector(eye, dist)
    shot.lookAt(center)
    shot.updateProjectionMatrix()
    shot.updateMatrixWorld()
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
        c.tower.visible = c.shade.visible = false
        if (c === waiting) twin.visible = false
      }
    }
    uniforms.time.value = t
    uniforms.tint.value.set(waiting ? 0x102447 : 0x391633)
    mirror.copy(shot)
    mirror.position.y = 2 * level - shot.position.y
    look.copy(center)
    look.y = 2 * level - look.y
    mirror.lookAt(look)
    const oldTarget = renderer.getRenderTarget(),
      oldPlanes = renderer.clippingPlanes
    try {
      renderer.setRenderTarget(tex)
      renderer.clippingPlanes = clipPlane
      batches.draw(renderer, mirror)
    } finally {
      renderer.setRenderTarget(oldTarget)
      renderer.clippingPlanes = oldPlanes
    }
    surface.visible = true
    try {
      batches.draw(renderer, shot)
    } finally {
      surface.visible = false
    }
  }
}
