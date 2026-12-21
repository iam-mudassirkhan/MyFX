// Prepare the separately supplied landscape video locally. Never transcode the MP4.
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const { chromium } = require('playwright-core')

async function prepareHero(source) {
  if (!source) throw new Error('Supply the separate approved landscape MP4')
  const out = path.resolve(__dirname, '../public/foxnance/home-v2')
  const bytes = fs.readFileSync(source)
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    const frame = await page.evaluate(async (base64) => {
      const video = document.createElement('video')
      video.muted = true
      await new Promise((resolve, reject) => {
        video.onloadeddata = resolve
        video.onerror = () => reject(new Error(video.error.message))
        video.src = 'data:video/mp4;base64,' + base64
      })
      if (video.videoWidth !== 1920 || video.videoHeight !== 1080)
        throw new Error('Expected the approved 1920 × 1080 landscape hero V2')
      // The middle frame includes the complete candlestick chart for static playback.
      await new Promise((resolve, reject) => {
        video.onseeked = resolve
        video.onerror = () => reject(new Error(video.error.message))
        video.currentTime = video.duration / 2
      })
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      canvas.getContext('2d').drawImage(video, 0, 0)
      return canvas.toDataURL('image/png').split(',')[1]
    }, bytes.toString('base64'))
    fs.mkdirSync(out, { recursive: true })
    await sharp(Buffer.from(frame, 'base64'))
      .resize(1280)
      .webp({ quality: 92, effort: 6, smartSubsample: true })
      .toFile(path.join(out, 'fox-hero.webp'))
    fs.writeFileSync(path.join(out, 'fox-hero.mp4'), bytes)
  } finally {
    await browser.close()
  }
}

module.exports = prepareHero
if (require.main === module) {
  prepareHero(process.argv[2]).catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
