import { miniature } from './miniature.js'
import * as T from 'three'
import { pieces, collection } from './assets.js'
const items = [
  [
    'sun',
    'The Keeper',
    'She takes one light from each courtyard. The stone sinks as soon as her feet leave it.',
    'Chutki · Sun',
  ],
  [
    'lantern',
    'The Last Flame',
    'Each lamp holds a little of the old city’s daylight. Reach every one before you approach the gate.',
    'Golden Candle Lantern',
  ],
  [
    'prism',
    'The Sunstone',
    'The brass rings follow the turning sun. Gather every flame and the stone rises to let you through.',
    'Helioprism',
  ],
  [
    'tara',
    'Tara',
    'She wraps a jasmine garland around her hair before she walks out onto the lake. She carries a lotus for her sister.',
    'Tara · Moon',
  ],
  [
    'keeper',
    'The First Study',
    'The hooded figurine from the first playable version. Chutki and Tara now have their own carved figures.',
    'Little Crimson Lantern Keeper',
  ],
]
const el = (id) => document.getElementById(id)
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const finishes = [
  null,
  new T.MeshStandardMaterial({ color: 0xffdeb3, roughness: 0.92 }),
  new T.MeshBasicMaterial({
    color: 0xffd081,
    wireframe: true,
    transparent: true,
    opacity: 0.46,
  }),
]
let finish = 0
function setFinish(i) {
  finish = i
  const source = pieces[items[index][0]]
  if (!source || !piece) return
  piece.material = finishes[i] || source.material
  for (const [n, btn] of [...el('study').children].entries()) {
    btn.setAttribute('aria-pressed', String(n === i))
    btn.onclick = () => setFinish(n)
  }
  const faces = (piece.geometry.index?.count ?? piece.geometry.attributes.position.count) / 3
  el('rotateLabel').textContent = i
    ? faces.toLocaleString('en-US') + ' triangles'
    : 'Drag to rotate'
  draw()
}
let scene,
  renderer,
  camera,
  piece,
  angle = 0,
  index = 0,
  pointer,
  raf = 0,
  previous = 0
function init() {
  const canvas = el('turntable')
  if (canvas.getContext('webgl2', { alpha: true, antialias: true }))
    renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  else {
    const ctx = canvas.getContext('2d')
    renderer = {
      setPixelRatio() {},
      setSize(edge) {
        canvas.width = canvas.height = Math.max(
          1,
          Math.min(360, Math.round(edge * devicePixelRatio)),
        )
      },
      render() {
        const edge = canvas.width
        ctx.clearRect(0, 0, edge, edge)
        ctx.drawImage(miniature(pieces[items[index][0]], angle, edge, finish), 0, 0)
      },
    }
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(28, 1, 0.01, 20)
  camera.position.set(0, 0.24, 2.69)
  camera.lookAt(0, 0, 0)
  const fill = new T.HemisphereLight(0xffeacc, 0xfab3c9, 1.6)
  const key = new T.DirectionalLight(0xffffea, 2.08)
  key.position.set(-3, 4, 4)
  const rim = new T.DirectionalLight(0xffcd6d, 3.6)
  rim.position.set(4, 3, -3)
  const front = new T.DirectionalLight(0xfff1ed, 0.87)
  front.position.set(1, 1, 4)
  scene.add(fill, key, rim, front)
  canvas.onpointerdown = (e) => {
    pointer = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (pointer == null) return
    angle += (e.clientX - pointer) * 0.015
    pointer = e.clientX
    draw()
  }
  canvas.onlostpointercapture = () => (pointer = null)
  canvas.onkeydown = (e) => {
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.stopPropagation()
      e.preventDefault()
      angle += e.key === 'ArrowRight' ? 0.25 : -0.25
      draw()
    }
  }
  window.addEventListener('resize', () => {
    if (!el('exhibit').hidden) layout()
  })
}
function layout() {
  const edge = el('turntable').clientWidth
  renderer.setSize(edge, edge, false)
  draw()
}
function draw() {
  if (!piece) return
  piece.rotation.y = angle
  renderer.render(scene, camera)
}
function frame(time) {
  if (el('exhibit').hidden) return
  if (time - previous > (renderer.isWebGLRenderer ? 38 : 130)) {
    if (pointer == null) {
      angle += Math.min(0.06, (time - previous) / 1000) * 0.23
      draw()
    }
    previous = time
  }
  raf = requestAnimationFrame(frame)
}
let generation = 0
export function hideGallery() {
  generation++
  cancelAnimationFrame(raf)
  pointer = null
  el('exhibit').hidden = true
  el('dialog').classList.remove('gallery')
}
export function viewGallery(dialog, close) {
  const request = ++generation
  function show(i) {
    index = (i + items.length) % items.length
    let [key, name, story, source] = items[index]
    dialog(
      'The collection   /   0' + (index + 1) + ' of 0' + items.length,
      name,
      story,
      '',
      null,
      'Return',
      close,
    )
    el('exhibit').hidden = false
    el('dialog').classList.add('gallery')
    el('source').textContent = source + ' · Meshy'
    const custom = key === 'sun' || key === 'tara'
    el('creditType').textContent = custom ? 'Created for Parchhai' : 'Adapted for Parchhai ·'
    el('credit').querySelector('a').hidden = custom
    el('turntable').setAttribute('aria-label', source + '. Drag or use arrow keys to rotate.')
    angle = key === 'sun' ? 0.22 : -0.31
    if (piece) scene.remove(piece)
    if (!pieces[key]) {
      piece = null
      if (renderer.isWebGLRenderer) renderer.clear()
      else {
        const c = el('turntable')
        c.getContext('2d').clearRect(0, 0, c.width, c.height)
      }
      el('source').textContent = 'Model unavailable'
      return
    }
    piece = pieces[key].clone()
    const bounds = new T.Box3().setFromObject(piece)
    const height = bounds.max.y - bounds.min.y
    piece.position.y = -0.54
    piece.scale.setScalar(1.08 / height)
    scene.add(piece)
    layout()
    setFinish(finish)
  }
  if (items.some(([key]) => !pieces[key]))
    dialog('The collection', 'Unpacking the figures…', '', '', null, 'Return', close)
  collection()
    .then(() => {
      if (request !== generation) return
      if (!renderer) init()
      finish = 0
      show(0)
      el('prevModel').onclick = () => show(index - 1)
      el('nextModel').onclick = () => show(index + 1)
      if (!reduced) raf = requestAnimationFrame(frame)
    })
    .catch(() => {
      if (request !== generation) return
      dialog(
        'Artwork',
        'The collection',
        '3D viewing requires WebGL 2. The first Keeper study, Golden Candle Lantern and Helioprism were adapted from Meshy under CC BY 4.0.',
        '',
        null,
        'Return',
        close,
      )
    })
}
