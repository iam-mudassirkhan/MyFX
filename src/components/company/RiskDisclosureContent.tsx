import { restrictedCountries, restrictedRegions } from '../../data/restrictedCountries'
import { riskDisclosureIntroduction, riskRegionCopy } from '../../data/riskDisclosure'
import { CountryListCard } from './CountryListCard'

export function RiskDisclosureContent() {
  return (
    <div className="risk-disclosure-copy">
      {riskDisclosureIntroduction.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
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
