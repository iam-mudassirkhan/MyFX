import { CompanyPageLayout } from '../components/company/CompanyPageLayout'
import { CompanyCard } from '../components/company/CompanyCard'
import { Section } from '../components/ui/Section'
import { companyApproach, companyHeroes } from '../data/company'

export function AboutUsPage() {
  return (
    <CompanyPageLayout hero={companyHeroes.about} title="About us">
      <Section id="company-approach" title="Our approach">
        <div className="fx-grid fx-three company-approach-grid">
          {companyApproach.map((item) => <CompanyCard key={item.art} {...item} />)}
        </div>
      </Section>
      <article className="fx-card company-information">
        <h2>Company information</h2>
        <p>Company and regulatory details will be confirmed before the website goes live.</p>
      </article>
    </CompanyPageLayout>
  )
}
