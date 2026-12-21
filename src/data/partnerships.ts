export const partnershipArtwork = {
  src: '/foxnance/home-v2/partnership.webp',
  srcSet: '/foxnance/home-v2/partnership-400.webp 400w, /foxnance/home-v2/partnership.webp 816w',
  width: 816,
  height: 1280,
} as const

export const partnershipIntroduction = {
  name: 'Grow together.',
  heading: 'Beyond boundaries.',
  description: 'Discover the Foxnance introducing broker and affiliate programs.',
  action: 'Become a partner',
  pending: 'Commission structures and partnership terms will be finalized separately.',
} as const

export const partnerships = [
  {
    id: 'introducing-brokers',
    name: 'Introducing Brokers',
    description: 'Build relationships with traders and explore referral opportunities.',
    accent: false,
    artwork: partnershipArtwork,
    action: 'Learn more',
    availability: 'pending',
    registrationPath: null,
  },
  {
    id: 'affiliate-partners',
    name: 'Affiliate Partners',
    description: 'Explore referral opportunities through digital marketing.',
    accent: true,
    artwork: partnershipArtwork,
    action: 'Learn more',
    availability: 'pending',
    registrationPath: null,
  },
] as const

export const partnershipResources = [
  {
    id: 'referral',
    badge: 'IB',
    name: 'Referral program',
    description: 'Referral link and partner management.',
    artwork: 'rings',
  },
  {
    id: 'marketing',
    badge: 'M',
    name: 'Marketing support',
    description: 'Brand and campaign resources.',
    artwork: 'marketing',
  },
  {
    id: 'support',
    badge: 'S',
    name: 'Dedicated support',
    description: 'Partnership enquiry and assistance.',
    artwork: null,
  },
] as const

export const marketingArtwork = {
  src: '/foxnance/partnership-marketing.webp',
  width: 160,
  height: 92,
} as const

export const referralArtwork = {
  src: '/foxnance/partnership-rings.webp',
  width: 340,
  height: 290,
} as const
