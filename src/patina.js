import * as T from 'three'
import { dice } from './lake.js'

// One tiled mineral texture for the stepped courts, dome and gateway. Seeded
// grain and broken sandstone strata are baked once, never per frame.
function alabaster() {
  const side = 256,
    pixels = new Uint8Array(side * side * 4),
    rand = dice(7081)
  let seam = 0
  for (let y = 0; y < side; y++) {
    seam = seam * 0.83 + (rand() - 0.5) * 0.2
    for (let x = 0; x < side; x++) {
      const n = 4 * (y * side + x)
      const stratum = Math.sin(
        ((y + 5 * Math.sin((x * Math.PI) / 64) + 2 * Math.sin((x * Math.PI) / 32)) *
          Math.PI) /
          16,
      )
      const pore = rand() < 0.024 ? 0.53 : 0
      const v = Math.min(1, 0.65 + seam + 0.085 * stratum + 0.37 * (rand() - 0.5) - pore)
      pixels[n] = pixels[n + 1] = pixels[n + 2] = Math.max(0, v * 255)
      pixels[n + 3] = 255
    }
  }
  const tex = new T.DataTexture(pixels, side, side)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
let grain
export function stoneFinish() {
  const mat = new T.MeshStandardMaterial({
    roughness: 0.8,
    metalness: 0.025,
    vertexColors: true,
    flatShading: true,
    side: T.FrontSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.mineral = { value: (grain ??= alabaster()) }
    shader.vertexShader =
      'varying vec3 vStone;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vStone=position;
    `,
      )
    shader.fragmentShader =
      'varying vec3 vStone; uniform sampler2D mineral;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 uvStone=vec2(vStone.x+.71*vStone.z,vStone.y+.48*vStone.z);
      float grit = texture2D(mineral,uvStone*1.35).r;
      float moisture=1.-smoothstep(-.71,.035,vStone.y+.24*(grit-.6));
      float wear=.54+.68*grit;
      diffuseColor.rgb*=mix(vec3(wear),vec3(.31,.39,.47)*wear,moisture);
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.18*(.65-grit)-.38*moisture,.32,.94);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float contour=edge*edge*edge;
      outgoingLight+=contour*(.12+.22*moisture)*vec3(.42,.24,.13)*grit;
      // Wavering reflected light pools along damp cornices.
      float polish=smoothstep(.47,.85,grit)*smoothstep(.35,.94,normal.y);
      outgoingLight+=vec3(.34,.16,.063)*polish*contour;
      outgoingLight+=vec3(.037,.061,.085)*moisture*edge;
      #include <opaque_fragment>
    `,
        )
  }
  return mat
}
// Two soft contact patches. Alpha follows the foot, independent of cast direction.
let penumbra
export function contact() {
  if (!penumbra) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const c = canvas.getContext('2d')
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    for (const [r, a] of [
      [0, 0.96],
      [0.32, 0.75],
      [0.64, 0.35],
      [1, 0],
    ])
      g.addColorStop(r, 'rgba(14,8,25,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
    penumbra = new T.CanvasTexture(canvas)
  }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(0.91, 0.66),
    new T.MeshBasicMaterial({ map: penumbra, transparent: true, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}
