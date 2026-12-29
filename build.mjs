import { build, transform } from 'esbuild'
import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8'),
  data = (f) => fs.readFileSync(f).toString('base64')
const fonts = ['cormorant-garamond', 'jost']
const models = ['keeper', 'lantern', 'prism', 'sun', 'tara']
const js = await build({
  entryPoints: ['src/play.js'],
  bundle: true,
  write: false,
  minify: true,
  define: {
    SCORE: JSON.stringify(data('artwork/two-tugs.mp3')),
    PAINTINGS: JSON.stringify(
      Object.fromEntries(
        [
          'stepwell',
          'garden',
          'ferry',
          'palace',
          'shores',
          'sisters',
          'horizons',
          'pages',
        ].map((name) => [name, data('artwork/' + name + '.webp')]),
      ),
    ),
    MODEL_DATA: JSON.stringify(
      Object.fromEntries(models.map((key) => [key, data('models/' + key + '.glb')])),
    ),
  },
})
const styles = ['src/style.css', 'src/workshop.css', 'src/edition.css', 'src/river.css']
  .map(read)
  .join('\n')
const css = await transform(styles, { loader: 'css', minify: true })
let html = read('src/index.html')
  .replace('/*styles*/', () => css.code)
  .replace('/*game*/', () => js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
for (const f of fonts)
  html = html.replace(
    f + '-file',
    data(
      'node_modules/@fontsource/' +
        f +
        '/files/' +
        f +
        '-latin-' +
        (f === 'jost' ? 400 : 500) +
        '-normal.woff2',
    ),
  )
if (
  !html.includes('<script>') ||
  !html.includes('data:image/webp;base64,') ||
  !html.includes('data:font/woff2;base64,') ||
  /\/\*(game|styles)\*\//.test(html)
)
  throw new Error('The standalone game is missing an embedded resource')
fs.writeFileSync(
  'Parchhai.html',
  html +
    '\n<!--\n' +
    ['three', ...fonts.map((f) => '@fontsource/' + f)]
      .map((f) => read('node_modules/' + f + '/LICENSE').replace(/--/g, '—'))
      .join('\n') +
    '\n-->',
)
fs.mkdirSync('docs', { recursive: true })
fs.copyFileSync('Parchhai.html', 'docs/index.html')
