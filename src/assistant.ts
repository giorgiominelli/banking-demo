import type { NavItem } from './components/Sidebar'

export type FlowId = 'transfer' | 'f24' | 'pagopa'
export type Intent = { section?: NavItem; flow?: FlowId; reply: string }

export const SUGGESTIONS = ['Make a transfer', 'Fill an F24', 'Pay a PagoPA notice']

type Rule = { re: RegExp; section: NavItem; flow?: FlowId; reply: string }

// Mock assistant: plain keyword rules, no AI service is called. The first matching rule wins, so the specific ones come first.
const RULES: Rule[] = [
  { re: /pagopa|avviso|notice/, section: 'Payments', flow: 'pagopa', reply: 'Sure, let’s pay a PagoPA notice. I opened Payments on the PagoPA tab: enter the notice code and the creditor’s fiscal code.' },
  { re: /f24|tribut|tax payment/, section: 'Payments', flow: 'f24', reply: 'Let’s fill your F24. I opened Payments on the F24 tab: add the codici tributo, the periodo and the amounts.' },
  { re: /virtual iban|vibans?/, section: 'Virtual IBANs', reply: 'I opened Virtual IBANs: you can create a new one at the bottom of the page.' },
  { re: /\bcards?\b|\bcarta\b|\bcarte\b/, section: 'Cards', reply: 'I opened Cards: you can request a new physical or virtual card at the bottom of the page.' },
  { re: /transfer|bonifico|send money|wire|sepa|make a payment/, section: 'Payments', flow: 'transfer', reply: 'Ok, a new transfer. I opened Payments on the transfer tab: add the beneficiary IBAN and the amount.' },
  { re: /invoice|fattur|sdi/, section: 'Invoices (SDI)', reply: 'I opened Invoices (SDI): issued and received e-invoices with their payment status.' },
  { re: /forecast|cash ?flow|liquidity/, section: 'Cash flow', reply: 'I opened Cash flow: the 13-week liquidity forecast, expected and prudent.' },
  { re: /accountant|commercialista|export|csv/, section: 'Accountant', reply: 'I opened Accountant: the read-only shared view and the CSV export package.' },
  { re: /receivable|income|get paid|customer/, section: 'Income', reply: 'I opened Income: invoices to collect, grouped by status.' },
  { re: /expense|supplier|payable|bill/, section: 'Expenses', reply: 'I opened Expenses: supplier invoices, recurring costs and F24 deadlines.' },
  { re: /transaction|movement|reconcil/, section: 'Transactions', reply: 'I opened Transactions: search, filter and reconcile your movements.' },
  { re: /setting|user|role|notification|kyb|aml/, section: 'Settings', reply: 'I opened Settings: profile, users and roles, accounts and notifications.' },
]

export function interpret(text: string): Intent {
  const t = text.trim().toLowerCase()
  if (!t) return { reply: 'Type a request first, or pick one of the suggestions.' }
  const rule = RULES.find((r) => r.re.test(t))
  if (rule) return { section: rule.section, flow: rule.flow, reply: rule.reply }
  const shown = text.trim().length > 40 ? `${text.trim().slice(0, 40)}…` : text.trim()
  return { reply: `I’m a demo assistant and I didn’t understand “${shown}”. Try “Make a transfer” or “Fill an F24”.` }
}
