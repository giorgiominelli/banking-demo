import { TODAY, type Tx } from './data/seed'
import { eur } from './lib'

export type Errors = Record<string, string>
export type Receipt = { reference: string; date: string; title: string; amount: number; rows: [string, string][] }
export type Built = { tx: Tx; receipt: Receipt }

// ---------- shared helpers ----------

// Accepts "120", "120.5", "120,50". Returns euros rounded to cents, or null if not a valid amount.
export function parseAmount(s: string): number | null {
  const t = s.trim().replace(/\s/g, '')
  if (!/^\d+([.,]\d{1,2})?$/.test(t)) return null
  return Math.round(Number(t.replace(',', '.')) * 100) / 100
}
const cents = (s: string) => {
  const v = parseAmount(s)
  return v === null ? 0 : Math.round(v * 100)
}

export function nextReference(prefix: string, txs: Tx[]): string {
  const n = txs.filter((t) => t.reference?.startsWith(prefix + '-')).length + 1
  return `${prefix}-${TODAY.replace(/-/g, '')}-${String(n).padStart(4, '0')}`
}
const nextId = (txs: Tx[]) => 'p' + (txs.filter((t) => t.id.startsWith('p')).length + 1)

// ---------- IBAN ----------

// Countries accepted by the demo, with their fixed IBAN length.
const IBAN_LENGTHS: Record<string, number> = { AT: 20, BE: 16, DE: 22, ES: 24, FR: 27, IE: 22, IT: 27, LU: 20, NL: 18, PT: 25 }

export const normalizeIban = (s: string) => s.replace(/\s+/g, '').toUpperCase()
export const formatIban = (s: string) => normalizeIban(s).replace(/(.{4})(?=.)/g, '$1 ')

export function mod97(iban: string): number {
  let rem = 0
  for (const ch of iban.slice(4) + iban.slice(0, 4)) {
    const v = ch >= 'A' ? String(ch.charCodeAt(0) - 55) : ch
    for (const d of v) rem = (rem * 10 + Number(d)) % 97
  }
  return rem
}

// Format check, country length check and ISO 13616 mod-97 checksum. Does not check the bank exists.
export function ibanError(raw: string): string | null {
  const iban = normalizeIban(raw)
  if (!iban) return 'IBAN is required.'
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return 'IBAN format is invalid (2 letters, 2 check digits, then the account identifier).'
  const cc = iban.slice(0, 2)
  const len = IBAN_LENGTHS[cc]
  if (!len) return `Country ${cc} is not supported in this demo (${Object.keys(IBAN_LENGTHS).join(', ')}).`
  if (iban.length !== len) return `An ${cc} IBAN must be ${len} characters (found ${iban.length}).`
  if (mod97(iban) !== 1) return 'IBAN check digits are invalid.'
  return null
}

// ---------- 1. SEPA / instant transfer ----------

export type TransferForm = { mode: 'sepa' | 'instant'; name: string; iban: string; amount: string; causale: string }
export const EMPTY_TRANSFER: TransferForm = { mode: 'sepa', name: '', iban: '', amount: '', causale: '' }
export const SAMPLE_TRANSFER: TransferForm = {
  mode: 'sepa', name: 'Studio Associato Demo', iban: 'IT22 Y999 9900 0000 0000 0012 345', amount: '250.00', causale: 'Consulting invoice 2026/45',
}
export const INSTANT_LIMIT = 100000 // demo rule

export function validateTransfer(f: TransferForm, balance: number): Errors {
  const e: Errors = {}
  if (f.name.trim().length < 2) e.name = 'Beneficiary name is required.'
  const ie = ibanError(f.iban)
  if (ie) e.iban = ie
  const amt = parseAmount(f.amount)
  if (amt === null) e.amount = 'Enter a valid amount, e.g. 120.50.'
  else if (amt <= 0) e.amount = 'Amount must be greater than zero.'
  else if (f.mode === 'instant' && amt > INSTANT_LIMIT) e.amount = `Instant transfers are limited to ${eur(INSTANT_LIMIT)} in this demo.`
  else if (amt > balance) e.amount = `Insufficient balance (available ${eur(balance)}).`
  if (f.causale.length > 140) e.causale = 'Causale must be 140 characters or fewer.'
  return e
}

const transferLabel = (m: TransferForm['mode']) => (m === 'instant' ? 'Instant transfer' : 'SEPA transfer')

export function summarizeTransfer(f: TransferForm): [string, string][] {
  return [
    ['Type', transferLabel(f.mode)],
    ['Beneficiary', f.name.trim()],
    ['IBAN', formatIban(f.iban)],
    ['Amount', eur(parseAmount(f.amount) ?? 0)],
    ['Causale', f.causale.trim() || '—'],
  ]
}

export function buildTransfer(f: TransferForm, txs: Tx[]): Built {
  const amount = parseAmount(f.amount) ?? 0
  const reference = nextReference(f.mode === 'instant' ? 'INST' : 'SEPA', txs)
  const tx: Tx = {
    id: nextId(txs), date: TODAY, description: `${transferLabel(f.mode)} – ${f.causale.trim() || 'no causale'}`,
    counterparty: f.name.trim(), category: 'Transfers', amount: -amount, status: 'to_reconcile', reference,
  }
  return { tx, receipt: makeReceipt(f.mode === 'instant' ? 'Instant transfer sent' : 'SEPA transfer sent', reference, amount, summarizeTransfer(f)) }
}

// ---------- 2. F24 ----------

// Small DEMO catalogue of codici tributo. Verify against the official Agenzia delle Entrate tables before real use.
export const F24_CODES: Record<string, string> = {
  '1001': 'Ritenute su retribuzioni, pensioni e trasferte',
  '1040': 'Ritenute su redditi di lavoro autonomo',
  '3800': 'IRAP – saldo',
  '6034': 'IVA – versamento trimestrale, 4° trimestre',
  '6099': 'IVA – saldo annuale',
}

export type F24Row = { code: string; period: string; debit: string; credit: string }
export type F24Form = { rows: F24Row[] }
export const EMPTY_F24_ROW: F24Row = { code: '', period: '', debit: '', credit: '' }
export const EMPTY_F24: F24Form = { rows: [{ ...EMPTY_F24_ROW }] }
export const SAMPLE_F24: F24Form = {
  rows: [
    { code: '1001', period: '11/2026', debit: '840.00', credit: '' },
    { code: '1040', period: '11/2026', debit: '120.00', credit: '' },
    { code: '6099', period: '2025', debit: '', credit: '100.00' },
  ],
}

// Periodo di riferimento: MM/YYYY or YYYY, years 2020–2026.
const periodOk = (p: string) => {
  const m = /^(?:(0[1-9]|1[0-2])\/)?(20\d{2})$/.exec(p.trim())
  return !!m && Number(m[2]) >= 2020 && Number(m[2]) <= 2026
}

export function f24Totals(f: F24Form) {
  let d = 0, c = 0
  for (const r of f.rows) { d += cents(r.debit); c += cents(r.credit) }
  return { debit: d / 100, credit: c / 100, saldo: (d - c) / 100 }
}

export function validateF24(f: F24Form, balance: number): Errors {
  const e: Errors = {}
  if (f.rows.length === 0) e.rows = 'Add at least one row.'
  f.rows.forEach((r, i) => {
    const code = r.code.trim()
    if (!/^\d{4}$/.test(code)) e[`code.${i}`] = 'Codice tributo must be 4 digits.'
    else if (!F24_CODES[code]) e[`code.${i}`] = 'Unknown codice tributo (not in the demo catalogue).'
    if (!periodOk(r.period)) e[`period.${i}`] = 'Use MM/YYYY or YYYY (2020–2026).'
    const d = r.debit.trim() === '' ? 0 : parseAmount(r.debit)
    const c = r.credit.trim() === '' ? 0 : parseAmount(r.credit)
    if (d === null) e[`debit.${i}`] = 'Invalid amount.'
    if (c === null) e[`credit.${i}`] = 'Invalid amount.'
    if (d !== null && c !== null) {
      if (d === 0 && c === 0) e[`debit.${i}`] = 'Enter an importo a debito or a credito.'
      else if (d > 0 && c > 0) e[`credit.${i}`] = 'Use either debito or credito on a row, not both.'
    }
  })
  if (Object.keys(e).length === 0) {
    const { saldo } = f24Totals(f)
    if (saldo <= 0) e.saldo = 'Saldo must be greater than zero (credits cannot exceed debits).'
    else if (saldo > balance) e.saldo = `Insufficient balance (available ${eur(balance)}).`
  }
  return e
}

export function summarizeF24(f: F24Form): [string, string][] {
  const rows: [string, string][] = f.rows.map((r) => {
    const amount = cents(r.debit) > 0 ? `debito ${eur(cents(r.debit) / 100)}` : `credito ${eur(cents(r.credit) / 100)}`
    return [`Codice tributo ${r.code.trim()}`, `${F24_CODES[r.code.trim()] ?? ''} · periodo ${r.period.trim()} · ${amount}`]
  })
  const t = f24Totals(f)
  return [...rows, ['Totale a debito', eur(t.debit)], ['Totale a credito', eur(t.credit)], ['Saldo da pagare', eur(t.saldo)]]
}

export function buildF24(f: F24Form, txs: Tx[]): Built {
  const { saldo } = f24Totals(f)
  const reference = nextReference('F24', txs)
  const tx: Tx = {
    id: nextId(txs), date: TODAY, description: `F24 – ${f.rows.map((r) => r.code.trim()).join(', ')}`,
    counterparty: 'Agenzia Entrate (demo)', category: 'Taxes', amount: -saldo, status: 'to_reconcile', reference,
  }
  return { tx, receipt: makeReceipt('F24 paid', reference, saldo, summarizeF24(f)) }
}

// ---------- 3. PagoPA notice ----------

export type PagoPAForm = { notice: string; taxCode: string; amount: string }
export const EMPTY_PAGOPA: PagoPAForm = { notice: '', taxCode: '', amount: '' }

// Synthetic notices the demo can "look up". Any other well-formed notice is accepted as unknown.
export type KnownNotice = { code: string; taxCode: string; creditor: string; purpose: string; amount: number }
export const KNOWN_NOTICES: KnownNotice[] = [
  { code: '301000000000000002', taxCode: '99999999901', creditor: 'Comune di Esempio', purpose: 'TARI 2026 – instalment', amount: 186 },
  { code: '301000000000000003', taxCode: '99999999902', creditor: 'Regione Fittizia', purpose: 'Vehicle tax (bollo auto)', amount: 96.4 },
]
export const SAMPLE_PAGOPA: PagoPAForm = { notice: '3010 0000 0000 0000 02', taxCode: '99999999901', amount: '186.00' }

export const cleanDigits = (s: string) => s.replace(/\s+/g, '')
export const findNotice = (code: string) => KNOWN_NOTICES.find((n) => n.code === cleanDigits(code))

// ---- Ways to fill in a notice: QR code and PDF (both simulated or read locally; nothing is uploaded) ----

export const formatNotice = (digits: string) => digits.replace(/(.{4})(?=.)/g, '$1 ')

export type QrResult = { ok: true; form: PagoPAForm } | { ok: false; error: string }

// PagoPA notice QR payload: PAGOPA|<version>|<notice code, 18 digits>|<creditor tax code, 11 digits>|<amount in cents>
export function parsePagoPAQr(raw: string): QrResult {
  const parts = raw.trim().split('|')
  if (parts.length < 5 || parts[0] !== 'PAGOPA') return { ok: false, error: 'This QR code is not a PagoPA notice.' }
  const [, version, notice, taxCode, amountCents] = parts
  if (!/^\d{3}$/.test(version) || !/^\d{18}$/.test(notice) || !/^\d{11}$/.test(taxCode) || !/^\d{1,10}$/.test(amountCents)) {
    return { ok: false, error: 'The PagoPA QR code is incomplete or unreadable. Try again or enter the details by hand.' }
  }
  return { ok: true, form: { notice: formatNotice(notice), taxCode, amount: (Number(amountCents) / 100).toFixed(2) } }
}

// Synthetic sample QR payload (the vehicle-tax notice of the demo directory).
export const SAMPLE_QR_PAYLOAD = 'PAGOPA|002|301000000000000003|99999999902|9640'
// What the simulated PDF "extraction" returns: synthetic values, nothing is read from the file.
export const SAMPLE_PDF_FORM: PagoPAForm = { notice: '3010 0000 0000 0000 02', taxCode: '99999999901', amount: '186.00' }

export const MAX_PDF_BYTES = 10 * 1024 * 1024
export function pdfFileError(file: { name: string; type: string; size: number }): string | null {
  const isPdf = file.type === 'application/pdf' || (file.type === '' && /\.pdf$/i.test(file.name))
  if (!isPdf) return 'That file is not a PDF. Choose a PDF notice (.pdf).'
  if (file.size === 0) return 'The file is empty and cannot be read. Choose another PDF.'
  if (file.size > MAX_PDF_BYTES) return 'The file is larger than 10 MB. Choose a smaller PDF.'
  return null
}

export const NOTE_QR = 'Pre-filled from the scanned QR code (demo). Check every field before you pay.'
export const NOTE_QR_SAMPLE = 'Pre-filled from sample QR data (demo: synthetic values). Check every field before you pay.'
export const NOTE_PDF = 'Demo extraction: nothing was actually read from your file. Synthetic values were filled in to show the flow. Edit them if needed and check every field before you pay.'

export function validatePagoPA(f: PagoPAForm, balance: number): Errors {
  const e: Errors = {}
  if (!/^\d{18}$/.test(cleanDigits(f.notice))) e.notice = 'Notice code must be 18 digits.'
  const cf = cleanDigits(f.taxCode)
  if (!/^\d{11}$/.test(cf)) e.taxCode = 'Creditor tax code must be 11 digits.'
  const amt = parseAmount(f.amount)
  if (amt === null) e.amount = 'Enter a valid amount, e.g. 186.00.'
  else if (amt <= 0) e.amount = 'Amount must be greater than zero.'
  else if (amt > balance) e.amount = `Insufficient balance (available ${eur(balance)}).`
  const known = e.notice ? undefined : findNotice(f.notice)
  if (known) {
    if (!e.taxCode && known.taxCode !== cf) e.taxCode = 'Creditor tax code does not match this notice.'
    if (!e.amount && amt !== known.amount) e.amount = `Amount does not match the notice (${eur(known.amount)} due).`
  }
  return e
}

export function summarizePagoPA(f: PagoPAForm): [string, string][] {
  const known = findNotice(f.notice)
  return [
    ['Notice code', cleanDigits(f.notice)],
    ['Creditor', known ? `${known.creditor} – ${known.purpose}` : 'Not in the demo directory'],
    ['Creditor tax code', cleanDigits(f.taxCode)],
    ['Amount', eur(parseAmount(f.amount) ?? 0)],
  ]
}

export function buildPagoPA(f: PagoPAForm, txs: Tx[]): Built {
  const amount = parseAmount(f.amount) ?? 0
  const known = findNotice(f.notice)
  const reference = nextReference('PPA', txs)
  const tx: Tx = {
    id: nextId(txs), date: TODAY, description: `PagoPA notice ${cleanDigits(f.notice)}`,
    counterparty: known ? known.creditor : 'Ente creditore (demo)', category: 'Taxes', amount: -amount, status: 'to_reconcile', reference,
  }
  return { tx, receipt: makeReceipt('PagoPA notice paid', reference, amount, summarizePagoPA(f)) }
}

// ---------- receipt ----------

function makeReceipt(title: string, reference: string, amount: number, summary: [string, string][]): Receipt {
  return { reference, date: TODAY, title, amount, rows: [...summary, ['Reference', reference], ['Date', TODAY], ['Status', 'Executed (demo)']] }
}
