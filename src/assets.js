import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Keep a single copy of each texture, even across multiple chapters and the gallery.
const loader = new GLTFLoader()
export const pieces = {}
export const loaded = Promise.allSettled(
  Object.entries(MODEL_DATA).map(async ([name, encoded]) => {
    const raw = atob(encoded)
    const bytes = Uint8Array.from(raw, (ch) => ch.charCodeAt(0))
    const obj = (await loader.parseAsync(bytes.buffer, '')).scene
    const mesh = obj.getObjectByProperty('isMesh', true)
    const tex = mesh.material.map
    tex.anisotropy = 4
    // Preserve the painted albedo at small sizes, even with the sun behind the subject.
    mesh.material = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.59,
      metalness: 0.05,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity:
        name === 'prism' ? 0.29 : name === 'sun' || name === 'tara' ? 0.115 : 0.21,
    })
    pieces[name] = mesh
  }),
).then((results) => {
  document.documentElement.dataset.artwork = Object.keys(pieces).sort().join(' ')
  for (const r of results)
    if (r.status === 'rejected') console.warn('Using built-in model', r.reason)
})
