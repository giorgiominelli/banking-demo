import { TODAY, type Tx, type VirtualIban } from './data/seed'
import { mod97, type Errors } from './payments'

// Fictional virtual IBANs: IT + check digits + CIN "Y" + ABI 99999 + CAB 00000 + 12-digit account (9 + sequence).
// Checksum-valid but pointing at no real bank.
export function generateVirtualIban(seq: number): string {
  const bban = 'Y' + '99999' + '00000' + '9' + String(seq).padStart(11, '0')
  return 'IT' + String(98 - mod97('IT00' + bban)).padStart(2, '0') + bban
}

export type RecStatus = 'idle' | 'reconciled' | 'attention'
export const REC_LABEL = { idle: 'No payments yet', reconciled: 'All reconciled' } as const

export type VibanStats = {
  payments: Tx[] // incoming payments received on this virtual IBAN, newest first
  collected: number
  count: number
  reconciled: number
  toReview: number
  hasException: boolean
  status: RecStatus
}

const round2 = (n: number) => Math.round(n * 100) / 100

// Everything is derived from the movements linked to the virtual IBAN, so reconciliation in Transactions flows through.
export function vibanStats(v: VirtualIban, txs: Tx[]): VibanStats {
  const payments = txs.filter((t) => t.virtualIban === v.id)
  const reconciled = payments.filter((t) => t.status === 'reconciled').length
  const toReview = payments.length - reconciled
  return {
    payments,
    collected: round2(payments.reduce((s, t) => s + t.amount, 0)),
    count: payments.length,
    reconciled,
    toReview,
    hasException: payments.some((t) => t.status === 'exception'),
    status: payments.length === 0 ? 'idle' : toReview === 0 ? 'reconciled' : 'attention',
  }
}

export const recLabel = (s: VibanStats) => (s.status === 'attention' ? `${s.toReview} to review` : REC_LABEL[s.status])

export function vibanTotals(vs: VirtualIban[], txs: Tx[]) {
  let collected = 0, payments = 0, reconciled = 0
  for (const v of vs) {
    const s = vibanStats(v, txs)
    collected += s.collected; payments += s.count; reconciled += s.reconciled
  }
  return { collected: round2(collected), payments, reconciled, rate: payments ? reconciled / payments : 0 }
}

export type NewVibanForm = { label: string; kind: 'customer' | 'purpose'; customer: string }
export const EMPTY_VIBAN_FORM: NewVibanForm = { label: '', kind: 'customer', customer: '' }

export function validateNewVirtualIban(f: NewVibanForm, existing: VirtualIban[]): Errors {
  const e: Errors = {}
  const label = f.label.trim()
  if (label.length < 2 || label.length > 40) e.label = 'Name must be 2 to 40 characters.'
  else if (existing.some((v) => v.label.toLowerCase() === label.toLowerCase())) e.label = `A virtual IBAN named "${label}" already exists.`
  if (f.kind === 'customer' && f.customer.trim().length < 2) e.customer = 'Customer name is required.'
  return e
}

export function createVirtualIban(f: NewVibanForm, existing: VirtualIban[]): VirtualIban {
  const seq = existing.length + 1
  return {
    id: 'vi' + seq, iban: generateVirtualIban(seq), label: f.label.trim(), kind: f.kind,
    ...(f.kind === 'customer' ? { customer: f.customer.trim() } : {}), createdAt: TODAY,
  }
}

export const assignedTo = (v: VirtualIban) => (v.kind === 'customer' ? `Customer: ${v.customer}` : 'Purpose')