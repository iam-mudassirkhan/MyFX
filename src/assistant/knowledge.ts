import * as routes from '../routing'
import { companyQuestions } from '../data/company'
import { accounts, deposit, eligibility, leverage } from '../data/tradingAccounts'
import { tradingSpecifications, riskAwareness } from '../data/tradingConditions'
import { platformAccess } from '../data/tradingPlatforms'
import { partnershipIntroduction } from '../data/partnerships'
import { quizPath } from '../data/academyCourse'
import type { SupportCategory } from '../dashboard/clientWorkspace/model'

export const pages = {
  'Compare accounts': routes.compareAccountsPath, 'Trading conditions': routes.tradingConditionsPath,
  'Help Centre': routes.helpCenterPath, 'Contact us': routes.contactUsPath,
  'MetaTrader 5': routes.metatrader5Path, WebTrader: routes.webTraderPath,
  'IB & Partnerships': routes.partnershipsPath, Academy: routes.academyPath,
  'Trading basics': routes.tradingBasicsPath, Quiz: quizPath, 'About us': routes.aboutUsPath,
  'Legal documents': routes.legalDocumentsPath, Forex: routes.forexPath,
  'Precious metals': routes.preciousMetalsPath, Indices: routes.indicesPath, Commodities: routes.commoditiesPath,
  'Shares CFDs': routes.sharesCfdsPath, 'Crypto CFDs': routes.cryptoCfdsPath,
  Calculators: routes.tradingCalculatorsPath, 'Economic calendar': routes.economicCalendarPath,
  'Market news': routes.marketNewsPath, 'Trading tools': routes.toolsPath,
}
export type Page = keyof typeof pages
const help = (question: string) => companyQuestions.find(q => q.question === question)?.answer
const terms = 'Final eligibility and terms are subject to confirmation.'
const advertised = accounts.map(a => a.title + ' ' + deposit(a)).join(', ')
const maxima = new Set(accounts.map(a => a.maxLeverage))
const ceiling = maxima.size === 1 ? leverage(accounts[0]) : accounts.map(a => a.title + ' ' + leverage(a)).join(', ')
const preview = 'These are examples. Live trading is not connected.'
const contact = 'Contact us'
const centre = 'Help Centre'
const compare = 'Compare accounts'
const conditions = 'Trading conditions'

function entry(category: SupportCategory, question: string, phrases: string, keywords: string,
  answer: string, links: Page[], related: string[]) {
  return { category, question, alternatives: phrases.split('|'), keywords: keywords.split('|'), answer, links, related }
}

// Keys are durable topic IDs. Only these IDs and timestamps are needed to restore a turn.
export const topics = {
  start: entry('registration', 'Where should I start?', 'getting started|new to trading|new here', 'beginner|start here',
    'Explore Trading Basics in the Academy, then compare the account options. The dashboard demo lets you try the workflow with virtual funds.', ['Trading basics', compare], ['demo','open']),
  open: entry('registration', 'How do I open an account?', 'open trading account|create account|open live account|open account', 'open account|live account|create account',
    help('How do I open an account?') ?? 'Compare the account types before opening an account. Live registration is pending.', [compare], ['register','demo']),
  register: entry('registration', 'How do I register?', 'sign up|registration form|create profile|register account', 'signup|register|registration',
    'Choose Log in, then Sign up to view registration. Use sample details in the preview. This chat cannot create or activate an account.', [centre], ['open','kyc']),
  compare: entry('accounts', 'Which account types are available?', 'compare trading accounts|account types|compare accounts', 'compare|account types|fox start|fox edge|fox prime|fox raw',
    'Compare ' + accounts.map(a => a.title).join(', ') + ' by advertised minimum deposit and maximum leverage. ' + terms, [compare], ['minimum','leverage']),
  minimum: entry('accounts', 'What is the minimum deposit?', 'minimum funding|min deposit|how much to start|minimum deposit', 'minimum deposit|minimum amount|deposit requirement',
    'Advertised minimum deposits in USD are ' + advertised + '. ' + terms, [compare], ['deposit','compare']),
  demo: entry('accounts', 'Can I open a demo account?', 'practice account|virtual account|open demo account|open demo|demo account', 'demo|practice|virtual funds',
    'In the demo Client Dashboard, choose Trading Accounts → Open Demo Account. Choose an account type, platform and virtual balance, then review your selections. No real money is involved.', [compare], ['open','platforms']),
  funds: entry('funds', 'Where can I find deposits and withdrawals?', 'deposits and withdrawals|funding options', 'funds|funding',
    'In the Client Dashboard preview, open Funds. Choose Deposit to simulate adding money or Withdraw to review a withdrawal request. No payments are processed.', [centre], ['deposit','withdraw']),
  deposit: entry('funds', 'How do I deposit money?', 'add money|fund account|top up|make deposit', 'deposit|deposits|add funds',
    'In the demo, choose Funds → Deposit, select an eligible account and review the sample method and amount. Real funding is unavailable. Never enter banking credentials here.', [centre], ['minimum','depositIssue']),
  depositIssue: entry('funds', 'What if my deposit is missing?', 'help with my deposit|deposit not credited|deposit failed|pending deposit', 'missing deposit|deposit problem|deposit issue|deposit pending',
    'Check Funds → Transactions in the dashboard demo. For a follow-up, use Support there. I cannot see deposits or trace a payment. Keep banking details out of chat.', [centre, contact], ['history','ticket']),
  methods: entry('funds', 'Which payment methods are supported?', 'deposit methods|bank transfer|pay by card', 'payment methods|payment options|withdrawal methods',
    'The preview uses sample methods. Confirmed payment options and fees are unavailable. Do not send money using demo instructions.', [centre], ['deposit','withdraw']),
  withdraw: entry('funds', 'How can I withdraw money?', 'cash out|request withdrawal|withdraw funds', 'withdraw|withdrawal|withdrawals|payout',
    'In the dashboard demo, go to Funds → Withdraw. Review the account, destination and amount. This only simulates a request. I cannot release funds or check a balance.', [centre], ['timing','history']),
  timing: entry('funds', 'How long do withdrawals take?', 'withdrawal time|how long to withdraw|withdrawal pending|deposit time', 'processing time|pending withdrawal|withdrawal delay|withdrawal failed',
    'No confirmed processing time is available. Check the transaction history in the preview. I cannot check payment status or give a completion time.', [centre, contact], ['history','ticket']),
  history: entry('funds', 'Where is my transaction history?', 'payment history|track payment|transaction status', 'transactions|transaction history|payment status',
    'The Client Dashboard preview lists sample activity under Funds → Transactions. This chat has no access to private transactions.', [centre], ['ticket','funds']),
  transfer: entry('transfers', 'Can I transfer between accounts?', 'move money between accounts|internal transfer', 'transfer|transfers',
    'The dashboard demo has Funds → Internal Transfer. Review the source, destination and amount there. No real funds move.', [centre], ['history','funds']),
  kyc: entry('kyc', 'How do I verify my account?', 'verify my identity|kyc verification|verify account', 'kyc|verify|verification',
    'In the demo Client Dashboard, open KYC Verification. Review personal information, identity and address steps using fictional samples only. Never send documents in chat.', [centre], ['documents','kycStatus']),
  documents: entry('kyc', 'What documents are required?', 'proof of address|proof of identity|kyc documents', 'documents|passport|identity card|address proof',
    'The demo shows sample identity and address checks, such as a passport and a utility bill. Final requirements are unconfirmed. Do not share files or document numbers here.', [centre], ['kyc','kycStatus']),
  kycStatus: entry('kyc', 'How do I check verification status?', 'kyc pending|kyc rejected|am i verified', 'kyc status|verification status|verification pending',
    'Open KYC Verification in the dashboard demo to see the sample status and any request for more information. I cannot see or change your status.', [centre], ['kyc','ticket']),
  platforms: entry('platforms', 'What trading platforms are available?', 'mt5 and webtrader|trading platforms', 'platforms|platform',
    help('What trading platforms are available?') ?? 'Explore the platform previews. Live connections are pending.', ['MetaTrader 5','WebTrader'], ['mt5','web']),
  mt5: entry('platforms', 'How do I download MT5?', 'download metatrader|meta trader 5|install mt5', 'mt5|metatrader|metatrader5',
    'The MetaTrader 5 page introduces desktop and mobile charting. ' + platformAccess.description, ['MetaTrader 5'], ['web','technical']),
  web: entry('platforms', 'Do you support WebTrader?', 'web trader|browser trading|trade in browser', 'webtrader|web platform',
    'WebTrader is the planned browser platform for desktop and mobile. You can view its features, but trading access is pending integration.', ['WebTrader'], ['mt5','technical']),
  markets: entry('platforms', 'Which markets can I explore?', 'markets and instruments|what can i trade', 'markets|instruments|asset classes',
    'Explore Forex, precious metals, indices, commodities, shares CFDs and crypto CFDs. ' + preview, [], ['forex','metals','indices','commodities','shares','crypto']),
  forex: entry('platforms', 'Which currency pairs are shown?', 'forex pairs|fx trading', 'forex|currency pairs|eurusd|eur usd|gbpusd|usdjpy',
    'Forex shows EUR/USD, GBP/USD and USD/JPY, with an illustrative EUR/USD chart. ' + preview, ['Forex'], ['markets','conditions']),
  metals: entry('platforms', 'Can I trade gold?', 'precious metals|trade silver', 'gold|silver|metals|xauusd|xagusd|xau usd',
    'The Precious Metals page shows gold (XAU/USD) and silver (XAG/USD). ' + preview, ['Precious metals'], ['markets','conditions']),
  indices: entry('platforms', 'Which indices are shown?', 'stock indices|index trading', 'indices|indexes|nas100|us500|ger40',
    'The Indices page shows US 500, NAS 100 and GER 40. ' + preview, ['Indices'], ['markets','conditions']),
  commodities: entry('platforms', 'Can I explore oil and gas?', 'natural gas|crude oil', 'commodities|commodity|oil|wti|brent',
    'Commodities covers WTI, Brent and natural gas, with a sample WTI chart. ' + preview, ['Commodities'], ['markets','conditions']),
  shares: entry('platforms', 'Which shares CFDs are shown?', 'share cfds|stock cfds', 'shares|stocks|apple|tesla|microsoft',
    'Shares CFDs shows Apple, Microsoft and Tesla with an illustrative Apple chart. ' + preview, ['Shares CFDs'], ['markets','conditions']),
  crypto: entry('platforms', 'Do you offer crypto CFDs?', 'crypto trading|cryptocurrency cfds', 'crypto|bitcoin|ethereum|btc|eth|cryptocurrency',
    'The Crypto CFDs page shows BTC/USD and ETH/USD. ' + preview, ['Crypto CFDs'], ['markets','conditions']),
  conditions: entry('accounts', 'Where are the trading conditions?', 'trading terms|contract specifications', 'conditions|contract sizes|execution|margin call|stop out|trading hours',
    'Trading Conditions lists ' + tradingSpecifications.map(s => s.name.toLowerCase()).join(', ') + '. Final specifications are pending.', [conditions], ['fees','leverage']),
  leverage: entry('accounts', 'What is your leverage?', 'maximum leverage|leverage limit', 'leverage|leveraging',
    'Advertised maximum leverage on the comparison page is ' + ceiling.toLowerCase() + '. ' + eligibility + ' ' + riskAwareness.description, [compare,conditions], ['fees','risk']),
  fees: entry('accounts', 'What are the spreads and commissions?', 'swap charges|trading fees|commission rates', 'spread|spreads|commission|commissions|swap|fees',
    'Spreads, commissions and swap charges are pending confirmation. No final price schedule is available in this preview.', [conditions], ['compare','risk']),
  risk: entry('general', 'Where can I read about trading risk?', 'risk disclosure|risks of trading', 'risk|risks',
    riskAwareness.description + ' Review the risk disclosure in Legal documents. This assistant cannot offer investment advice.', ['Legal documents'], ['conditions','academy']),
  partner: entry('partner', 'How can I become an IB partner?', 'introducing broker|become partner|ib partner', 'ib|partner|partnership|partnerships',
    help('How do I become a partner?') ?? partnershipIntroduction.description, ['IB & Partnerships'], ['affiliate','partnerTerms']),
  affiliate: entry('partner', 'What is the affiliate program?', 'affiliate marketing|referral program', 'affiliate|affiliates|referrals',
    'The affiliate preview describes digital marketing referrals. Introducing Brokers focus on trader relationships. Registration is pending.', ['IB & Partnerships'], ['partnerTerms','partner']),
  partnerTerms: entry('partner', 'How are IB commissions set?', 'ib commission|partner payouts|affiliate commission', 'partner terms|partner commission|ib rates',
    partnershipIntroduction.pending, ['IB & Partnerships'], ['partner','affiliate']),
  academy: entry('general', 'What is Foxnance Academy?', 'learn trading|trading education', 'academy|lessons|education|course',
    'Explore Trading Basics, work through lessons and try the quiz to check your understanding.', ['Academy','Trading basics'], ['quiz','tools']),
  quiz: entry('general', 'Where is the trading quiz?', 'test knowledge|practice quiz', 'quiz|quizzes',
    'Review Trading Basics first, then open the Academy quiz to check what you learned.', ['Trading basics','Quiz'], ['academy']),
  tools: entry('general', 'What tools are available?', 'trading tools|market analysis', 'tools|resources',
    'Explore trading calculators, the economic calendar and market news from Tools & Resources.', ['Trading tools'], ['calculator','calendar','news']),
  calculator: entry('general', 'Which calculators can I use?', 'pip value|position size|margin calculator', 'calculator|calculators|calculate',
    'The tools include profit and loss, pip value, position size and margin estimates. Results depend on your inputs and are illustrative.', ['Calculators'], ['tools','risk']),
  calendar: entry('general', 'Where is the economic calendar?', 'economic events|upcoming events', 'calendar',
    'Open the Economic Calendar to explore market events. Check the page for data availability.', ['Economic calendar'], ['news']),
  news: entry('general', 'Where can I find market news?', 'market insights|latest news', 'news|headlines',
    'Market News & Analysis is in Tools & Resources. Check the page for available updates.', ['Market news'], ['calendar']),
  password: entry('security', 'I forgot my password.', 'reset password|forgotten password|lost password', 'password|passwords',
    'Password recovery is unavailable in this preview. Check the Help Centre for account access guidance. Never send a password or verification code in chat.', [centre,contact], ['technical']),
  technical: entry('technical', 'What if I cannot sign in?', 'cannot login|cannot log in|login problem|sign in|not working', 'login|technical|error|log in',
    'Check the sign-in address and any message on the login form. Demo access needs an assigned demo profile. If the issue continues, describe the error without credentials.', [centre,contact], ['password','ticket']),
  ticket: entry('technical', 'Where can I open a support ticket?', 'ticket history|reply to ticket', 'ticket|tickets',
    'Use Support in the demo Client Dashboard to create a ticket, see its history or reply to an open ticket. Chat requests are separate.', [centre], ['contact']),
  company: entry('general', 'What is Foxnance?', 'about foxnance|who are you', 'company|about us',
    'The Foxnance website introduces markets, account options, trading platforms and education. Visit About Us for the brand overview.', ['About us'], ['markets','legal']),
  legal: entry('general', 'Where are the legal documents?', 'privacy policy|terms and conditions|risk policy', 'legal|policies|privacy',
    'Legal documents lists preview policies and disclosures. Final client approval is pending.', ['Legal documents'], ['regulation','risk']),
  regulation: entry('general', 'Is Foxnance regulated?', 'who regulates foxnance|broker license', 'regulation|regulated|licence|license|regulator',
    'I have no confirmed regulatory or licensing information. Check the official disclosures before relying on any claims.', ['Legal documents',contact], ['legal']),
  contact: entry('general', 'How do I contact support?', 'contact support|customer support|contact details|office address|support hours', 'contact|email|phone|address|support',
    'Contact Us shows enquiry topics and a preview form. Delivery, official contact details and support hours are unconfirmed. The Help Centre has self-service answers.', [contact,centre], ['help','ticket']),
  help: entry('general', 'Where is the Help Centre?', 'help center|help centre|frequently asked questions', 'faq|faqs|help centre|help center',
    'The Help Centre covers opening accounts, deposits, trading platforms, partnerships and legal information.', [centre], ['contact','open']),
}
export type Topic = keyof typeof topics
export const topicIds = Object.keys(topics) as Topic[]
export const isTopic = (id: string): id is Topic => Object.hasOwn(topics, id)
