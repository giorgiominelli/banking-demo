// Fully synthetic seed data: fictional company, people and IBANs. No real data.
export const company = {
  name: 'Officina Verde S.r.l.',
  accountLabel: 'Main account',
  iban: 'IT00 X000 0000 0000 0000 0000 000', // fictional, invalid checksum on purpose
}

export type ReconStatus = 'reconciled' | 'to_reconcile' | 'exception'

export type Suggestion = {
  invoice: string // SDI invoice number
  party: string
  invoiceAmount: number // EUR, always positive
  confidence: number // percent
  reason: string
}

export type Tx = {
  id: string
  date: string // ISO yyyy-mm-dd
  description: string
  counterparty: string
  category: string
  amount: number // EUR, positive = in, negative = out
  status: ReconStatus
  suggestion?: Suggestion // only while status === 'exception'
  matchedInvoice?: string // set when an exception match is accepted
  virtualIban?: string // id of the virtual IBAN the payment was received on (incoming movements only)
  reference?: string // payment reference, set on movements created from the Payments view
}

// Sorted by date, newest first.
export const transactions: Tx[] = [
  { id: 't11', virtualIban: 'vi5', date: '2026-12-30', description: 'Bonifico – unclear reference', counterparty: 'Gialli Impianti S.r.l.', category: 'Customer payment', amount: 1830, status: 'exception',
    suggestion: { invoice: '2026/116', party: 'Gialli Impianti S.r.l.', invoiceAmount: 1830, confidence: 92, reason: 'Same customer and exact amount' } },
  { id: 't01', virtualIban: 'vi1', date: '2026-12-29', description: 'Invoice 2026/114', counterparty: 'Rossi Forniture S.n.c.', category: 'Customer payment', amount: 4200, status: 'reconciled', matchedInvoice: '2026/114' },
  { id: 't02', date: '2026-12-28', description: 'Office rent December', counterparty: 'Immobiliare Fittizia S.r.l.', category: 'Rent', amount: -1800, status: 'reconciled', matchedInvoice: 'IF-2026/12' },
  { id: 't12', virtualIban: 'vi3', date: '2026-12-27', description: 'Bonifico ref. INV 2026/110', counterparty: 'Verdi & Figli S.r.l.', category: 'Customer payment', amount: 1500, status: 'exception',
    suggestion: { invoice: '2026/110', party: 'Verdi & Figli S.r.l.', invoiceAmount: 1650, confidence: 68, reason: 'Customer and reference match; paid € 150,00 less than invoiced' } },
  { id: 't03', date: '2026-12-24', description: 'F24 – VAT Q4', counterparty: 'Agenzia Entrate (demo)', category: 'Taxes', amount: -2350.4, status: 'reconciled' },
  { id: 't13', date: '2026-12-23', description: 'SDD debit – energy', counterparty: 'Energia Demo S.p.A.', category: 'Utilities', amount: -420.75, status: 'exception',
    suggestion: { invoice: 'EN-2026/0841', party: 'Energia Demo S.p.A.', invoiceAmount: 420.57, confidence: 74, reason: 'Supplier match; amounts differ by € 0,18' } },
  { id: 't04', virtualIban: 'vi2', date: '2026-12-22', description: 'Invoice 2026/112', counterparty: 'Bianchi Servizi S.p.A.', category: 'Customer payment', amount: 7600, status: 'reconciled', matchedInvoice: '2026/112' },
  { id: 't05', date: '2026-12-19', description: 'Cloud hosting', counterparty: 'Nuvola Demo Ltd', category: 'Software', amount: -249.9, status: 'to_reconcile' },
  { id: 't06', date: '2026-12-16', description: 'PagoPA notice 0100 0000 0000 0001', counterparty: 'Comune di Esempio', category: 'Taxes', amount: -312, status: 'reconciled' },
  { id: 't14', virtualIban: 'vi1', date: '2026-12-15', description: 'Invoice 2026/107', counterparty: 'Rossi Forniture S.n.c.', category: 'Customer payment', amount: 2400, status: 'to_reconcile' },
  { id: 't07', date: '2026-12-12', description: 'Payroll December', counterparty: 'Staff payroll', category: 'Payroll', amount: -5400, status: 'reconciled' },
  { id: 't15', date: '2026-12-10', description: 'Insurance premium', counterparty: 'Assicurazioni Fittizie S.p.A.', category: 'Insurance', amount: -640, status: 'reconciled', matchedInvoice: 'AF-2026/778' },
  { id: 't08', virtualIban: 'vi3', date: '2026-12-09', description: 'Invoice 2026/109', counterparty: 'Verdi & Figli S.r.l.', category: 'Customer payment', amount: 3150, status: 'reconciled', matchedInvoice: '2026/109' },
  { id: 't09', date: '2026-12-05', description: 'Card purchase – stationery', counterparty: 'Cartoleria Demo', category: 'Office', amount: -86.5, status: 'to_reconcile' },
  { id: 't16', date: '2026-12-03', description: 'Card purchase – train tickets', counterparty: 'Ferrovie Demo', category: 'Travel', amount: -118, status: 'to_reconcile' },
  { id: 't10', virtualIban: 'vi4', date: '2026-12-02', description: 'Invoice 2026/105', counterparty: 'Neri Consulting S.r.l.', category: 'Customer payment', amount: 2900, status: 'reconciled', matchedInvoice: '2026/105' },
  { id: 't17', date: '2026-12-01', description: 'Bank fees November', counterparty: 'Banking Demo', category: 'Bank fees', amount: -14.5, status: 'reconciled' },
]

export const openingBalanceDec1 = 31250

// Fixed "today" so the demo is deterministic (overdue days, payment dates): Monday 4 January 2027.
// Nothing has been booked yet in January, so the latest movements are the ones of December 2026.
export const TODAY = '2027-01-04'

export type SdiStatus = 'sent' | 'delivered' | 'rejected'

export type Invoice = {
  id: string
  number: string
  direction: 'issued' | 'received'
  counterparty: string
  description: string
  category?: string // expense category, set on received invoices
  issueDate: string
  dueDate: string
  amount: number // gross, EUR
  vatRate: number // percent
  sdiStatus: SdiStatus
  sdiId: string // synthetic "identificativo SdI"
  sdiDate: string
  rejectionReason?: string
}

// Payment status is NOT stored: it is derived from the bank movements whose
// matchedInvoice equals the invoice number (see src/invoices.ts).
// Sorted by issue date, newest first.
export const invoices: Invoice[] = [
  { id: 'i10', number: '2026/120', direction: 'issued', counterparty: 'Bianchi Servizi S.p.A.', description: 'Annual support contract', issueDate: '2027-01-04', dueDate: '2027-03-02', amount: 9600, vatRate: 22, sdiStatus: 'sent', sdiId: '9100000120', sdiDate: '2027-01-04' },
  { id: 'i11', number: '2026/119', direction: 'issued', counterparty: 'Rossi Forniture S.n.c.', description: 'Hardware supply', issueDate: '2026-12-31', dueDate: '2027-01-04', amount: 1280, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000119', sdiDate: '2026-12-31' },
  { id: 'i01', number: '2026/118', direction: 'issued', counterparty: 'Costa Verde Turismo S.r.l.', description: 'Website maintenance retainer', issueDate: '2026-12-30', dueDate: '2027-01-29', amount: 2150, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000118', sdiDate: '2026-12-30' },
  { id: 'i02', number: '2026/117', direction: 'issued', counterparty: 'Moretti Arredi S.r.l.', description: 'Consulting – December', issueDate: '2026-12-29', dueDate: '2027-01-28', amount: 960, vatRate: 22, sdiStatus: 'rejected', sdiId: '9100000117', sdiDate: '2026-12-29', rejectionReason: 'Recipient code (codice destinatario) is not valid. Correct it and resend the invoice.' },
  { id: 'r01', number: 'IF-2027/01', direction: 'received', counterparty: 'Immobiliare Fittizia S.r.l.', description: 'Office rent January', category: 'Rent', issueDate: '2026-12-28', dueDate: '2027-01-05', amount: 1800, vatRate: 22, sdiStatus: 'delivered', sdiId: '9200000301', sdiDate: '2026-12-28' },
  { id: 'r09', number: 'MK-2026/071', direction: 'received', counterparty: 'Agenzia Marketing Demo S.r.l.', description: 'Marketing campaign Q1', category: 'Marketing', issueDate: '2026-12-22', dueDate: '2027-02-20', amount: 3600, vatRate: 22, sdiStatus: 'delivered', sdiId: '9200000312', sdiDate: '2026-12-22' },
  { id: 'r06', number: 'SI-2026/0912', direction: 'received', counterparty: 'Studio Contabile Demo', description: 'Accounting services – Q4', category: 'Professional services', issueDate: '2026-12-20', dueDate: '2027-01-19', amount: 1220, vatRate: 22, sdiStatus: 'delivered', sdiId: '9200000310', sdiDate: '2026-12-20' },
  { id: 'r07', number: 'TL-2026/445', direction: 'received', counterparty: 'Telefonia Demo S.p.A.', description: 'Mobile and fibre – December', category: 'Telecom', issueDate: '2026-12-18', dueDate: '2027-01-17', amount: 189.6, vatRate: 22, sdiStatus: 'delivered', sdiId: '9200000305', sdiDate: '2026-12-18' },
  { id: 'i12', number: '2026/115', direction: 'issued', counterparty: 'Bianchi Servizi S.p.A.', description: 'Project milestone 4', issueDate: '2026-12-15', dueDate: '2027-01-14', amount: 5400, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000115', sdiDate: '2026-12-15' },
  { id: 'i13', number: '2026/113', direction: 'issued', counterparty: 'Neri Consulting S.r.l.', description: 'Advisory services – December', issueDate: '2026-12-12', dueDate: '2027-01-11', amount: 3100, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000113', sdiDate: '2026-12-12' },
  { id: 'i03', number: '2026/116', direction: 'issued', counterparty: 'Gialli Impianti S.r.l.', description: 'Installation works', issueDate: '2026-12-10', dueDate: '2027-01-09', amount: 1830, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000116', sdiDate: '2026-12-10' },
  { id: 'i14', number: '2026/106', direction: 'issued', counterparty: 'Moretti Arredi S.r.l.', description: 'Design workshop', issueDate: '2026-12-09', dueDate: '2027-02-24', amount: 1900, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000106', sdiDate: '2026-12-09' },
  { id: 'r03', number: 'NV-2026/553', direction: 'received', counterparty: 'Nuvola Demo Ltd', description: 'Cloud hosting', category: 'Software', issueDate: '2026-12-05', dueDate: '2026-12-19', amount: 249.9, vatRate: 22, sdiStatus: 'delivered', sdiId: '9200000288', sdiDate: '2026-12-05' },
  { id: 'i15', number: '2026/111', direction: 'issued', counterparty: 'Costa Verde Turismo S.r.l.', description: 'Booking platform integration', issueDate: '2026-12-04', dueDate: '2027-02-02', amount: 6100, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000111', sdiDate: '2026-12-04' },
  { id: 'i16', number: '2026/108', direction: 'issued', counterparty: 'Gialli Impianti S.r.l.', description: 'Maintenance Q1 prepayment', issueDate: '2026-12-02', dueDate: '2027-01-25', amount: 2750, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000108', sdiDate: '2026-12-02' },
  { id: 'i04', number: '2026/114', direction: 'issued', counterparty: 'Rossi Forniture S.n.c.', description: 'Software licences', issueDate: '2026-12-01', dueDate: '2026-12-30', amount: 4200, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000114', sdiDate: '2026-12-01' },
  { id: 'r02', number: 'EN-2026/0841', direction: 'received', counterparty: 'Energia Demo S.p.A.', description: 'Electricity – November', category: 'Utilities', issueDate: '2026-12-01', dueDate: '2026-12-23', amount: 420.57, vatRate: 22, sdiStatus: 'delivered', sdiId: '9200000251', sdiDate: '2026-12-01' },
  { id: 'r05', number: 'AF-2026/778', direction: 'received', counterparty: 'Assicurazioni Fittizie S.p.A.', description: 'Insurance premium', category: 'Insurance', issueDate: '2026-12-01', dueDate: '2026-12-10', amount: 640, vatRate: 0, sdiStatus: 'delivered', sdiId: '9200000249', sdiDate: '2026-12-01' },
  { id: 'r08', number: 'FP-2026/1187', direction: 'received', counterparty: 'Forniture Ufficio Demo S.r.l.', description: 'Office furniture', category: 'Office', issueDate: '2026-11-30', dueDate: '2026-12-30', amount: 2480, vatRate: 22, sdiStatus: 'delivered', sdiId: '9200000290', sdiDate: '2026-11-30' },
  { id: 'r04', number: 'IF-2026/12', direction: 'received', counterparty: 'Immobiliare Fittizia S.r.l.', description: 'Office rent December', category: 'Rent', issueDate: '2026-11-28', dueDate: '2026-12-28', amount: 1800, vatRate: 22, sdiStatus: 'delivered', sdiId: '9200000233', sdiDate: '2026-11-28' },
  { id: 'i06', number: '2026/110', direction: 'issued', counterparty: 'Verdi & Figli S.r.l.', description: 'Maintenance contract Q4', issueDate: '2026-11-27', dueDate: '2026-12-27', amount: 1650, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000110', sdiDate: '2026-11-27' },
  { id: 'i05', number: '2026/112', direction: 'issued', counterparty: 'Bianchi Servizi S.p.A.', description: 'Project milestone 3', issueDate: '2026-11-22', dueDate: '2026-12-22', amount: 7600, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000112', sdiDate: '2026-11-22' },
  { id: 'i08', number: '2026/107', direction: 'issued', counterparty: 'Rossi Forniture S.n.c.', description: 'Support services', issueDate: '2026-11-15', dueDate: '2026-12-15', amount: 2400, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000107', sdiDate: '2026-11-15' },
  { id: 'i07', number: '2026/109', direction: 'issued', counterparty: 'Verdi & Figli S.r.l.', description: 'Training course', issueDate: '2026-11-09', dueDate: '2026-12-09', amount: 3150, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000109', sdiDate: '2026-11-09' },
  { id: 'i09', number: '2026/105', direction: 'issued', counterparty: 'Neri Consulting S.r.l.', description: 'Advisory services', issueDate: '2026-11-02', dueDate: '2026-12-02', amount: 2900, vatRate: 22, sdiStatus: 'delivered', sdiId: '9100000105', sdiDate: '2026-11-02' },
]

export const STATEMENT_START = '2026-12-01'
export const STATEMENT_END = '2026-12-31' // last day of the month shown in the December summary

// Daily balance from 1 December 2026 to the demo date, derived from the given transactions.
export function dailyBalance(txs: Tx[] = transactions, upTo: string = TODAY): { date: string; balance: number }[] {
  const out: { date: string; balance: number }[] = []
  let bal = openingBalanceDec1
  for (let t = Date.parse(STATEMENT_START); t <= Date.parse(upTo); t += 86400000) {
    const date = new Date(t).toISOString().slice(0, 10)
    bal += txs.filter((x) => x.date === date).reduce((s, x) => s + x.amount, 0)
    out.push({ date, balance: Math.round(bal * 100) / 100 })
  }
  return out
}

export type RecurringCost = {
  id: string
  name: string
  supplier: string
  category: string
  amount: number // EUR per occurrence
  frequency: 'monthly' | 'quarterly' | 'annual'
  nextDue: string
}

// Costs that come back without an invoice in hand yet (payroll, leases, subscriptions).
export const recurringCosts: RecurringCost[] = [
  { id: 'rc4', name: 'Bank fees', supplier: 'Banking Demo', category: 'Bank fees', amount: 14.5, frequency: 'monthly', nextDue: '2027-01-05' },
  { id: 'rc2', name: 'Car lease', supplier: 'Leasing Fittizio S.p.A.', category: 'Vehicles', amount: 420, frequency: 'monthly', nextDue: '2027-01-08' },
  { id: 'rc1', name: 'Payroll', supplier: 'Staff payroll', category: 'Payroll', amount: 5400, frequency: 'monthly', nextDue: '2027-01-12' },
  { id: 'rc3', name: 'Cloud hosting', supplier: 'Nuvola Demo Ltd', category: 'Software', amount: 249.9, frequency: 'monthly', nextDue: '2027-01-19' },
  { id: 'rc5', name: 'Office rent', supplier: 'Immobiliare Fittizia S.r.l.', category: 'Rent', amount: 1800, frequency: 'monthly', nextDue: '2027-02-05' },
  { id: 'rc6', name: 'Insurance premium', supplier: 'Assicurazioni Fittizie S.p.A.', category: 'Insurance', amount: 640, frequency: 'quarterly', nextDue: '2027-03-10' },
]

export type TaxDeadline = {
  id: string
  name: string
  codes: string[] // codici tributo
  dueDate: string
  amount: number // estimate, EUR
}

// ILLUSTRATIVE demo deadlines and estimates: verify against the official tax calendar before relying on them.
export const taxDeadlines: TaxDeadline[] = [
  { id: 'tax1', name: 'F24 – withholdings, December', codes: ['1001', '1040'], dueDate: '2027-01-18', amount: 960 },
  { id: 'tax2', name: 'F24 – withholdings, January', codes: ['1001', '1040'], dueDate: '2027-02-16', amount: 960 },
  { id: 'tax3', name: 'F24 – VAT annual balance', codes: ['6099'], dueDate: '2027-03-16', amount: 2350.4 },
]

export type VirtualIban = {
  id: string
  iban: string // fictional, checksum-valid
  label: string
  kind: 'customer' | 'purpose'
  customer?: string // set when kind === 'customer'
  createdAt: string
}

// Virtual IBANs reconcile incoming payments automatically: each payment received on one is linked to it.
export const virtualIbans: VirtualIban[] = [
  { id: 'vi1', iban: 'IT64Y9999900000900000000001', label: 'Rossi Forniture', kind: 'customer', customer: 'Rossi Forniture S.n.c.', createdAt: '2026-02-10' },
  { id: 'vi2', iban: 'IT37Y9999900000900000000002', label: 'Bianchi Servizi', kind: 'customer', customer: 'Bianchi Servizi S.p.A.', createdAt: '2026-02-10' },
  { id: 'vi3', iban: 'IT10Y9999900000900000000003', label: 'Verdi & Figli', kind: 'customer', customer: 'Verdi & Figli S.r.l.', createdAt: '2026-03-04' },
  { id: 'vi4', iban: 'IT80Y9999900000900000000004', label: 'Neri Consulting', kind: 'customer', customer: 'Neri Consulting S.r.l.', createdAt: '2026-03-04' },
  { id: 'vi5', iban: 'IT53Y9999900000900000000005', label: 'Gialli Impianti', kind: 'customer', customer: 'Gialli Impianti S.r.l.', createdAt: '2026-09-21' },
  { id: 'vi6', iban: 'IT26Y9999900000900000000006', label: 'Deposits – new customers', kind: 'purpose', createdAt: '2026-05-18' },
  { id: 'vi7', iban: 'IT96Y9999900000900000000007', label: 'Event tickets 2027', kind: 'purpose', createdAt: '2026-12-15' },
]

// The accountant (commercialista) sees a read-only shared view. Fictional firm and contact.
export const accountant = {
  firm: 'Studio Fittizio Associati',
  contact: 'Elena Verdini',
  access: 'Read-only' as const,
  sharedSince: '2026-03-01',
  lastViewed: '2026-12-28',
  scope: ['Bank movements', 'Invoices (SDI)', 'F24 receipts'],
}

export type Integration = { id: string; name: string; summary: string }

// CONCEPT placeholders only: no integration with these platforms exists in this demo.
export const integrations: Integration[] = [
  { id: 'teamsystem', name: 'TeamSystem', summary: 'Send the export package to the accounting platform used by the firm.' },
  { id: 'zucchetti', name: 'Zucchetti', summary: 'Send the export package to the accounting platform used by the firm.' },
  { id: 'sistemi', name: 'Sistemi', summary: 'Send the export package to the accounting platform used by the firm.' },
]

// ---------- Settings (all synthetic: fictional company, people and identifiers) ----------
export const companyProfile = {
  legalName: 'Officina Verde S.r.l.',
  legalForm: 'Società a responsabilità limitata',
  partitaIva: 'IT00000000000', // fictional placeholder
  codiceFiscale: '00000000000', // fictional placeholder
  registeredOffice: 'Via delle Industrie 12, 06132 Perugia (PG)',
  pec: 'officinaverde@pec.example.it',
  codiceDestinatario: '0000000', // SDI recipient code, placeholder
  legalRepresentative: 'Giorgio Minelli',
  incorporated: '2018-05-14',
}

export type Role = 'Owner' | 'Admin' | 'Approver' | 'Viewer' | 'Accountant'
export const ROLES: Role[] = ['Owner', 'Admin', 'Approver', 'Viewer', 'Accountant']

export type AppUser = { id: string; name: string; email: string; role: Role; status: 'active' | 'invited'; lastSignIn?: string }

export const users: AppUser[] = [
  { id: 'u1', name: 'Marco Esempio', email: 'marco.esempio@acme-demo.example', role: 'Owner', status: 'active', lastSignIn: '2027-01-04' },
  { id: 'u2', name: 'Giulia Finto', email: 'giulia.finto@acme-demo.example', role: 'Admin', status: 'active', lastSignIn: '2026-12-30' },
  { id: 'u3', name: 'Paolo Demo', email: 'paolo.demo@acme-demo.example', role: 'Approver', status: 'active', lastSignIn: '2026-12-29' },
  { id: 'u4', name: 'Chiara Prova', email: 'chiara.prova@acme-demo.example', role: 'Viewer', status: 'invited' },
  { id: 'u5', name: 'Elena Verdini', email: 'elena.verdini@studio-fittizio.example', role: 'Accountant', status: 'active', lastSignIn: '2026-12-28' },
]

export type Permission = 'view' | 'prepare' | 'approve' | 'manage' | 'export'
export const PERMISSION_LABEL: Record<Permission, string> = {
  view: 'View data', prepare: 'Prepare payments', approve: 'Approve payments', manage: 'Manage users & settings', export: 'Export data',
}
export const PERMISSIONS: Permission[] = ['view', 'prepare', 'approve', 'manage', 'export']
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  Owner: ['view', 'prepare', 'approve', 'manage', 'export'],
  Admin: ['view', 'prepare', 'manage', 'export'],
  Approver: ['view', 'prepare', 'approve', 'export'],
  Viewer: ['view'],
  Accountant: ['view', 'export'],
}

export type ConnectedAccount = { id: string; name: string; bank: string; iban: string; connection: 'primary' | 'open_banking'; lastSync: string; consentExpires?: string }

export const connectedAccounts: ConnectedAccount[] = [
  { id: 'a1', name: 'Main account', bank: 'Banking Demo', iban: 'IT00 X000 0000 0000 0000 0000 000', connection: 'primary', lastSync: '2027-01-04' },
  { id: 'a2', name: 'Savings account', bank: 'Banca Fittizia S.p.A.', iban: 'IT00 Y000 0000 0000 0000 0000 111', connection: 'open_banking', lastSync: '2027-01-04', consentExpires: '2027-03-25' },
  { id: 'a3', name: 'Card acquiring balance', bank: 'Pagamenti Demo Ltd', iban: 'IT00 Z000 0000 0000 0000 0000 222', connection: 'open_banking', lastSync: '2026-12-29', consentExpires: '2027-01-15' },
  { id: 'a4', name: 'Former current account', bank: 'Banca Fittizia S.p.A.', iban: 'IT00 Y000 0000 0000 0000 0000 333', connection: 'open_banking', lastSync: '2026-12-20', consentExpires: '2026-12-20' },
]

export type NotificationEvent = { id: string; label: string }
export const notificationEvents: NotificationEvent[] = [
  { id: 'payment_received', label: 'Payment received' },
  { id: 'deadline', label: 'F24 and PagoPA deadlines (7 days before)' },
  { id: 'recon_exception', label: 'Reconciliation exceptions' },
  { id: 'sdi_rejected', label: 'Invoice rejected by SDI' },
  { id: 'invoice_overdue', label: 'Invoice overdue' },
  { id: 'low_balance', label: 'Low balance' },
]
export type Channel = 'email' | 'app'
export const CHANNELS: Channel[] = ['email', 'app']
export const CHANNEL_LABEL: Record<Channel, string> = { email: 'Email', app: 'In-app' }
export type NotificationPrefs = Record<string, Record<Channel, boolean>>
export const defaultNotifications: NotificationPrefs = {
  payment_received: { email: false, app: true },
  deadline: { email: true, app: true },
  recon_exception: { email: false, app: true },
  sdi_rejected: { email: true, app: true },
  invoice_overdue: { email: true, app: false },
  low_balance: { email: true, app: true },
}

// AML / KYB (know-your-business) data refresh: ILLUSTRATIVE demo status, not a description of any real compliance process.
export type RefreshItem = { id: string; label: string; lastRefresh: string; nextDue: string }
export const kybItems: RefreshItem[] = [
  { id: 'k1', label: 'Company data (visura camerale)', lastRefresh: '2026-09-14', nextDue: '2027-09-14' },
  { id: 'k2', label: 'Beneficial owners (titolari effettivi)', lastRefresh: '2026-09-14', nextDue: '2027-09-14' },
  { id: 'k3', label: 'Legal representative identification', lastRefresh: '2025-02-10', nextDue: '2027-02-10' },
  { id: 'k4', label: 'AML questionnaire', lastRefresh: '2025-12-20', nextDue: '2026-12-20' },
]

// ---------- Cards (fictional holders; the numbers are NOT valid card numbers) ----------
export type CardKind = 'physical' | 'virtual'
export type CardStatus = 'active' | 'frozen' | 'requested'

export type BankCard = {
  id: string
  holder: string
  label?: string // purpose, mainly for virtual cards
  kind: CardKind
  last4?: string // undefined while a physical card is only requested
  expiry?: string // MM/YY
  limit: number // monthly, EUR
  spent: number // this month, EUR
  status: CardStatus
}

export const cards: BankCard[] = [
  { id: 'c1', holder: 'Marco Esempio', kind: 'physical', last4: '4821', expiry: '09/28', limit: 3000, spent: 1240.5, status: 'active' },
  { id: 'c2', holder: 'Giulia Finto', kind: 'physical', last4: '7306', expiry: '03/28', limit: 2000, spent: 1890, status: 'active' },
  { id: 'c3', holder: 'Paolo Demo', label: 'Travel and subscriptions', kind: 'virtual', last4: '1159', expiry: '11/27', limit: 1000, spent: 312.4, status: 'active' },
  { id: 'c4', holder: 'Paolo Demo', kind: 'physical', last4: '9042', expiry: '06/27', limit: 500, spent: 0, status: 'frozen' },
  { id: 'c5', holder: 'Giulia Finto', label: 'Online advertising', kind: 'virtual', last4: '3377', expiry: '12/27', limit: 1500, spent: 1500, status: 'active' },
]
