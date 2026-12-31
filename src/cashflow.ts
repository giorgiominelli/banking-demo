import { TODAY } from './data/seed'
import { daysBetween } from './invoices'

export const DUE_SOON_DAYS = 14
export const HORIZON_WEEKS = 8

export type DueGroup = 'overdue' | 'due_soon' | 'scheduled'
export const GROUP_ORDER: DueGroup[] = ['overdue', 'due_soon', 'scheduled']

const round2 = (n: number) => Math.round(n * 100) / 100
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function addDays(iso: string, n: number): string {
  return new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10)
}
export function shortDate(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${Number(d)} ${MONTHS[Number(m) - 1]}`
}

// scheduled = due later than DUE_SOON_DAYS, or the user already scheduled the payment.
export function dueGroup(dueDate: string, overdue: boolean, scheduledByUser = false): DueGroup {
  if (scheduledByUser) return 'scheduled'
  if (overdue) return 'overdue'
  return daysBetween(TODAY, dueDate) <= DUE_SOON_DAYS ? 'due_soon' : 'scheduled'
}

export type WeekItem = { name: string; amount: number }
export type WeekBucket = { start: string; end: string; total: number; items: WeekItem[] }

// Week 1 = the 7 days after today (due today counts in week 1). Anything outside the 8 weeks is left out.
export function weekBuckets(entries: { date: string; name: string; amount: number }[], today: string = TODAY, weeks = HORIZON_WEEKS): WeekBucket[] {
  const buckets: WeekBucket[] = Array.from({ length: weeks }, (_, i) => ({
    start: addDays(today, i * 7 + 1), end: addDays(today, i * 7 + 7), total: 0, items: [],
  }))
  for (const e of entries) {
    const diff = daysBetween(today, e.date)
    if (diff < 0 || diff > weeks * 7) continue
    const b = buckets[Math.max(0, Math.floor((diff - 1) / 7))]
    b.total = round2(b.total + e.amount)
    b.items.push({ name: e.name, amount: e.amount })
  }
  return buckets
}

// Round the top of a chart axis up to a "nice" value whose midpoint is also clean (e.g. 10,330 -> 12,000).
export function niceTop(max: number): number {
  if (max <= 0) return 1000
  const mag = 10 ** Math.floor(Math.log10(max))
  for (const m of [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10]) {
    const top = Math.round(m * mag * 100) / 100
    if (top >= max) return top
  }
  return 10 * mag
}
