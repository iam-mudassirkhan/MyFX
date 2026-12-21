// Local-only preparation. Source folder is the unmodified extracted client ZIP.
// Flattened review copies are also supported. No network access is used.
const sharp = require('sharp')
const fs = require('node:fs')
const path = require('node:path')
const prepareHero = require('./prepare-hero.cjs')
const [source, logo, video, portraits = path.dirname(logo || '.')] = process.argv.slice(2)
if (!source || !logo) throw new Error('Supply the extracted directory and path to logo_2.jpeg')
const out = path.resolve(__dirname, '../public/foxnance')
const asset = (group, name) =>
  path.join(source, fs.existsSync(path.join(source, group)) ? group : '', name)
const page = (name) => asset('Website pages', name + '.png')
const webp = (input, name) =>
  input
    .webp({ quality: 92, effort: 5, smartSubsample: true })
    .toFile(path.join(out, name + '.webp'))

async function prepare() {
  fs.mkdirSync(out, { recursive: true })
  await prepareHero(video)
  for (const [file, name, smallWidth] of [
    ['Partner_v2.jpeg', 'partnership', 400],
    ['Academy_v2.jpeg', 'academy', 640],
  ]) {
    const portrait = sharp(path.join(portraits, file))
    await portrait.clone()
      .webp({ quality: 88, effort: 6, smartSubsample: true })
      .toFile(path.join(out, 'home-v2', name + '.webp'))
    await portrait.resize(smallWidth)
      .webp({ quality: 90, effort: 6, smartSubsample: true })
      .toFile(path.join(out, 'home-v2', name + '-' + smallWidth + '.webp'))
  }
  for (const id of ['mt5-desktop', 'webtrader-devices']) {
    await webp(sharp(asset('Platform artwork', id + '.png')), id)
  }
  // Recover coverage against the flat charcoal JPEG matte, preserving the mark.
  const { data, info } = await sharp(logo).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.max(data[i], data[i + 1], data[i + 2])
    const alpha = Math.min(1, Math.max(0, (value - 53) / 180))
    for (let c = i; c < i + 3; c++)
      data[c] = Math.min(255, Math.max(0, Math.round((data[c] - 31 * (1 - alpha)) / (alpha || 1))))
    data[i + 3] = Math.round(255 * alpha)
  }
  const brand = sharp(data, { raw: info })
  await brand.clone().resize(580).webp({ quality: 96 }).toFile(path.join(out, 'brand.webp'))
  await brand
    .clone()
    .extract({ left: 0, top: 0, width: 342, height: 319 })
    .resize(96, 96, { fit: 'contain', background: '#00000000' })
    .png()
    .toFile(path.join(out, 'icon.png'))

  // Temporary illustration-only extracts, to be replaced when isolated masters arrive.
  const illustrations = {
    forex: '03_Foxnance_Forex',
    metals: '04_Foxnance_Precious_Metals',
    indices: '05_Foxnance_Indices',
    commodities: '06_Foxnance_Commodities',
    shares: '07_Foxnance_Shares_CFDs',
    crypto: '08_Foxnance_Cryptocurrency_CFDs',
    calculator: '16_Foxnance_Tools_and_Resources',
    insights: '02_Foxnance_Markets',
  }
  const heroFiles = {
    forex: 'forex-coins.webp',
    metals: 'precious-metals-hero.webp',
    indices: 'indices-hero.webp',
    commodities: 'commodities-hero.webp',
    shares: 'shares-cfds-hero.webp',
    crypto: 'crypto-cfds-hero.webp',
  }
  for (const [name, id] of Object.entries(illustrations)) {
    const illustration = sharp(page(id)).extract({ left: 754, top: 105, width: 586, height: 370 })
    const hero = heroFiles[name]
    if (hero) {
      await illustration.clone().webp({ lossless: true, effort: 6 }).toFile(path.join(out, hero))
    }
    await webp(illustration.resize(420), name)
  }
  for (const [index, name] of ['start', 'edge', 'prime', 'raw'].entries()) {
    await webp(
      sharp(page('01_Foxnance_Homepage')).extract({
        left: 253 + 315 * index,
        top: 1461,
        width: 131,
        height: 124,
      }),
      name,
    )
  }
}
prepare().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
