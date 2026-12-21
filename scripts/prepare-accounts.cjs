// Restore the isolated hero from the approved local reference without modifying it.
const path = require('node:path')
const sharp = require('../.tools/node_modules/sharp')
const source = process.argv[2]
if (!source) throw new Error('Supply the approved 09_Foxnance_Trading_Accounts.png path')

sharp(source)
  .metadata()
  .then(({ width, height }) => {
    if (width !== 1440 || height !== 1600) throw new Error('Expected the 1440 × 1600 reference')
    return sharp(source)
      .extract({ left: 740, top: 137, width: 596, height: 320 })
      .webp({ lossless: true, effort: 6 })
      .toFile(path.resolve(__dirname, '../public/foxnance/accounts-hero.webp'))
  })
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
