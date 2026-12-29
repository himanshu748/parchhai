import { build } from 'esbuild'
import fs from 'node:fs'
const data = (f) => fs.readFileSync(f).toString('base64')
const files = (dir, keys, ext) =>
  JSON.stringify(Object.fromEntries(keys.map((k) => [k, data(dir + '/' + k + ext)])))
await build({
  entryPoints: ['reel/render.mjs'],
  outfile: 'reel/studio.js',
  bundle: true,
  minify: true,
  define: {
    MODEL_DATA: files('models', ['keeper', 'lantern', 'prism', 'sun', 'tara'], '.glb'),
    PAINTINGS: files(
      'artwork',
      ['horizons', 'stepwell', 'garden', 'ferry', 'palace', 'shores', 'sisters'],
      '.webp',
    ),
  },
})
