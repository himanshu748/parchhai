import { bytes, external } from './resources.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Keep a single copy of each texture, even across multiple chapters and the gallery.
const loader = new GLTFLoader()
export const pieces = {}
const pending = new Map()
const modelsOnLake = ['sun', 'tara', 'lantern', 'prism']
const waiting = new Map()
// Let the browser receive the model files while sailing, leaving texture
// decoding and mesh construction until the boat lands or the player skips.
export function prepareShore() {
  if (!external(MODEL_DATA.sun)) return
  for (const name of modelsOnLake)
    if (!pending.has(name) && !waiting.has(name))
      waiting.set(
        name,
        bytes(MODEL_DATA[name]).catch(() => null),
      )
}
function request(name) {
  if (!pending.has(name))
    pending.set(
      name,
      load(name).catch((reason) => {
        pending.delete(name)
        console.warn('Using built-in model', reason)
      }),
    )
  return pending.get(name)
}
async function load(name) {
  const data = waiting.get(name)
  waiting.delete(name)
  const content = (data && (await data)) || (await bytes(MODEL_DATA[name]))
  const obj = (await loader.parseAsync(content, '')).scene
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

  document.documentElement.dataset.artwork = Object.keys(pieces).sort().join(' ')
}
let batch
export function warmBoard() {
  return (batch ??= Promise.all(modelsOnLake.map(request)).then(() => {
    batch = null
    window.dispatchEvent(new Event('artready'))
  }))
}
export function collection() {
  return Promise.all(Object.keys(MODEL_DATA).map(request))
}
// The offline build and the studio have no network costs and expose the full collection.
export const loaded = external(MODEL_DATA.sun) ? null : collection()
