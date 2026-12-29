import { companyQuestions } from '../../data/company'
import type { SupportCategory } from './model'

// Reuse the public Help Centre answers. IDs remain stable if the public list is reordered.
const mappings: Record<string, { id: string; categories: SupportCategory[] }> = {
  'How do I open an account?': { id: 'open-account', categories: ['registration', 'accounts', 'kyc'] },
  'What is the minimum deposit?': { id: 'minimum-deposit', categories: ['accounts', 'funds'] },
  'What trading platforms are available?': { id: 'platforms', categories: ['platforms', 'technical'] },
  'How do I become a partner?': { id: 'partner', categories: ['partner'] },
  'Where can I find the legal documents?': { id: 'legal', categories: ['general'] },
}
export const helpArticles = companyQuestions.flatMap(q => mappings[q.question] ? [{ ...q, ...mappings[q.question] }] : [])
