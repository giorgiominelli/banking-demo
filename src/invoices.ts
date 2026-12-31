import { TODAY, type Invoice, type SdiStatus, type Tx } from './data/seed'

export type PayBase = 'paid' | 'partial' | 'unpaid' | 'na'

export type PaymentInfo = {
  base: PayBase // 'na' = rejected by SDI, not payable
  paid: number
  outstanding: number
  overdue: boolean
  daysOverdue: number
  movements: Tx[]
}

export const PAY_LABEL: Record<PayBase, string> = { paid: 'Paid', partial: 'Partially paid', unpaid: 'Unpaid', na: 'Not payable' }
export const SDI_LABEL: Record<SdiStatus, string> = { sent: 'Sent', delivered: 'Delivered', rejected: 'Rejected' }

const round2 = (n: number) => Math.round(n * 100) / 100
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000)

// Reconciled bank movements linked to the invoice (money in for issued, out for received).
export function invoiceMovements(inv: Invoice, txs: Tx[]): Tx[] {
  if (inv.sdiStatus === 'rejected') return []
  return txs.filter(
    (t) => t.matchedInvoice === inv.number && t.status === 'reconciled' && (inv.direction === 'issued') === (t.amount > 0),
  )
}

export function paymentInfo(inv: Invoice, txs: Tx[], today: string = TODAY): PaymentInfo {
  if (inv.sdiStatus === 'rejected') {
    return { base: 'na', paid: 0, outstanding: 0, overdue: false, daysOverdue: 0, movements: [] }
  }
  const movements = invoiceMovements(inv, txs)
  const paid = round2(movements.reduce((s, t) => s + Math.abs(t.amount), 0))
  const base: PayBase = paid >= inv.amount - 0.005 ? 'paid' : paid > 0 ? 'partial' : 'unpaid'
  const overdue = base !== 'paid' && inv.dueDate < today
  return {
    base,
    paid,
    outstanding: round2(Math.max(0, inv.amount - paid)),
    overdue,
    daysOverdue: overdue ? daysBetween(inv.dueDate, today) : 0,
    movements,
  }
}

export function splitVat(gross: number, rate: number) {
  const net = round2(gross / (1 + rate / 100))
  return { net, vat: round2(gross - net) }
}

export type InvoiceFilters = {
  query: string
  direction: 'all' | 'issued' | 'received'
  sdi: SdiStatus | 'all'
  payment: 'all' | 'paid' | 'open' | 'overdue' // open = not fully paid (rejected excluded)
}

export const NO_INVOICE_FILTERS: InvoiceFilters = { query: '', direction: 'all', sdi: 'all', payment: 'all' }

export function filterInvoices(invs: Invoice[], txs: Tx[], f: InvoiceFilters): Invoice[] {
  const q = f.query.trim().toLowerCase()
  return invs.filter((i) => {
    if (f.direction !== 'all' && i.direction !== f.direction) return false
    if (f.sdi !== 'all' && i.sdiStatus !== f.sdi) return false
    if (f.payment !== 'all') {
      const p = paymentInfo(i, txs)
      if (f.payment === 'paid' && p.base !== 'paid') return false
      if (f.payment === 'open' && (p.base === 'paid' || p.base === 'na')) return false
      if (f.payment === 'overdue' && !p.overdue) return false
    }
    if (!q) return true
    return [i.number, i.counterparty, i.description].some((v) => v.toLowerCase().includes(q))
  })
}

export function invoiceSummary(invs: Invoice[], txs: Tx[]) {
  let receivables = 0, payables = 0, overdue = 0
  for (const i of invs) {
    const p = paymentInfo(i, txs)
    if (i.direction === 'issued') receivables += p.outstanding
    else payables += p.outstanding
    if (p.overdue) overdue++
  }
  return { receivables: round2(receivables), payables: round2(payables), overdue }
}
