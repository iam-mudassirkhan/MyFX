// Run locally with the supplied MP4 path. Keep the original video encoding intact.
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')
const requireTool = createRequire(path.resolve('.tools/package.json'))
const sharp = requireTool('sharp')
const { chromium } = requireTool('playwright-core')

async function prepare() {
  if (!process.argv[2]) throw new Error('Supply the HeroSectionVideo_v3.mp4 path')
  const bytes = fs.readFileSync(process.argv[2])
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    const frames = await page.evaluate(async (base64) => {
      const video = document.createElement('video')
      video.muted = true
      await new Promise((resolve, reject) => {
        video.onloadeddata = resolve
        video.onerror = () => reject(new Error(video.error.message))
        video.src = 'data:video/mp4;base64,' + base64
      })
      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = Math.round(1280 * video.videoHeight / video.videoWidth)
      const ctx = canvas.getContext('2d')
      const result = []
      for (const fraction of [0.02, 0.25, 0.5, 0.75]) {
        await new Promise((resolve, reject) => {
          video.onseeked = resolve
          video.onerror = () => reject(new Error(video.error.message))
          video.currentTime = video.duration * fraction
        })
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        result.push(canvas.toDataURL('image/png').split(',')[1])
      }
      return result
    }, bytes.toString('base64'))
    const qa = path.resolve('.tools/qa')
    fs.mkdirSync(qa, { recursive: true })
    const thumbnails = await Promise.all(frames.map(frame => sharp(Buffer.from(frame, 'base64')).resize(480).png().toBuffer()))
    const meta = await sharp(thumbnails[0]).metadata()
    await sharp({ create: { width: 960, height: meta.height * 2, channels: 3, background: '#000' } })
      .composite(thumbnails.map((input, i) => ({ input, left: (i % 2) * 480, top: Math.floor(i / 2) * meta.height })))
      .png().toFile(path.join(qa, 'hero-v3-frames.png'))
    const out = path.resolve('public/foxnance/home-v3')
    fs.mkdirSync(out, { recursive: true })
    const frame = Number(process.env.HERO_POSTER_FRAME ?? 2)
    await sharp(Buffer.from(frames[frame], 'base64')).webp({ quality: 92, effort: 6, smartSubsample: true })
      .toFile(path.join(out, 'fox-hero.webp'))
    fs.writeFileSync(path.join(out, 'fox-hero.mp4'), bytes)
  } finally { await browser.close() }
}
prepare().catch(error => { console.error(error); process.exitCode = 1 })
