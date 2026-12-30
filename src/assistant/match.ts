import { topicIds, topics, type Page, type Topic } from './knowledge'

export const prompts = {
  unknown: { answer: "I'm not sure I have the right information for that. Would you like to speak with a support agent?", links: ['Help Centre'], related: [] },
  accountChoice: { answer: 'Would you like to open an account, compare types or verify an existing account?', links: [], related: ['open','compare','kyc'] },
  advice: { answer: 'I can explain the website and general risks. I cannot recommend trades, give signals or promise profits.', links: ['Legal documents'], related: ['risk','academy'] },
  private: { answer: 'I cannot see private account details, balances or transaction status. Use your own dashboard for account information.', links: ['Help Centre'], related: ['history','ticket'] },
  clarify: { answer: 'Which topic would you like to explore first?', links: [], related: [] },
  hello: { answer: 'Hello! What would you like to explore?', links: [], related: ['start','markets','contact'] },
} satisfies Record<string, { answer: string; links: Page[]; related: Topic[] }>
export type Reply = Topic | keyof typeof prompts
export type Match = { id: Reply; choices?: Topic[] }

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/)
const index = topicIds.map(id => ({
  id, question: words(topics[id].question).join(' '),
  phrases: [...topics[id].alternatives, ...topics[id].keywords].map(words),
}))

// One edit or adjacent transposition. Short symbols must be exact.
function close(a: string, b: string) {
  if (Math.min(a.length,b.length) < 4 || (a.length === 4 && b.length === 4) || Math.abs(a.length-b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length) return a.slice(i + Number(a.length > b.length)) === b.slice(i + Number(b.length > a.length))
  return a.slice(i+1) === b.slice(i+1) ||
    (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2))
}

export function match(text: string): Match | 'agent' {
  const tokens = words(text)
  const line = tokens.join(' ')
  if (/\b(agent|human|representative|real person|live chat|live support|speak to someone|talk to someone|speak with someone|talk with someone|customer service)\b/.test(line)
    || tokens.some(w => close(w,'agent') || close(w,'human'))) return 'agent'
  if (/\b(signals?|recommend\w*|advice|invest in|buy|sell|should i trade|best trade|guaranteed?|profits?|predict\w*|what should i|which should i)\b/.test(line)) return { id: 'advice' }
  if (/\b(my balance|my funds|my equity|my account number|my transactions|check my deposit|check my withdrawal)\b/.test(line)) return { id: 'private' }
  if (line === 'help') return { id: 'help' }
  if (/^(hi|hello|hey|salam)( foxnance)?$/.test(line)) return { id: 'hello' }
  if (/\b(how long|delay|pending|processing time)\b/.test(line) && /\b(withdraw\w*|payouts?)\b/.test(line)) return { id: 'timing' }
  if (/\b(payment|deposit|withdrawal) (fees?|charges?)\b/.test(line)) return { id: 'methods' }
  const scores = index.map(({ id, question, phrases }) => {
    if (line === question) return { id, score: 100 }
    let score = 0
    for (const phrase of phrases) {
      let exact = 0
      let near = 0
      for (const w of phrase) {
        if (tokens.includes(w)) exact++
        else if (tokens.some(t => close(t,w))) near++
      }
      if (exact + near === phrase.length && near <= 1) {
        score = Math.max(score, exact * 4 + near * 3 + Number(phrase.join(' ') === line))
      }
    }
    return { id, score }
  }).sort((a,b) => b.score - a.score)
  const best = scores[0]
  if (!best.score) return { id: tokens.some(w => /^accounts?$/.test(w)) ? 'accountChoice' : 'unknown' }
  const ties = scores.filter(s => s.score === best.score).map(s => s.id)
  return ties.length > 1 ? { id: 'clarify', choices: ties.slice(0,3) } : { id: best.id }
}
