import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// A clean deployment must include the public media used by all seven pages.
const images = [
  'academy-books',
  'academy-risk',
  'academy-globe',
  'academy-psychology',
  'accounts-hero',
  'brand',
  'calculator',
  'commodities',
  'commodities-hero',
  'crypto',
  'crypto-cfds-hero',
  'edge',
  'forex',
  'forex-coins',
  'indices',
  'indices-hero',
  'insights',
  'metals',
  'mt5-desktop',
  'partnership-marketing',
  'partnership-rings',
  'precious-metals-hero',
  'prime',
  'raw',
  'shares',
  'shares-cfds-hero',
  'start',
  'webtrader-devices',
]
const required = [
  ...images.map((name) => name + '.webp'),
  'icon.png',
  'home-v2/fox-hero.mp4',
  'home-v2/fox-hero.webp',
  'home-v2/academy.webp',
  'home-v2/academy-640.webp',
  'home-v2/partnership.webp',
  'home-v2/partnership-400.webp',
]
const built = new Set(
  readdirSync('dist/foxnance', { recursive: true }).map((name) => name.replaceAll('\\', '/')),
)
for (const name of required) {
  assert(
    built.has(name),
    'Missing or incorrectly cased media: ' + name + '. Provision public/foxnance before building.',
  )
  const data = readFileSync('dist/foxnance/' + name)
  assert(data.equals(readFileSync('public/foxnance/' + name)), 'Changed asset: ' + name)
  const valid = name.endsWith('.webp')
    ? data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP'
    : name.endsWith('.png')
      ? data.toString('hex', 0, 8) === '89504e470d0a1a0a'
      : data.toString('ascii', 4, 8) === 'ftyp'
  assert(valid, 'Invalid media or Git LFS pointer: ' + name)
}
console.log('Verified', required.length, 'production media files')
