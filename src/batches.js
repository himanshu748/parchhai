import * as T from 'three'

// Keep each prop's transform node for animation and picking. Repeated pieces
// share a draw only when both geometry and material are identical. Transparent
// glows stay separate so the renderer can sort them. Flat water shadows share
// one color and never overlap, so they can safely use the same batch.
export function createBatches(scene) {
  const batches = []
  function clear() {
    for (const { mesh, sources } of batches) {
      for (const source of sources) {
        source.layers.enable(0)
        if (mesh.layers.isEnabled(2)) source.layers.enable(2)
      }
      scene.remove(mesh)
      mesh.dispose()
    }
    batches.length = 0
  }
  function rebuild(tiles) {
    clear()
    const shared = new Map()
    function include(obj) {
      if (!obj) return
      const key = obj.geometry.id + ':' + obj.material.id
      if (!shared.has(key)) shared.set(key, [])
      shared.get(key).push(obj)
    }
    for (const tile of tiles) {
      include(tile.stone)
      include(tile.shade)
      include(tile.pedestal)
      include(tile.relic)
    }
    for (const sources of shared.values()) {
      if (sources.length < 2) continue
      const { geometry, material } = sources[0]
      const mesh = new T.InstancedMesh(geometry, material, sources.length)
      if (sources[0].layers.isEnabled(2)) mesh.layers.enable(2)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      for (const source of sources) {
        source.layers.disable(0)
        if (mesh.layers.isEnabled(2)) source.layers.disable(2)
      }
      scene.add(mesh)
      batches.push({ mesh, sources })
    }
  }
  function visible(obj) {
    for (let node = obj; node; node = node.parent) if (!node.visible) return false
    return true
  }
  function draw(renderer, camera) {
    scene.updateMatrixWorld()
    for (const { mesh, sources } of batches) {
      let n = 0
      for (const source of sources)
        if (visible(source)) mesh.setMatrixAt(n++, source.matrixWorld)
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }
    renderer.render(scene, camera)
  }
  // draw() is the single owner of the update, before copying world matrices.
  scene.matrixWorldAutoUpdate = false
  return { clear, rebuild, draw }
}
