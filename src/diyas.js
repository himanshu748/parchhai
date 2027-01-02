import * as T from 'three'
import { art, aura } from './sculpt.js'

// The same sunk courts as the overhead drawing. Two instanced draws cover
// every lamp, including both sisters' trails. Nothing enters the saved run.
export function floatingLamps(scene, shot, level) {
  const clay = art()
  clay.cyl(0, 0.036, 0, 0.175, 0.076, 0.092, 0xbd502d, 10)
  clay.cyl(0, 0.082, 0, 0.18, 0.176, 0.018, 0xffbc63, 10)
  clay.cyl(0, 0.096, 0, 0.14, 0.14, 0.012, 0x742438, 10)
  clay.cyl(0, 0.128, 0, 0.045, 0.017, 0.055, 0xffb33d, 7)
  clay.cyl(0, 0.22, 0, 0.002, 0.045, 0.136, 0xfffad2, 7)
  // Two broken rings sit right on the water and travel with the bowl.
  for (const radius of [0.24, 0.33]) {
    const ripple = new T.RingGeometry(radius - 0.009, radius, 22, 1, radius * 20, 4.45)
    clay.add(ripple.rotateX(-Math.PI / 2), 0xbd875d, 0, 0.014, 0)
  }
  const glow = aura().material
  const bowls = new T.InstancedMesh(
    clay.finish().geometry,
    new T.MeshBasicMaterial({ vertexColors: true }),
    16,
  )
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: glow.map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    16,
  )
  glow.dispose()
  shot.layers.enable(1)
  for (const mesh of [bowls, halos]) {
    mesh.layers.set(1)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
  }
  const pose = new T.Object3D()
  const light = new T.Color()
  return (tiles, t) => {
    let n = 0
    for (const tile of tiles) {
      if (tile.sink <= 0.8 || !tile.departed) continue
      const phase = t * 1.8 + tile.id * 2.17
      const size =
        T.MathUtils.smoothstep(tile.sink, 0.8, 1) *
        Math.min(1.56, Math.max(1, shot.position.distanceTo(tile.p) / 6))
      pose.position.copy(tile.p)
      pose.position.x += 0.13 * Math.sin(phase * 0.7)
      pose.position.y = level + 0.015 + 0.014 * Math.sin(phase)
      pose.rotation.set(0, phase * 0.09, 0.058 * Math.sin(phase + 1))
      pose.scale.setScalar(size)
      pose.updateMatrix()
      bowls.setMatrixAt(n, pose.matrix)
      pose.position.y += 0.17 * size
      pose.quaternion.copy(shot.quaternion)
      pose.scale.setScalar(size * (0.73 + 0.061 * Math.cos(phase * 4)))
      pose.updateMatrix()
      halos.setMatrixAt(n, pose.matrix)
      halos.setColorAt(n, light.set(tile.cool ? 0x6ce8ff : 0xffaa53))
      n++
    }
    for (const mesh of [bowls, halos]) {
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }
    if (n) halos.instanceColor.needsUpdate = true
  }
}
