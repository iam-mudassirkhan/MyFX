import { brand, tagline } from '../../data/brand'

export function Brand() {
  return (
    <a href="#top" aria-label={brand + ' home'} className="brand">
      {brand === 'MyFX' ? (
        <>
          <svg className="wordmark" viewBox="0 0 112 27" aria-hidden="true">
            <title>{brand}</title>
            <path
              fill="#fff"
              d="M0 21.5 6.5 0h10l2.7 13.8L27.8 0h10l-5.4 21.5H26L29.4 8 20 21.5h-6L11.5 8 7.2 21.5Z
                 M37.2 5h6.9l1.7 11.6L52.5 5h7.9L47.6 22.4Q44.7 27 39.9 27h-6.8l1.1-4.2h4.2q1.9 0 2-1.8Z"
            />
            <path
              fill="#f00015"
              d="M59.2 21.5 64.5 0h21l-1.2 4.7H70.8l-1.1 4.4h12.1l-1.2 4.7H68.5l-1.9 7.7Z
                 M80.5 21.5 92.6 10.3 86.6 0h8.3l3.1 6.1L103.6 0h8.4l-11.2 10.2 6.6 11.3h-8.1l-3.7-6.6-6.4 6.6Z"
            />
          </svg>
          <span className="brand-tagline">{tagline}</span>
        </>
      ) : brand}
    </a>
  )
}
