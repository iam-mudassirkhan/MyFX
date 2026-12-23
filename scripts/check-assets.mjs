import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// A clean deployment must include the public media used by all seven pages.
const images = [
  'academy-books',
  'academy-risk',
  'academy-globe',
  'academy-psychology',
  'academy-icon-basics',
  'academy-icon-risk',
  'academy-icon-terminology',
  'academy-icon-psychology',
  'accounts-hero',
  'accounts-hero-transparent',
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
  'partnership-brokers',
  'partnership-affiliate',
  'partnership-support',
  'precious-metals-hero',
  'prime',
  'raw',
  'shares',
  'shares-cfds-hero',
  'start',
  'trading-conditions-hero',
  'webtrader-devices',
]
const required = [
  ...images.map((name) => name + '.webp'),
  ...[
    'forex', 'metals', 'indices', 'commodities', 'shares', 'crypto',
    'fox-start', 'fox-edge', 'fox-prime', 'fox-raw',
    'mt5-desktop', 'webtrader-devices', 'calculator', 'insights', 'economic-calendar',
  ].map((name) => 'home-icons/' + name + '.webp'),
  'icon.png',
  'home-v3/home-hero-v3.jpg',
  'home-v2/academy.webp',
  'home-v2/academy-640.webp',
  'home-v2/partnership.webp',
  'home-v2/partnership-400.webp',
  ...['calculator-320', 'calculator-900', 'globe-320', 'globe-900', 'calendar-320', 'performance-320', 'precision-320', 'chart-320'].map((name) => 'tool-art/' + name + '.webp'),
  ...['about-hero', 'contact-hero', 'help-hero', 'legal-hero', 'vision', 'mission', 'values',
    'terms', 'privacy', 'risk', 'aml-kyc', 'deposit-withdrawal', 'client-agreement', 'jurisdictions', 'cookies']
    .map((name) => 'company-art/' + name + '.webp'),
]
const built = new Set(
  readdirSync('dist/foxnance', { recursive: true }).map((name) => name.replaceAll('\\', '/')),
)
for (const oldHero of ['fox-hero', 'home-v2/fox-hero', 'home-v3/fox-hero']) {
  for (const extension of ['mp4', 'webp']) {
    assert(!built.has(oldHero + '.' + extension), 'Old homepage media must not be shipped: ' + oldHero)
  }
}
for (const name of required) {
  assert(
    built.has(name),
    'Missing or incorrectly cased media: ' + name + '. Provision public/foxnance before building.',
  )
  const data = readFileSync('dist/foxnance/' + name)
  assert(data.equals(readFileSync('public/foxnance/' + name)), 'Changed asset: ' + name)
  const valid = name.endsWith('.webp')
    ? data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP'
    : name.endsWith('.jpg')
      ? data.toString('hex', 0, 3) === 'ffd8ff'
      : name.endsWith('.png')
      ? data.toString('hex', 0, 8) === '89504e470d0a1a0a'
      : data.toString('ascii', 4, 8) === 'ftyp'
  assert(valid, 'Invalid media or Git LFS pointer: ' + name)
    if (name.startsWith('home-icons/') || name.startsWith('tool-art/') || name.startsWith('company-art/') ||
      name === 'partnership-support.webp' || name === 'partnership-brokers.webp' ||
      name === 'partnership-affiliate.webp' || name === 'accounts-hero-transparent.webp' || name === 'trading-conditions-hero.webp') {
    assert(
      data.toString('ascii', 12, 16) === 'VP8X' && (data[20] & 0x10) !== 0,
      'Icon must include transparency: ' + name,
    )
  }
}
console.log('Verified', required.length, 'production media files')
