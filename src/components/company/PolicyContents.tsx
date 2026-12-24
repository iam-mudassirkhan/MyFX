import { policySectionId } from '../../data/legalDocuments'

export function PolicyContents({ headings }: { headings: string[] }) {
  return (
    <details className="agreement-contents">
      <summary>On this page</summary>
      <nav aria-label="On this page">
        <ol>
          {headings.map((heading, index) => (
            <li key={heading}>
              <a href={'#' + policySectionId(heading)}>
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{heading}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  )
}

export function PolicySectionHeading({ heading, index }: { heading: string; index: number }) {
  return (
    <h3>
      <span className="agreement-section-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      {heading}
    </h3>
  )
}
