import { CompanyPageLayout } from '../components/company/CompanyPageLayout'
import { Section } from '../components/ui/Section'
import { SiteLink } from '../components/ui/SiteLink'
import { companyHeroes, companyQuestions } from '../data/company'

export function HelpCenterPage() {
  return (
    <CompanyPageLayout hero={companyHeroes.help} title="Help center">
      <Section id="frequently-asked-questions" title="Frequently asked questions">
        <div className="company-faq-list">
          {companyQuestions.map((item) => (
            <details className="fx-card company-faq" key={item.question}>
              <summary>{item.question}</summary>
              <div className="company-faq-answer">
                <p>{item.answer}</p>
                {item.links && <div className="company-faq-links">
                  {item.links.map((link) => <SiteLink key={link.href} href={link.href}>{link.label}</SiteLink>)}
                </div>}
              </div>
            </details>
          ))}
        </div>
      </Section>
    </CompanyPageLayout>
  )
}
