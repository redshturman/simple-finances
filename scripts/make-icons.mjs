import sharp from 'sharp'

// Recorta el fondo blanco del logo y lo coloca sobre un cuadrado blanco con margen.
const trimmed = await sharp('assets/logo-source.png')
  .flatten({ background: '#ffffff' })
  .trim({ background: '#ffffff', threshold: 25 })
  .toBuffer()

async function tile(size, pad, file) {
  const inner = Math.round(size * (1 - 2 * pad))
  const logo = await sharp(trimmed)
    .resize(inner, inner, { fit: 'contain', background: '#ffffff' })
    .toBuffer()
  await sharp({ create: { width: size, height: size, channels: 3, background: '#ffffff' } })
    .composite([{ input: logo, gravity: 'centre' }])
    .png()
    .toFile(file)
}

await tile(512, 0.1, 'public/logo.png')
await tile(192, 0.1, 'public/pwa-192.png')
await tile(512, 0.1, 'public/pwa-512.png')
await tile(512, 0.2, 'public/pwa-maskable-512.png')
await tile(180, 0.08, 'public/apple-touch-icon.png')
await tile(64, 0.04, 'public/favicon.png')
