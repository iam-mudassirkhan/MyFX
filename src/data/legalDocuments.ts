export const legalRegistrationReference = '2021-03041'

type LegalDocument = {
  slug: string
  art: string
  title: string
  summary: string
  sections: { heading: string; body: string }[]
}

// Editorial drafts. Company-specific terms require the owner's legal review before publication.
export const legalDocuments: LegalDocument[] = [
  {
    slug: 'terms-and-conditions', art: 'terms', title: 'Terms and Conditions', summary: 'Website use and account terms.',
    sections: [
      { heading: 'Using this website', body: 'This website provides information about Foxnance. Use it lawfully and do not interfere with its operation or attempt to access another person’s account.' },
      { heading: 'Accounts and services', body: 'Account eligibility, product availability and contractual terms must be confirmed in the applicable account agreement before any service is provided.' },
      { heading: 'Information and changes', body: 'Website content is general information. Final terms, the applicable law and the process for notifying clients of changes remain subject to approval.' },
    ],
  },
  {
    slug: 'privacy-policy', art: 'privacy', title: 'Privacy Policy', summary: 'How personal information may be handled.',
    sections: [
      { heading: 'Information collected', body: 'Depending on the services enabled, information may include contact details, identity verification records, account information and technical usage data.' },
      { heading: 'Purpose and sharing', body: 'Information may be needed to provide services, secure accounts and meet applicable obligations. The data controller, lawful bases and service providers must be confirmed before launch.' },
      { heading: 'Retention and choices', body: 'Retention periods, privacy contact details and applicable rights will be published after review. Visitors should avoid submitting sensitive information through the preview.' },
    ],
  },
  {
    slug: 'risk-disclosure', art: 'risk', title: 'Risk Disclosure', summary: 'Important information about trading risks.',
    sections: [
      { heading: 'Leveraged trading', body: 'Forex and CFD trading involves substantial risk. Leverage magnifies both gains and losses, and you may lose some or all of the funds committed to a trade.' },
      { heading: 'Market and execution risks', body: 'Prices can move rapidly. Market gaps, limited liquidity and execution delays may affect the price at which an order is filled.' },
      { heading: 'Independent assessment', body: 'Consider your experience, financial situation and ability to bear losses. Website information does not take account of your individual circumstances. Seek independent advice if needed.' },
    ],
  },
  {
    slug: 'kyc-aml-policy', art: 'aml-kyc', title: 'KYC & AML Policy', summary: 'Identity checks and financial crime prevention.',
    sections: [
      { heading: 'Identity verification', body: 'Where required, applicants may be asked for identity and address documents and information about the purpose of an account.' },
      { heading: 'Risk-based review', body: 'Additional information about the source of funds or account activity may be requested when a review identifies increased risk. The operational process remains subject to approval.' },
      { heading: 'Ongoing checks', body: 'Verification may need to be updated during the relationship. Applicable reporting procedures, retention periods and contact details will be confirmed before launch.' },
    ],
  },
  {
    slug: 'deposit-withdrawal-policy', art: 'deposit-withdrawal', title: 'Deposit and Withdrawal Policy', summary: 'Funding and withdrawal information.',
    sections: [
      { heading: 'Funding methods', body: 'Available payment methods, currencies, limits and any charges will be listed once the payment arrangements are confirmed.' },
      { heading: 'Withdrawal requests', body: 'Requests may require identity or payment ownership checks. Processing times and applicable restrictions will be confirmed before services launch.' },
    ],
  },
  {
    slug: 'client-agreement', art: 'client-agreement', title: 'Client Agreement', summary: 'The framework for a client relationship.',
    sections: [
      { heading: 'Agreement scope', body: 'The final agreement will identify the contracting entity, eligible services, responsibilities and the terms governing the relationship.' },
      { heading: 'Execution and complaints', body: 'Execution arrangements, complaint procedures and dispute resolution details will be supplied in the approved agreement before an account is opened.' },
    ],
  },
  {
    slug: 'restricted-jurisdictions', art: 'jurisdictions', title: 'Restricted Jurisdictions', summary: 'Service availability by location.',
    sections: [
      { heading: 'Availability', body: 'Availability depends on the applicable jurisdiction and the services offered. The approved list of excluded locations has not yet been provided.' },
      { heading: 'Before applying', body: 'Eligibility must be confirmed for the applicant’s country of residence before an account can be offered.' },
    ],
  },
  {
    slug: 'cookie-policy', art: 'cookies', title: 'Cookie Policy', summary: 'Cookies and similar technologies.',
    sections: [
      { heading: 'Website storage', body: 'Cookies and browser storage can support website functions. The final inventory of technologies, purposes and retention periods remains to be confirmed.' },
      { heading: 'Your choices', body: 'Browser settings can manage stored data. Any additional consent controls required for optional technologies will be specified before launch.' },
    ],
  },
]

export const legalDocumentPath = (slug: string) => `/company/legal-documents/${slug}`
