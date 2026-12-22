const descriptions = {
  forex: 'Polished US dollar and euro coins',
  metals: 'Stacked polished silver metal bars',
  indices: 'Ascending red and silver market index bars',
  commodities: 'Two polished oil barrels',
  shares: 'Three ascending metallic columns',
  crypto: 'A polished metallic Bitcoin coin',
} as const

export function marketArtwork(market: keyof typeof descriptions) {
  return {
    artwork: `/foxnance/home-icons/${market}.webp`,
    artworkWidth: 600,
    artworkHeight: 420,
    alt: descriptions[market],
  }
}
