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
      { heading: 'Depositing funds', body: 'Funding options, supported currencies, minimum amounts and any applicable charges will be provided when payment arrangements are confirmed. Check the details for your selected method before submitting a deposit. Foxnance’s KYC & AML Policy states that cash is not accepted or paid out.' },
      { heading: 'Verification', body: 'Identity and payment ownership checks may be required before funds can be credited or paid out. You may be asked to provide supporting documents under the KYC & AML Policy.' },
      { heading: 'Requesting a withdrawal', body: 'Confirm your account and payout details before submitting a request. Available methods, limits and expected processing times depend on the payment arrangements and checks applicable to your request. These details remain subject to confirmation.' },
      { heading: 'Trading volume requirements', body: 'The Terms and Conditions describe withdrawal eligibility by deposited amount and count closed trades only. The examples in those terms are 0.25 lot for a $100 deposit and 1.00 lot for a $1,000 deposit. Review the full terms before requesting a withdrawal. The applicable requirements and their legal permissibility must be confirmed before launch.' },
      { heading: 'Review and delays', body: 'The Terms and Conditions describe circumstances in which a request may be delayed, rejected or adjusted when the stated trading volume has not been completed. Verification or payment processing may also require additional information. Contact support if you need clarification about a request.' },
      { heading: 'Bonus credit', body: 'The Terms and Conditions describe promotional and bonus credit as non-withdrawable trading credit. Any applicable bonus conditions should be reviewed separately from deposited funds.' },
      { heading: 'Contact', body: 'For questions about funding or withdrawals, contact support@foxnance.com.' },
    ],
  },
  {
    slug: 'client-agreement', art: 'client-agreement', title: 'Client Agreement', summary: 'The framework for a client relationship.',
    sections: [
      { heading: 'Scope of the agreement', body: 'This agreement is intended to describe the relationship between Foxnance and a client using its trading services. The contracting legal entity, governing law and applicable service terms must be confirmed in the approved agreement before an account is opened.' },
      { heading: 'Account eligibility and verification', body: 'Account availability depends on eligibility, residence and verification. Applicants may be asked to provide identity, address and other information under the KYC & AML Policy. Review the Restricted Jurisdictions page for the published service restrictions.' },
      { heading: 'Services and trading risks', body: 'The website describes forex and CFD products. Availability and specifications depend on the applicable account and instrument terms. Leveraged trading involves substantial risk and can magnify losses. Read the Risk Disclosure and assess your circumstances before trading.' },
      { heading: 'Client responsibilities', body: 'Provide accurate information when applying, keep your account access details secure and notify support if you suspect unauthorized access. Review the Terms and Conditions, including the provisions on prohibited trading practices and bonus credit.' },
      { heading: 'Orders and execution', body: 'Order handling, execution arrangements and instrument specifications must be set out in the approved trading terms. Market movements can affect execution prices, and a stop order may not execute at the requested price.' },
      { heading: 'Costs and funding', body: 'Review the applicable spreads, swaps and other disclosed costs before trading. Funding and withdrawal arrangements are described in the Deposit and Withdrawal Policy. Unconfirmed account specifications should not be treated as final.' },
      { heading: 'Personal information', body: 'The Privacy Policy explains how personal information is handled. The KYC & AML Policy describes verification and monitoring practices.' },
      { heading: 'Complaints and disputes', body: 'Contact support@foxnance.com with questions or complaints. The approved agreement must specify the complaints process, applicable time limits and dispute resolution arrangements.' },
      { heading: 'Changes and termination', body: 'The final agreement will specify how changes are communicated and how either party may end the relationship. Review the applicable terms before accepting them.' },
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

export function policySectionId(heading: string) {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
