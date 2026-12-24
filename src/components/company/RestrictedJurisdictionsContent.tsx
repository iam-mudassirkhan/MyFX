import { restrictedCountries, restrictedRegions } from '../../data/restrictedCountries'
import { riskRegionCopy } from '../../data/riskDisclosure'
import { CountryListCard } from './CountryListCard'

export function RestrictedJurisdictionsContent() {
  return (
    <div className="risk-disclosure-copy">
      <p><strong>MaziMatic Financial Services Limited</strong> is registered under Saint Lucia Registry of International Business Companies with registration number <strong>2021-03041</strong>.</p>
      <section>
        <h3>{riskRegionCopy.heading}</h3>
        <p>{riskRegionCopy.introduction}</p>
        <CountryListCard countries={restrictedRegions} />
        <p>{riskRegionCopy.explanation}</p>
        <p>{riskRegionCopy.countryIntroduction}</p>
        <CountryListCard countries={restrictedCountries} />
      </section>
    </div>
  )
}
