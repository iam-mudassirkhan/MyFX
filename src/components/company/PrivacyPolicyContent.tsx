import { privacyContact, privacyIntroduction, privacySections } from '../../data/privacyPolicy'
import { CountryListCard } from './CountryListCard'

export function PrivacyPolicyContent() {
  return (
    <div className="privacy-policy-copy">
      {privacyIntroduction.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {privacySections.map((section) => (
        <section key={section.heading}>
          <h3>{section.heading}</h3>
          {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.lists?.map((list) => (
            <div key={list.items[0]}>
              <CountryListCard countries={list.items} />
              {list.after && <p>{list.after}</p>}
            </div>
          ))}
        </section>
      ))}
      <section>
        <h3>{privacyContact.heading}</h3>
        <p>{privacyContact.introduction}</p>
        <ul>
          {privacyContact.details.map(({ label, value }) => (
            <li key={label}><strong>{label}:</strong> {value}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
