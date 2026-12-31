import { TODAY, type AppUser, type Channel, type ConnectedAccount, type NotificationPrefs, type RefreshItem, type Role } from './data/seed'
import { addDays } from './cashflow'
import { daysBetween } from './invoices'

export const CONSENT_DAYS = 90 // a reconnected open-banking consent is valid this long (demo)
export const EXPIRING_DAYS = 30
export const DUE_SOON_REFRESH_DAYS = 60

// ---------- users and roles ----------
// The Owner is fixed: there is always exactly one, so nobody can lock the company out by changing roles.
export const canChangeRole = (u: AppUser) => u.role !== 'Owner'
export const assignableRoles = (all: Role[]) => all.filter((r) => r !== 'Owner')

export function changeRole(us: AppUser[], id: string, role: Role): AppUser[] {
  return us.map((u) => (u.id === id && canChangeRole(u) && role !== 'Owner' ? { ...u, role } : u))
}

// ---------- connected accounts ----------
export type ConsentState = 'connected' | 'expiring' | 'expired'
export const CONSENT_LABEL: Record<ConsentState, string> = { connected: 'Connected', expiring: 'Consent expiring', expired: 'Consent expired' }

export function consentState(a: ConnectedAccount): { state: ConsentState; days?: number } {
  if (!a.consentExpires) return { state: 'connected' }
  const days = daysBetween(TODAY, a.consentExpires)
  if (days < 0) return { state: 'expired', days: -days }
  return { state: days <= EXPIRING_DAYS ? 'expiring' : 'connected', days }
}

// Mock: renews the open-banking consent and syncs today.
export function reconnect(accounts: ConnectedAccount[], id: string): ConnectedAccount[] {
  return accounts.map((a) => (a.id === id && a.consentExpires ? { ...a, consentExpires: addDays(TODAY, CONSENT_DAYS), lastSync: TODAY } : a))
}

// ---------- notifications ----------
export function togglePref(p: NotificationPrefs, event: string, channel: Channel): NotificationPrefs {
  return { ...p, [event]: { ...p[event], [channel]: !p[event][channel] } }
}

// ---------- AML / KYB refresh ----------
export type RefreshState = 'ok' | 'due_soon' | 'overdue' | 'requested'
export const REFRESH_LABEL: Record<RefreshState, string> = { ok: 'Up to date', due_soon: 'Due soon', overdue: 'Overdue', requested: 'Refresh requested' }

export function refreshState(item: RefreshItem, requested: Record<string, string>): { state: RefreshState; days: number } {
  const days = daysBetween(TODAY, item.nextDue)
  if (requested[item.id]) return { state: 'requested', days }
  if (days < 0) return { state: 'overdue', days: -days }
  return { state: days <= DUE_SOON_REFRESH_DAYS ? 'due_soon' : 'ok', days }
}

export type Overall = { state: 'ok' | 'due_soon' | 'overdue'; label: string }
export function kybOverall(items: RefreshItem[], requested: Record<string, string>): Overall {
  const states = items.map((i) => refreshState(i, requested).state)
  if (states.includes('overdue')) return { state: 'overdue', label: 'Action needed' }
  if (states.includes('due_soon') || states.includes('requested')) return { state: 'due_soon', label: 'Review soon' }
  return { state: 'ok', label: 'Up to date' }
}
