import { contactUsPath, helpCenterPath, legalDocumentsPath, metatrader5Path, partnershipsPath, webTraderPath } from '../routing'

type CompanyHero = {
  name: string
  heading: string
  breadcrumb: string
  description: string
  art: string
  alt: string
  action?: { label: string; href: string }
}

export const companyHeroes = {
  about: {
    name: 'Beyond boundaries.',
    heading: 'Beyond expectations.',
    breadcrumb: 'Company',
    description: 'Discover our approach to global markets.',
    art: 'about-hero',
    alt: 'Polished metallic globe on a circular stand',
    action: { label: 'Contact Foxnance', href: contactUsPath },
  },
  contact: {
    name: 'Let’s connect.',
    heading: 'We are here to help.',
    breadcrumb: 'Contact',
    description: 'Official contact details will be confirmed before launch.',
    art: 'contact-hero',
    alt: 'Black titanium envelope with a silver outline',
    action: { label: 'Contact us', href: '#contact-form' },
  },
  help: {
    name: 'How can',
    heading: 'we help?',
    breadcrumb: 'Company',
    description: 'Find information and contact our support team.',
    art: 'help-hero',
    alt: 'Silver question mark on a black metallic medallion',
    action: { label: 'Contact us', href: contactUsPath },
  },
  legal: {
    name: 'Transparency and',
    heading: 'legal information.',
    breadcrumb: 'Legal documents',
    description: 'Company and regulatory information will be confirmed before launch.',
    art: 'legal-hero',
    alt: 'Black and silver legal volumes with a section symbol',
  },
} satisfies Record<string, CompanyHero>

export const companyApproach = [
  { title: 'Our vision', description: 'A distinctive trading brand.', art: 'vision' },
  { title: 'Our mission', description: 'Markets, technology and education.', art: 'mission' },
  { title: 'Our values', description: 'Clarity and considered information.', art: 'values' },
]

export const companyPolicies = [
  { title: 'Terms and Conditions', art: 'terms' },
  { title: 'Privacy Policy', art: 'privacy' },
  { title: 'Risk Disclosure', art: 'risk' },
  { title: 'AML & KYC Policy', art: 'aml-kyc' },
  { title: 'Deposit and Withdrawal Policy', art: 'deposit-withdrawal' },
  { title: 'Client Agreement', art: 'client-agreement' },
  { title: 'Restricted Jurisdictions', art: 'jurisdictions' },
  { title: 'Cookie Policy', art: 'cookies' },
]

export const companyQuestions = [
  {
    question: 'How do I open an account?',
    answer: 'Use Open Account to review the account options. Registration will be available when account opening is connected.',
  },
  {
    question: 'What is the minimum deposit?',
    answer: 'The advertised minimum deposits are $10 for Fox Start, $100 for Fox Edge, $500 for Fox Prime and $2,000 for Fox Raw. Eligibility and terms are subject to confirmation.',
  },
  {
    question: 'What trading platforms are available?',
    answer: 'Explore MetaTrader 5 and Foxnance WebTrader for platform information. Trading connectivity is not enabled in this preview.',
    links: [{ label: 'MetaTrader 5', href: metatrader5Path }, { label: 'WebTrader', href: webTraderPath }],
  },
  {
    question: 'How do I become a partner?',
    answer: 'Visit IB & Partnerships for information about the introducing broker and affiliate programs.',
    links: [{ label: 'IB & Partnerships', href: partnershipsPath }],
  },
  {
    question: 'Where can I find the legal documents?',
    answer: 'The Legal documents page lists the planned policies. Final client-approved documents will be published when available.',
    links: [{ label: 'Legal documents', href: legalDocumentsPath }],
  },
]

export const contactTopics = [
  { label: 'General enquiries', href: '#contact-form' },
  { label: 'Trading accounts', href: '/#accounts' },
  { label: 'Partnership opportunities', href: partnershipsPath },
  { label: 'Client support', href: helpCenterPath },
]
