import { CompanyPageLayout } from '../components/company/CompanyPageLayout'
import { CompanyCard } from '../components/company/CompanyCard'
import { Section } from '../components/ui/Section'
import { companyApproach, companyHeroes } from '../data/company'
import { useCmsContent } from '../content/publicCms'

export function AboutUsPage() {
  const content=useCmsContent('about')
  return (
    <CompanyPageLayout hero={{...companyHeroes.about,description:content.description}} title="About us">
      <Section id="about-foxnance" title="About Foxnance">
        <p className="about-introduction">{content.introduction}</p>
      </Section>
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
