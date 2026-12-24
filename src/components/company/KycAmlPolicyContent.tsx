import { kycAmlPolicy } from '../../data/kycAmlPolicy'
import { restrictedCountries, restrictedRegions } from '../../data/restrictedCountries'
import { CountryListCard } from './CountryListCard'

export function KycAmlPolicyContent() {
  return (
    <div className="kyc-policy-copy">
      {kycAmlPolicy.map(({ text, prefix, items }) => (
        <div className="kyc-policy-block" key={text}>
          {text.startsWith('For more information') && (
            <section className="kyc-country-section">
              <h3>Restricted Countries</h3>
              <p>The following is a list of countries to which we do not provide services:</p>
              <CountryListCard countries={restrictedRegions} />
              <p>Additionally, we do not offer accounts to residents of countries that have ongoing and substantial ML/FT risks, which pose a threat to the international financial system:</p>
              <CountryListCard countries={restrictedCountries} />
            </section>
          )}
          <p>{prefix ? <><strong>{prefix}</strong>{text.slice(prefix.length)}</> : text}</p>
          {items && <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>}
        </div>
      ))}
    </div>
  )
}
