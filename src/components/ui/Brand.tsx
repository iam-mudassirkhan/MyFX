import mark from '../../assets/mark.svg'
import { brand } from '../../data/brand'

export function Brand() {
  return (
    <a href="#top" aria-label={brand + ' home'} className="brand inline-flex items-center gap-2">
      <img src={mark} width="40" height="32" alt="" />
      {brand}
    </a>
  )
}
