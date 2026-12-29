// Optional regeneration from the full size painting. The network edition falls
// back to the original WebP on browsers without an AVIF decoder.
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
const art = new URL('../artwork/', import.meta.url)
await sharp(fileURLToPath(new URL('sisters.webp', art)))
  .avif({ quality: 60, effort: 5, chromaSubsampling: '4:4:4' })
  .toFile(fileURLToPath(new URL('cover-web.avif', art)))
