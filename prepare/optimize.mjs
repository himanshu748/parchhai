// Run from the game root. The original exports belong in raw/.
import fs from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { prune, weld, textureCompress } from '@gltf-transform/functions'
import { MeshoptSimplifier as opt } from 'meshoptimizer'
import sharp from 'sharp'
const io = new NodeIO()
await opt.ready
for (const { key, source, id, goal, resolution, height, license } of JSON.parse(
  fs.readFileSync('models/sources.json'),
)) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(key)) continue
  const doc = await io.read('raw/' + source)
  const root = doc.getRoot()
  root.getAsset().copyright = !license
    ? 'Parchhai | Himanshu Kumar | Meshy Pro task ' + id
    : 'Adapted from Meshy ' +
      id +
      ' | CC BY 4.0 | https://creativecommons.org/licenses/by/4.0/'
  for (const mat of root.listMaterials()) {
    mat
      .setMetallicRoughnessTexture(null)
      .setNormalTexture(null)
      .setMetallicFactor(0.04)
      .setRoughnessFactor(0.67)
      .setDoubleSided(false)
  }
  await doc.transform(prune(), weld())
  const geom = root.listMeshes()[0].listPrimitives()[0]
  const pos = geom.getAttribute('POSITION').getArray(),
    norm = geom.getAttribute('NORMAL').getArray(),
    uv = geom.getAttribute('TEXCOORD_0').getArray()
  const attributes = new Float32Array((pos.length / 3) * 5)
  for (let i = 0; i < pos.length / 3; i++) {
    for (let j = 0; j < 3; j++) attributes[i * 5 + j] = norm[i * 3 + j]
    attributes[i * 5 + 3] = uv[i * 2]
    attributes[i * 5 + 4] = uv[i * 2 + 1]
  }
  const indices = new Uint32Array(geom.getIndices().getArray())
  const [ix, error] = opt.simplifyWithAttributes(
    indices,
    pos,
    3,
    attributes,
    5,
    [0.012, 0.012, 0.012, 0.12, 0.12],
    null,
    goal * 3,
    0.18,
    ['Prune'],
  )
  const [remap, num] = opt.compactMesh(ix)
  console.log(
    key,
    indices.length / 3,
    '=>',
    ix.length / 3,
    'triangles',
    num,
    'vertices. Error',
    error,
  )
  geom.getIndices().setArray(num < 65535 ? new Uint16Array(ix) : ix)
  for (const attr of geom.listAttributes()) {
    const a = attr.getArray(),
      stride = attr.getElementSize(),
      b = new a.constructor(stride * num)
    for (let i = 0; i < remap.length; i++)
      if (remap[i] < num)
        for (let j = 0; j < stride; j++) b[remap[i] * stride + j] = a[i * stride + j]
    attr.setArray(b)
  }
  const p = geom.getAttribute('POSITION'),
    pts = p.getArray(),
    lo = p.getMin([]),
    hi = p.getMax([]),
    scale = height / (hi[1] - lo[1])
  for (let i = 0; i < pts.length; i += 3) {
    pts[i] = (pts[i] - (lo[0] + hi[0]) * 0.5) * scale
    pts[i + 1] = (pts[i + 1] - lo[1]) * scale
    pts[i + 2] = (pts[i + 2] - (lo[2] + hi[2]) * 0.5) * scale
  }
  await doc.transform(
    textureCompress({
      encoder: sharp,
      resize: [resolution, resolution],
      targetFormat: 'jpeg',
      quality: 88,
    }),
    prune(),
  )
  await io.write('models/' + key + '.glb', doc)
}
