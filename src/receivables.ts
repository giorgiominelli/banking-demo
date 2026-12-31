import { TODAY, type Invoice, type Tx } from './data/seed'
import { daysBetween, paymentInfo } from './invoices'
import { GROUP_ORDER, HORIZON_WEEKS, dueGroup, weekBuckets, type DueGroup, type WeekBucket } from './cashflow'

export type Receivable = {
  invoice: Invoice
  outstanding: number
  overdue: boolean
  daysOverdue: number
  daysToDue: number
  group: DueGroup
}

const round2 = (n: number) => Math.round(n * 100) / 100

// Issued, SDI-accepted invoices that still have something to collect, earliest due date first.
export function receivables(invs: Invoice[], txs: Tx[]): Receivable[] {
  return invs
    .filter((i) => i.direction === 'issued' && i.sdiStatus !== 'rejected')
    .map((invoice) => {
      const p = paymentInfo(invoice, txs)
      return {
        invoice, outstanding: p.outstanding, overdue: p.overdue, daysOverdue: p.daysOverdue,
        daysToDue: daysBetween(TODAY, invoice.dueDate), group: dueGroup(invoice.dueDate, p.overdue),
      }
    })
    .filter((r) => r.outstanding > 0)
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate) || a.invoice.number.localeCompare(b.invoice.number))
}

export function groupReceivables(rs: Receivable[]): Record<DueGroup, Receivable[]> {
  const out = { overdue: [], due_soon: [], scheduled: [] } as Record<DueGroup, Receivable[]>
  for (const r of rs) out[r.group].push(r)
  return out
}

export const sumOutstanding = (rs: Receivable[]) => round2(rs.reduce((s, r) => s + r.outstanding, 0))

export type CustomerTotal = { customer: string; count: number; outstanding: number; overdue: number; nextDue: string }

export function customerTotals(rs: Receivable[]): CustomerTotal[] {
  const m = new Map<string, CustomerTotal>()
  for (const r of rs) {
    const c = m.get(r.invoice.counterparty) ?? { customer: r.invoice.counterparty, count: 0, outstanding: 0, overdue: 0, nextDue: r.invoice.dueDate }
    c.count++
    c.outstanding = round2(c.outstanding + r.outstanding)
    if (r.overdue) c.overdue = round2(c.overdue + r.outstanding)
    if (r.invoice.dueDate < c.nextDue) c.nextDue = r.invoice.dueDate
    m.set(c.customer, c)
  }
  return [...m.values()].sort((a, b) => b.outstanding - a.outstanding || a.customer.localeCompare(b.customer))
}

// Expected inflow by due week. Overdue invoices are not in the chart: they should be collected now.
export function inflowWeeks(rs: Receivable[]): WeekBucket[] {
  return weekBuckets(rs.filter((r) => !r.overdue).map((r) => ({
    date: r.invoice.dueDate, name: `${r.invoice.counterparty} (${r.invoice.number})`, amount: r.outstanding,
  })))
}

export function inflowSummary(rs: Receivable[]) {
  const weeks = inflowWeeks(rs)
  const beyond = rs.filter((r) => !r.overdue && r.daysToDue > HORIZON_WEEKS * 7)
  return {
    next8Weeks: round2(weeks.reduce((s, w) => s + w.total, 0)),
    overdue: sumOutstanding(rs.filter((r) => r.overdue)),
    beyond: { count: beyond.length, amount: sumOutstanding(beyond) },
  }
}

export { GROUP_ORDER }
