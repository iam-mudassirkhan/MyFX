import { SiteLink } from '../ui/SiteLink'
import { legalDocuments, legalDocumentPath, policySectionId } from '../../data/legalDocuments'
import { PolicyContents, PolicySectionHeading } from './PolicyContents'

type PolicySection = { heading: string; body: string }

export function AgreementPolicyContent({ sections, relatedSlugs }: {
  sections: PolicySection[]
  relatedSlugs: string[]
}) {
  return (
    <div className="policy-draft-copy agreement-reading">
      <PolicyContents headings={sections.map(({ heading }) => heading)} />
      {sections.map(({ heading, body }, index) => (
        <section key={heading} id={policySectionId(heading)}>
          <PolicySectionHeading heading={heading} index={index} />
          <p>{body}</p>
        </section>
      ))}
      <nav className="related-policies" aria-label="Related policies">
        <h3>Related policies</h3>
        <div>
          {relatedSlugs.map((slug) => {
            const related = legalDocuments.find((item) => item.slug === slug)
            return related && <SiteLink key={slug} href={legalDocumentPath(slug)}>{related.title}</SiteLink>
          })}
        </div>
      </nav>
    </div>
  )
}
