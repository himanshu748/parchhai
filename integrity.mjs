// Re-read each GLB container to check the game asset against its Meshy export record.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const json = (path) => JSON.parse(fs.readFileSync(path))
const sources = json('models/sources.json'),
  records = json('models/inspection.json')
assert.equal(records.length, 3)
assert.equal(sources.length, 3)
for (const { key, id, license, goal, resolution, source } of sources) {
  const path = 'models/' + key + '.glb',
    bytes = fs.readFileSync(path)
  const rec = records.find((x) => x.file.path === path)
  assert.equal(rec.sourceTask, id)
  assert.equal(rec.file.bytes, bytes.length)
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    rec.file.sha256,
  )
  if (fs.existsSync('raw/' + source))
    assert.equal(
      createHash('sha256')
        .update(fs.readFileSync('raw/' + source))
        .digest('hex'),
      rec.originalSHA256,
    )
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const gltf = JSON.parse(
    bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)),
  )
  assert.equal(license, 'cc-by-4.0')
  assert.ok(gltf.asset.copyright.includes(id))
  assert.ok(
    gltf.asset.copyright.includes(
      'https://creativecommons.org/licenses/by/4.0/',
    ),
  )
  assert.ok([...gltf.images, ...gltf.buffers].every((x) => !x.uri))
  assert.equal(gltf.meshes.length, 1)
  const n = gltf.accessors[gltf.meshes[0].primitives[0].indices].count / 3
  assert.equal(rec.geometry.triangles, n)
  assert.equal(goal, n)
  assert.equal(rec.textures.max_dimension, resolution)
  console.log(
    key,
    n,
    'triangles, embedded texture and export checksum verified',
  )
}
