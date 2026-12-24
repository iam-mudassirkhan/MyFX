import { restrictedCountries, restrictedRegions } from './restrictedCountries'

type PrivacySection = {
  heading: string
  paragraphs: string[]
  lists?: { items: string[]; after?: string }[]
}

export const privacyIntroduction = [
  'Foxnance is dedicated to safeguarding your privacy and the security of your personal information. This Privacy Policy outlines our practices regarding the collection, use, and protection of your data when you engage with our financial instruments trading services.',
  'By using our platform, you willingly agree to the practices detailed below.',
]

export const privacySections: PrivacySection[] = [
  {
    heading: '1. Collection and Use of Personal Information',
    paragraphs: ['We collect personal information, including your name, contact details, and financial data, exclusively to deliver our services and to fulfill legal obligations. Foxnance employs stringent measures to protect your information from unauthorized access or disclosure. Your data will not be shared with third parties unless required by law or with your explicit consent.'],
  },
  {
    heading: '2. Cookies and Similar Technologies',
    paragraphs: ['We may utilize cookies and similar technologies to enhance your browsing experience and gather statistical information about our website’s usage. Please note that these technologies do not capture personally identifiable information.'],
  },
  {
    heading: '3. User Rights',
    paragraphs: ['We may utilize cookies and similar technologies to enhance your browsing experience and gather statistical information about our website’s usage. Please note that these technologies do not capture personally identifiable information.'],
  },
  {
    heading: '4. Data Retention',
    paragraphs: ['We retain your data only for as long as necessary to fulfill our obligations or as required by law. The exact duration for which user data will be retained will be specified in our data retention policy.'],
  },
  {
    heading: '5. Trading Risks Disclaimer',
    paragraphs: ['It’s important to understand that financial instruments trading carries risks, and past performance is not indicative of future results. Our services are intended for informational purposes only; we do not provide financial or investment advice. By using our platform, you acknowledge and accept the inherent risks associated with financial instruments trading.'],
  },
  {
    heading: '6. Disclaimer on Information Accuracy',
    paragraphs: ['The information provided on the Foxnance website and platform is intended for general informational purposes only. We make diligent efforts to ensure the accuracy and timeliness of the content; however, we do not guarantee its completeness or reliability.'],
  },
  {
    heading: '7. Continuous Availability Disclaimer',
    paragraphs: ['We reserve the right to modify or update the content on our platform at any time without prior notice. While we strive to provide accurate and up-to-date information, we cannot guarantee its continuous availability or uninterrupted operation.'],
  },
  {
    heading: '8. Restricted Countries',
    paragraphs: ['Foxnance strictly adheres to international regulations and policies, including those related to anti-money laundering and the financing of terrorism (ML/FT). To maintain a secure and compliant trading environment, we do not offer our services to residents of certain countries designated as restricted or sanctioned jurisdictions. The following is a list of countries to which we do not provide services:'],
    lists: [
      {
        items: restrictedRegions,
        after: 'Additionally, we do not offer accounts to residents of countries that have ongoing and substantial ML/FT risks, which pose a threat to the international financial system:',
      },
      {
        items: restrictedCountries,
      },
    ],
  },
]

export const privacyContact = {
  heading: 'Contact Information',
  introduction: 'For any questions or concerns regarding our privacy practices, you can reach us at:',
  details: [
    { label: 'Email', value: 'support@foxnance.com' },
    { label: 'Phone', value: '+1-234-567-8912' },
    { label: 'Physical Address', value: 'Will be added.' },
  ],
}
