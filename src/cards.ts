import { TODAY, type BankCard, type CardKind, type CardStatus } from './data/seed'
import { eur, formatNumber } from './lib'

const round2 = (n: number) => Math.round(n * 100) / 100

export const MIN_LIMIT = 50
export const MAX_LIMIT = 10000
export const NEAR_LIMIT_PCT = 90

export const KIND_LABEL: Record<CardKind, string> = { physical: 'Physical', virtual: 'Virtual' }
export const STATUS_LABEL: Record<CardStatus, string> = { active: 'Active', frozen: 'Frozen', requested: 'Requested' }
export const STATUS_ICON: Record<CardStatus, string> = { active: '✓', frozen: '❄', requested: '…' }

export const cardTitle = (c: BankCard) => c.label ?? c.holder
export const maskedNumber = (c: BankCard) => (c.last4 ? `•••• •••• •••• ${c.last4}` : 'Number assigned on delivery')

export type Usage = { pct: number; barPct: number; remaining: number; level: 'ok' | 'near' | 'reached' }
export const USAGE_LABEL = { ok: '', near: 'Near limit', reached: 'Limit reached' }

export function usage(c: BankCard): Usage {
  const pct = c.limit > 0 ? Math.round((c.spent / c.limit) * 100) : 0
  const exact = c.limit > 0 ? (c.spent / c.limit) * 100 : 0
  return {
    pct, barPct: Math.min(100, exact), remaining: Math.max(0, round2(c.limit - c.spent)),
    level: c.spent >= c.limit ? 'reached' : exact >= NEAR_LIMIT_PCT ? 'near' : 'ok',
  }
}

export function totals(cs: BankCard[]) {
  const limits = round2(cs.reduce((s, c) => s + c.limit, 0))
  const spent = round2(cs.reduce((s, c) => s + c.spent, 0))
  return {
    active: cs.filter((c) => c.status === 'active').length,
    frozen: cs.filter((c) => c.status === 'frozen').length,
    requested: cs.filter((c) => c.status === 'requested').length,
    spent, limits, pct: limits ? Math.round((spent / limits) * 100) : 0,
  }
}

// Freeze <-> unfreeze. A card that is only requested cannot be frozen yet.
export function toggleFreeze(cs: BankCard[], id: string): BankCard[] {
  return cs.map((c) => (c.id === id && c.status !== 'requested' ? { ...c, status: c.status === 'frozen' ? 'active' : 'frozen' } : c))
}

// Limit input is a string from a form field: whole euros only.
export function validateLimit(raw: string, spent = 0): string | undefined {
  const v = raw.trim()
  if (!/^\d+$/.test(v)) return 'Enter the monthly limit in whole euros, for example 1500.'
  const n = Number(v)
  if (n < MIN_LIMIT || n > MAX_LIMIT) return `Limit must be between € ${formatNumber(MIN_LIMIT, 0)} and € ${formatNumber(MAX_LIMIT, 0)}.`
  if (n < spent) return `Limit cannot be lower than what is already spent this month (${eur(spent)}).`
  return undefined
}

export function editLimit(cs: BankCard[], id: string, raw: string): BankCard[] {
  return cs.map((c) => (c.id === id && !validateLimit(raw, c.spent) ? { ...c, limit: Number(raw.trim()) } : c))
}

// ---------- request a new card (mock) ----------
export type NewCardForm = { holder: string; kind: CardKind; label: string; limit: string }
export const EMPTY_CARD_FORM: NewCardForm = { holder: '', kind: 'physical', label: '', limit: '' }

export function validateNewCard(f: NewCardForm, holders: string[]): Partial<Record<'holder' | 'label' | 'limit', string>> {
  const e: Partial<Record<'holder' | 'label' | 'limit', string>> = {}
  if (!holders.includes(f.holder)) e.holder = 'Choose a card holder.'
  if (f.label.trim().length > 40) e.label = 'Card name must be at most 40 characters.'
  const limitError = validateLimit(f.limit)
  if (limitError) e.limit = limitError
  return e
}

// Virtual cards are issued at once with a fictional number; physical cards stay "requested" until delivered.
export function createCard(f: NewCardForm, existing: BankCard[]): BankCard {
  const n = existing.length + 1
  const base: BankCard = {
    id: `c${n}`, holder: f.holder, kind: f.kind, limit: Number(f.limit.trim()), spent: 0,
    status: f.kind === 'virtual' ? 'active' : 'requested',
  }
  if (f.label.trim()) base.label = f.label.trim()
  if (f.kind === 'virtual') {
    base.last4 = String(4000 + n * 111).slice(-4)
    base.expiry = `${TODAY.slice(5, 7)}/${String(Number(TODAY.slice(2, 4)) + 3)}`
  }
  return base
}
