import { build, transform } from 'esbuild'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

const read = (file) => fs.readFileSync(file, 'utf8')
const fonts = ['cormorant-garamond', 'jost']
const models = ['keeper', 'lantern', 'prism', 'sun', 'tara']
const paintings = [
  'stepwell',
  'garden',
  'ferry',
  'palace',
  'shores',
  'sisters',
  'horizons',
  'pages',
]
const styles = ['style', 'workshop', 'edition', 'river']
  .map((k) => read('src/' + k + '.css'))
  .join('\n')
const css = await transform(styles, { loader: 'css', minify: true })
let template = read('src/index.html').replace('/*styles*/', () => css.code)
// Reuse the paper boat already drawn in the title. No extra icon request.
const boat = template.match(/<symbol id="origami" viewBox="([^"]+)">([\s\S]*?)<\/symbol>/)
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${boat[1]}">${boat[2]}</svg>`
template = template.replace('parchhai-icon', 'data:image/svg+xml,' + encodeURIComponent(icon))
for (const f of fonts) {
  const weight = f === 'jost' ? 400 : 500
  template = template.replace(
    f + '-file',
    fs.readFileSync(
      'node_modules/@fontsource/' + f + '/files/' + f + '-latin-' + weight + '-normal.woff2',
      'base64',
    ),
  )
}
const licenses = ['three', ...fonts.map((f) => '@fontsource/' + f)]
  .map((f) => read('node_modules/' + f + '/LICENSE').replace(/--/g, '—'))
  .join('\n')
const files = new Map()
function register(file) {
  const bytes = fs.readFileSync(file)
  const { name, ext } = path.parse(file)
  const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
  const dest = 'assets/' + name + '-' + digest + ext
  files.set(dest, bytes)
  return './' + dest
}
async function edition(hosted) {
  const resource = hosted ? register : (file) => fs.readFileSync(file, 'base64')
  const group = (keys, dir, ext) =>
    Object.fromEntries(keys.map((k) => [k, resource(dir + '/' + k + ext)]))
  const art = group(paintings, 'artwork', '.webp')
  if (hosted) art.compactCover = resource('artwork/cover-web.avif')
  const js = await build({
    entryPoints: ['src/play.js'],
    bundle: true,
    write: false,
    minify: true,
    define: {
      SCORE: JSON.stringify(resource('artwork/two-tugs.mp3')),
      PAINTINGS: JSON.stringify(art),
      MODEL_DATA: JSON.stringify(group(models, 'models', '.glb')),
    },
  })
  let html = template.replace('/*game*/', () =>
    js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
  )
  if (hosted) {
    // The browser can request the cover while it downloads the game code.
    html = html.replace(
      '<style>',
      '<script>if(!location.hash||location.hash==="#collection"){const p=document.createElement("link");p.rel="preload";p.as="image";p.type="image/avif";p.fetchPriority="high";p.href="' +
        art.compactCover +
        '";document.head.appendChild(p)}</script><style>',
    )
  }
  if (
    !html.includes('<script>') ||
    (!hosted && !html.includes('data:image/webp;base64,')) ||
    !html.includes('data:font/woff2;base64,') ||
    /\/\*(game|styles)\*\//.test(html)
  )
    throw Error('Missing resource')
  return html + '\n<!--\n' + licenses + '\n-->'
}

const standalone = await edition(false)
fs.mkdirSync('docs', { recursive: true })
fs.writeFileSync('Parchhai.html', standalone)
fs.writeFileSync('docs/index.html', standalone)
// Keep the offline download separate from the hosted build. Assets use immutable URLs.
const html = await edition(true)
const size = gzipSync(html).length
if (size > 320000 || html.includes('data:image/webp;base64,UklG'))
  throw Error('Network entry exceeds startup budget')
fs.mkdirSync('dist/assets', { recursive: true })
for (const name of fs.readdirSync('dist/assets')) {
  if (
    !files.has('assets/' + name) &&
    /^[a-z-]+-[a-f0-9]{16}\.(glb|webp|mp3|avif)$/.test(name)
  )
    fs.unlinkSync('dist/assets/' + name)
}
for (const [file, bytes] of files) fs.writeFileSync('dist/' + file, bytes)
fs.writeFileSync('dist/index.html', html)
fs.copyFileSync('docs/gameplay.mp4', 'dist/gameplay.mp4')
console.log(
  'Hosted entry',
  size,
  'bytes gzip. Offline HTML',
  Buffer.byteLength(standalone),
  'bytes.',
)
