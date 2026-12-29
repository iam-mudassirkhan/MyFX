import { useId } from 'react'

export function TrophyArtwork() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const fill = (name: string) => 'url(#' + id + name + ')'
  return <svg className="promo-gift-art" viewBox="0 0 300 230" aria-hidden="true">
    <defs>
      <linearGradient id={id + 'metal'} x1="0" y1="0" x2="1" y2=".15">
        <stop stopColor="#363941"/><stop offset=".16" stopColor="#b3bac4"/><stop offset=".29" stopColor="#eff1f4"/>
        <stop offset=".42" stopColor="#777e89"/><stop offset=".62" stopColor="#292d35"/><stop offset=".82" stopColor="#9198a2"/><stop offset="1" stopColor="#3c4049"/>
      </linearGradient>
      <linearGradient id={id + 'base'} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#969da8"/><stop offset=".3" stopColor="#393e47"/><stop offset=".7" stopColor="#17191e"/><stop offset="1" stopColor="#6a707b"/>
      </linearGradient>
      <radialGradient id={id + 'glow'}><stop stopColor="#ed1f37" stopOpacity=".3"/><stop offset="1" stopColor="#ed1f37" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="150" cy="210" rx="104" ry="14" fill={fill('glow')}/>
    <path d="M101 53H77c-3 36 10 56 42 62M199 53h24c3 36-10 56-42 62" fill="none" stroke={fill('metal')} strokeWidth="10" strokeLinejoin="round"/>
    <path d="M99 42h102c-3 48-17 74-45 84v31l18 13h-48l18-13v-31c-28-10-42-36-45-84Z" fill={fill('metal')} stroke="#aab0ba" strokeWidth="1.5"/>
    <ellipse cx="150" cy="42" rx="51" ry="9" fill={fill('base')} stroke="#c4c9d1" strokeWidth="2"/>
    <path d="M110 51c4 31 13 47 28 58" fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth="2"/>
    <path d="M150 65l4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1Z" fill="#b51632" stroke="#f45a70" strokeWidth="1"/>
    <path d="M120 170h60l11 13h-82Z" fill={fill('metal')} stroke="#747b86"/>
    <path d="M109 183h82v14c-15 11-67 11-82 0Z" fill={fill('base')} stroke="#747b86"/>
    <path d="M111 184c18 6 60 6 78 0" fill="none" stroke="#ed1f37" strokeOpacity=".7"/>
  </svg>
}
