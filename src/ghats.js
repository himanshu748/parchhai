import * as T from 'three'
import { art, aura } from './sculpt.js'

// Chhatris on either side of the first causeway. One merged arcade per
// bank, in local coordinates along the crossing. Never part of the board.
export function ghats(scene) {
  const stone = 0x653248,
    shade = 0x301a36,
    copper = 0xbb6841,
    gold = 0xffc271
  const lights = []
  const banks = []
  for (const side of [-1, 1]) {
    const { box, cyl, add, finish } = art()
    const reflected = art()
    const x = side * (side < 0 ? 5.05 : 5.9)
    const start = side < 0 ? -12.3 : -13.4
    const count = side < 0 ? 7 : 3
    const middle = start + count * 1.15
    for (let i = 0; i < 7; i++) {
      const y = -0.75 + i * 0.136
      if (i % 2 === 0)
        reflected.box(
          x + side * (0.41 + i * 0.162),
          y - 0.062,
          middle,
          3,
          0.28,
          count * 2.3 + 1.15 - 0.12 * i,
          shade,
        )
      box(
        x + side * (0.41 + i * 0.162),
        y,
        middle,
        3,
        0.15,
        count * 2.3 + 1.15 - 0.12 * i,
        i % 2 ? stone : shade,
      )
      box(
        x + side * (-1.1 + i * 0.162),
        y + 0.068,
        middle,
        0.047,
        0.018,
        count * 2.3 + 1.15 - 0.12 * i,
        copper,
      )
    }
    for (let i = 0; i <= count; i++) {
      const z = start + i * 2.3
      const post = x + side * 0.18
      reflected.box(post, 1.35, z, 0.32, 2.61, 0.32, shade)
      for (const col of [post, post + side * 1.56]) {
        cyl(col, 1.35, z, 0.105, 0.16, 2.55, shade, 8)
        box(col, 0.39, z, 0.41, 0.55, 0.41, stone)
        for (const y of [0.19, 0.68, 2.15, 2.31, 2.49])
          box(col, y, z, 0.46, 0.069, 0.46, y === 2.31 ? copper : stone)
        cyl(col, 2.4, z, 0.4, 0.16, 0.4, shade, 8)
        if (col === post) {
          cyl(col, 0.77, z, 0.133, 0.2, 0.12, 0x884331, 8)
          cyl(col, 2.08, z, 0.16, 0.108, 0.12, 0x884331, 8)
          box(col - side * 0.21, 0.397, z, 0.03, 0.249, 0.15, shade)
          add(new T.OctahedronGeometry(0.074), copper, col - side * 0.23, 0.397, z)
        }
      }
      if (!i) continue
      const cz = z - 1.15
      // Cusped sandstone spandrels with a lit pendant in each bay.
      const arch = new T.Shape()
      arch.moveTo(-1.16, 2.72)
      arch.lineTo(-1.16, 1.63)
      arch.lineTo(-1, 1.63)
      arch.quadraticCurveTo(-1, 2, -0.67, 2.04)
      arch.quadraticCurveTo(-0.62, 2.24, -0.34, 2.28)
      arch.quadraticCurveTo(-0.12, 2.32, 0, 2.53)
      arch.quadraticCurveTo(0.12, 2.32, 0.34, 2.28)
      arch.quadraticCurveTo(0.62, 2.24, 0.67, 2.04)
      arch.quadraticCurveTo(1, 2, 1, 1.63)
      arch.lineTo(1.16, 1.63)
      arch.lineTo(1.16, 2.72)
      add(
        new T.ExtrudeGeometry(arch, { depth: 0.15, bevelEnabled: false, curveSegments: 4 }),
        shade,
        post - 0.075,
        0,
        cz,
        Math.PI / 2,
      )
      if (i % 3 !== 2) {
        const lamp = x + side * 0.33
        cyl(lamp, 2.17, cz, 0.012, 0.012, 0.88, copper, 4)
        cyl(lamp, 1.68, cz, 0.065, 0.186, 0.12, gold, 6)
        cyl(lamp, 1.47, cz, 0.132, 0.092, 0.31, 0xffdc81, 6)
        cyl(lamp, 1.24, cz, 0.14, 0.008, 0.15, copper, 6)
        lights.push([lamp, 1.49, cz, 1.12])
      } else {
        // Dyed cloth and its brass border frame every third bay.
        for (const sign of [-1, 1]) {
          const y = sign === 1 ? 1.76 : 1.6
          box(x + side * 0.34, y, cz + sign * 0.65, 0.07, 1.54, 0.38, 0x8c1c29)
          box(x + side * 0.34, y - 0.69, cz + sign * 0.65, 0.083, 0.054, 0.39, copper)
          add(
            new T.OctahedronGeometry(0.16).scale(0.32, 1.4, 1),
            0xb55128,
            x + side * 0.34,
            y - 0.76,
            cz + sign * 0.65,
          )
        }
      }
      // Festive swags follow the cusps. Warm beads skip the middle of
      // alternate bays so the bright rhythm falls away into the distance.
      for (let j = 0; j < 19; j++) {
        const u = (j + 0.5) / 19
        const center = cz + 2.28 * u - 1.14
        const a = Math.sin(u * Math.PI)
        const y = 2.77 - 0.26 * a
        add(
          new T.OctahedronGeometry(0.072),
          j % 4 === 0 ? 0xe0852a : 0xba4320,
          x - side * 0.44,
          y,
          center,
        )
        if (j % 3 === 0) box(post - side * 0.13, 2.663, center, 0.052, 0.081, 0.081, copper)
        if (j % 6 === 0) lights.push([x - side * 0.46, y - 0.04, center, 0.18])
      }
      for (let n = 0; n < 4; n++) {
        const u = z - 0.31 - n * 0.55
        if ((i + n) % 5 === 0) continue
        cyl(x - side * 0.89, -0.497, u, 0.088, 0.036, 0.064, stone, 6)
        lights.push([x - side * 0.89, -0.4, u, 0.26 + 0.12 * Math.sin(23 * u)])
      }
      if (i % 2 === 0 || i === 1) {
        const X = x + side * 0.94
        cyl(X, 2.93, cz, 0.87, 0.95, 0.26, shade, 12)
        cyl(X, 3.07, cz, 0.96, 0.92, 0.06, copper, 12)
        const profile = [
          [0.94, 0],
          [0.96, 0.16],
          [0.87, 0.46],
          [0.7, 0.64],
          [0.27, 0.88],
          [0.1, 1.09],
          [0, 1.22],
        ]
        add(
          new T.LatheGeometry(
            profile.map(([r, y]) => new T.Vector2(r, y)),
            16,
          ),
          0x233344,
          X,
          3.1,
          cz,
        )
        cyl(X, 4.07, cz, 0.12, 0.49, 0.2, copper, 12)
        cyl(X, 4.5, cz, 0.012, 0.083, 0.77, gold, 6)
        add(new T.OctahedronGeometry(0.115), gold, X, 4.28, cz)
        const cloth = new T.BufferGeometry()
        cloth.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            [
              0, 0, 0, 0, -0.34, 0, 0.74, -0.28, 0.16, 0, 0, 0, 0.74, -0.28, 0.16, 1.13,
              -0.15, 0.3,
            ],
            3,
          ),
        )
        cloth.computeVertexNormals()
        add(cloth, 0xc33322, X, 4.84, cz, 1.13)
      }
    }
    for (const [width, y, height, color] of [
      [2.34, 2.68, 0.21, stone],
      [2.73, 2.8, 0.075, copper],
      [2.47, 2.88, 0.11, shade],
    ]) {
      box(x + side * 0.94, y, middle, width, height, count * 2.3 + 0.63, color)
    }
    // The water target is only 180–270 pixels on its short side.
    // Keep the large shapes and lamp halos, omit carvings and finials.
    reflected.box(x + side * 0.94, 2.68, middle, 2.7, 0.46, count * 2.3 + 0.63, stone)
    const proxy = reflected.finish()
    proxy.layers.set(5)
    proxy.material = new T.MeshBasicMaterial({ vertexColors: true })
    const bank = finish()
    bank.add(proxy)
    bank.geometry.computeBoundingBox()
    bank.material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    bank.rotation.y = -Math.PI / 4
    bank.layers.set(3)
    bank.visible = false
    scene.add(bank)
    banks.push(bank)
  }
  const flare = aura().material
  const glow = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: flare.map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
    lights.length,
  )
  flare.dispose()
  glow.frustumCulled = false
  glow.layers.set(3)
  glow.layers.enable(5)
  glow.visible = false
  scene.add(glow)
  const pose = new T.Object3D()
  const up = new T.Vector3(0, 1, 0)
  const frustum = new T.Frustum()
  const clip = new T.Matrix4()
  return (camera) => {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    banks[0].updateMatrix()
    frustum.setFromProjectionMatrix(clip.multiply(banks[0].matrix))
    // Hide the near bank when orbiting through it.
    for (const [i, bank] of banks.entries()) {
      const lateral = (camera.position.x + camera.position.z) * Math.SQRT1_2
      bank.visible =
        (i ? 1 : -1) * lateral < (i ? 5.85 : 3.82) &&
        frustum.intersectsBox(bank.geometry.boundingBox)
    }
    let count = 0
    for (const [x, y, z, size] of lights) {
      if (!banks[x < 0 ? 0 : 1].visible) continue
      pose.position.set(x, y, z).applyAxisAngle(up, -Math.PI / 4)
      if (y > 1 && size > 1) pose.position.lerp(camera.position, 0.017)
      pose.quaternion.copy(camera.quaternion)
      pose.scale.setScalar(size)
      pose.updateMatrix()
      glow.setMatrixAt(count++, pose.matrix)
    }
    glow.visible = count > 0
    glow.count = count
    glow.instanceMatrix.needsUpdate = true
  }
}
