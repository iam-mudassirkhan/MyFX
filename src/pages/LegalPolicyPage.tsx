import { CompanyPageLayout } from '../components/company/CompanyPageLayout'
import { KycAmlPolicyContent } from '../components/company/KycAmlPolicyContent'
import { PrivacyPolicyContent } from '../components/company/PrivacyPolicyContent'
import { RiskDisclosureContent } from '../components/company/RiskDisclosureContent'
import { RestrictedJurisdictionsContent } from '../components/company/RestrictedJurisdictionsContent'
import { TermsAndConditionsContent } from '../components/company/TermsAndConditionsContent'
import { SiteLink } from '../components/ui/SiteLink'
import { companyHeroes } from '../data/company'
import { legalDocuments } from '../data/legalDocuments'
import { legalDocumentsPath } from '../routing'

export function LegalPolicyPage({ slug }: { slug: string }) {
  const document = legalDocuments.find((item) => item.slug === slug)
  if (!document) return null
  const readingLayout = slug === 'privacy-policy' || slug === 'kyc-aml-policy' || slug === 'risk-disclosure' || slug === 'restricted-jurisdictions' || slug === 'terms-and-conditions'
  return (
    <CompanyPageLayout hero={companyHeroes.legal} title={document.title}>
      <article className={readingLayout ? 'legal-policy-content legal-policy-reading' : 'fx-card legal-policy-content'}>
        <SiteLink href={legalDocumentsPath}>← All legal documents</SiteLink>
        <h2>{document.title}</h2>
        {!readingLayout && <p className="legal-draft-note">Draft for review. Final terms and company details are pending approval.</p>}
        {slug === 'terms-and-conditions' ? (
          <TermsAndConditionsContent />
        ) : slug === 'privacy-policy' ? (
          <PrivacyPolicyContent />
        ) : slug === 'kyc-aml-policy' ? (
          <KycAmlPolicyContent />
        ) : slug === 'risk-disclosure' ? (
          <RiskDisclosureContent />
        ) : slug === 'restricted-jurisdictions' ? (
          <RestrictedJurisdictionsContent />
        ) : document.sections.map((section) => (
          <section key={section.heading}>
            <h3>{section.heading}</h3>
            <p>{section.body}</p>
          </section>
        ))}
      </article>
    </CompanyPageLayout>
  )
}
