import { TODAY, type Invoice, type Tx } from './data/seed'
import { paymentInfo, splitVat, PAY_LABEL, SDI_LABEL } from './invoices'
import { STATUS_LABEL, eur } from './lib'

const round2 = (n: number) => Math.round(n * 100) / 100

// ---------- CSV ----------
export type Cell = string | number | undefined

// Text starting with = + - @ (or a control character) would be run as a formula by spreadsheets: prefix it with a quote.
// Numbers are written as numbers (a negative amount is not a formula).
export function csvCell(v: Cell): string {
  if (v === undefined || v === '') return ''
  let s = typeof v === 'number' ? v.toFixed(2) : v
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export const toCsv = (headers: string[], rows: Cell[][]) =>
  [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'

export type CsvFile = { name: string; label: string; content: string; rows: number }

const stamp = TODAY

export function movementsCsv(txs: Tx[]): CsvFile {
  const rows = txs.map((t) => [t.id, t.date, t.description, t.counterparty, t.category, t.amount, STATUS_LABEL[t.status], t.matchedInvoice, t.reference, t.virtualIban])
  return {
    name: `movements-${stamp}.csv`, label: 'Movements', rows: rows.length,
    content: toCsv(['id', 'date', 'description', 'counterparty', 'category', 'amount_eur', 'reconciliation', 'matched_invoice', 'reference', 'virtual_iban'], rows),
  }
}

export function invoicesCsv(invs: Invoice[], txs: Tx[]): CsvFile {
  const rows = invs.map((i) => {
    const { net, vat } = splitVat(i.amount, i.vatRate)
    const p = paymentInfo(i, txs)
    return [i.number, i.direction, i.issueDate, i.dueDate, i.counterparty, i.description, i.category, net, String(i.vatRate), vat, i.amount, SDI_LABEL[i.sdiStatus], i.sdiId, PAY_LABEL[p.base], p.paid, p.outstanding]
  })
  return {
    name: `invoices-${stamp}.csv`, label: 'Invoices', rows: rows.length,
    content: toCsv(['number', 'direction', 'issue_date', 'due_date', 'counterparty', 'description', 'category', 'net_eur', 'vat_rate_pct', 'vat_eur', 'gross_eur', 'sdi_status', 'sdi_id', 'payment_status', 'paid_eur', 'outstanding_eur'], rows),
  }
}

// F24 payments made from the account: the seed one plus any paid in the Payments view.
export const f24Receipts = (txs: Tx[]) => txs.filter((t) => t.description.startsWith('F24'))

export function f24Csv(txs: Tx[]): CsvFile {
  const rows = f24Receipts(txs).map((t) => [t.id, t.date, t.reference, t.description, t.counterparty, -t.amount, STATUS_LABEL[t.status]])
  return {
    name: `f24-receipts-${stamp}.csv`, label: 'F24 receipts', rows: rows.length,
    content: toCsv(['id', 'date', 'reference', 'description', 'counterparty', 'amount_paid_eur', 'reconciliation'], rows),
  }
}

export const exportFiles = (txs: Tx[], invs: Invoice[]): CsvFile[] => [movementsCsv(txs), invoicesCsv(invs, txs), f24Csv(txs)]

// ---------- shared view summary ----------
export type Check = { id: string; ok: boolean; label: string; detail: string }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export function sharedSummary(txs: Tx[], invs: Invoice[]) {
  const open = txs.filter((t) => t.status !== 'reconciled')
  const exceptions = txs.filter((t) => t.status === 'exception').length
  const issued = invs.filter((i) => i.direction === 'issued').length
  const rejected = invs.filter((i) => i.sdiStatus === 'rejected')
  const f24 = f24Receipts(txs)
  const f24Total = round2(f24.reduce((s, t) => s - t.amount, 0))
  const checks: Check[] = [
    {
      id: 'recon', ok: open.length === 0, label: 'Movements reconciled',
      detail: open.length === 0 ? 'Every movement is matched.' : `${plural(open.length, 'movement')} still open (${exceptions} ${exceptions === 1 ? 'exception' : 'exceptions'}). The accountant sees them as unmatched.`,
    },
    {
      id: 'sdi', ok: rejected.length === 0, label: 'Invoices accepted by SDI',
      detail: rejected.length === 0 ? 'No invoice was rejected.' : `${plural(rejected.length, 'invoice')} rejected by SDI (${rejected.map((i) => i.number).join(', ')}): to be corrected and resent.`,
    },
    {
      id: 'f24', ok: f24.length > 0, label: 'F24 receipts available',
      detail: f24.length > 0 ? `${plural(f24.length, 'F24 payment')} (${eur(f24Total)}) can be downloaded.` : 'No F24 payment found.',
    },
  ]
  return {
    movements: { count: txs.length, reconciled: txs.length - open.length, open: open.length },
    invoices: { count: invs.length, issued, received: invs.length - issued, rejected: rejected.length },
    f24: { count: f24.length, total: f24Total },
    checks,
  }
}
