import { CompanyPageLayout } from '../components/company/CompanyPageLayout'
import { CompanyCard } from '../components/company/CompanyCard'
import { Section } from '../components/ui/Section'
import { companyHeroes, companyPolicies } from '../data/company'

export function LegalDocumentsPage() {
  return (
    <CompanyPageLayout hero={companyHeroes.legal} title="Legal documents">
      <Section id="company-policies" title="Company policies">
        <div className="fx-grid fx-two company-policy-grid">
          {companyPolicies.map((policy) => (
            <CompanyCard key={policy.art} {...policy} description="Final document pending" compact />
          ))}
        </div>
      </Section>
    </CompanyPageLayout>
  )
}
