import { openingBalanceDec1, type ReconStatus, type Tx } from './data/seed'

// Italian number format (1.234,56) with the euro sign in front: € 43.437,95. Written out by hand so that the
// result does not depend on the ICU data of the browser or of Node (it-IT skips the dot on 4-digit numbers).
export function formatNumber(n: number, decimals = 2): string {
  const fixed = Math.abs(n).toFixed(decimals)
  const [int, dec] = fixed.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const negative = n < 0 && Number(fixed) !== 0
  return `${negative ? '-' : ''}${grouped}${dec ? ',' + dec : ''}`
}

export const eur = (n: number) => {
  const s = formatNumber(n)
  return s.startsWith('-') ? `-€ ${s.slice(1)}` : `€ ${s}`
}

// Percentage with a decimal comma: 39,0%
export const pctText = (n: number) => `${formatNumber(n, 1)}%`

// Whole-euro label for chart axes: € 45.000 or -€ 5.000
export const axisEur = (n: number) => (n < 0 ? `-€ ${formatNumber(-n, 0)}` : `€ ${formatNumber(n, 0)}`)

// Current balance: opening balance plus every movement.
export const balanceOf = (txs: Tx[]) =>
  Math.round((openingBalanceDec1 + txs.reduce((s, t) => s + t.amount, 0)) * 100) / 100

// Optional month filter ('2026-12'): only the movements booked in that month.
export function monthSummary(txs: Tx[], month?: string) {
  if (month) txs = txs.filter((t) => t.date.startsWith(month))
  const income = txs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)
  const expenses = txs.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0)
  return { income, expenses, net: income - expenses }
}

export const STATUS_LABEL: Record<ReconStatus, string> = {
  reconciled: 'Reconciled',
  to_reconcile: 'To reconcile',
  exception: 'Exception',
}

export type Filters = {
  query: string
  status: ReconStatus | 'all'
  category: string // 'all' or a category name
  direction: 'all' | 'in' | 'out'
}

export const NO_FILTERS: Filters = { query: '', status: 'all', category: 'all', direction: 'all' }

export function filterTransactions(txs: Tx[], f: Filters): Tx[] {
  const q = f.query.trim().toLowerCase()
  return txs.filter((t) => {
    if (f.status !== 'all' && t.status !== f.status) return false
    if (f.category !== 'all' && t.category !== f.category) return false
    if (f.direction === 'in' && t.amount <= 0) return false
    if (f.direction === 'out' && t.amount >= 0) return false
    if (!q) return true
    return [t.description, t.counterparty, t.category, t.date, String(Math.abs(t.amount)), t.reference ?? '']
      .some((v) => v.toLowerCase().includes(q))
  })
}

// Accept: the suggested invoice becomes the match and the movement is reconciled.
// Reject: the suggestion is discarded and the movement goes back to the manual queue.
export function resolveException(txs: Tx[], id: string, action: 'accept' | 'reject'): Tx[] {
  return txs.map((t) => {
    if (t.id !== id || t.status !== 'exception') return t
    if (action === 'accept') {
      return { ...t, status: 'reconciled', matchedInvoice: t.suggestion?.invoice, suggestion: undefined }
    }
    return { ...t, status: 'to_reconcile', suggestion: undefined }
  })
}
