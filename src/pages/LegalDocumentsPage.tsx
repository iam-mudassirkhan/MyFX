import { CompanyPageLayout } from '../components/company/CompanyPageLayout'
import { CompanyCard } from '../components/company/CompanyCard'
import { Section } from '../components/ui/Section'
import { companyHeroes } from '../data/company'
import { legalDocuments, legalDocumentPath } from '../data/legalDocuments'

export function LegalDocumentsPage() {
  return (
    <CompanyPageLayout hero={companyHeroes.legal} title="Legal documents">
      <Section id="company-policies" title="Company policies">
        <div className="fx-grid fx-two company-policy-grid">
          {legalDocuments.map((policy) => (
            <CompanyCard key={policy.slug} title={policy.title} art={policy.art} description={policy.summary} href={legalDocumentPath(policy.slug)} compact />
          ))}
        </div>
      </Section>
    </CompanyPageLayout>
  )
}
