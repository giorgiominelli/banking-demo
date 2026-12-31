import { TODAY, type Invoice, type RecurringCost, type TaxDeadline, type Tx } from './data/seed'
import { daysBetween, paymentInfo } from './invoices'
import { HORIZON_WEEKS, addDays, dueGroup, weekBuckets, type DueGroup, type WeekBucket } from './cashflow'

export type OutflowKind = 'supplier_invoice' | 'recurring' | 'tax'
export const KIND_LABEL: Record<OutflowKind, string> = { supplier_invoice: 'Supplier invoice', recurring: 'Recurring cost', tax: 'F24 tax' }
const FREQ_LABEL = { monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annual' }

export type Outflow = {
  id: string
  kind: OutflowKind
  title: string
  detail: string
  category: string
  amount: number // still to pay
  dueDate: string
  scheduledFor?: string // set by the user ("Schedule payment")
  payDate: string // when the money is expected to leave: scheduledFor, otherwise the due date
  overdue: boolean
  daysOverdue: number
  daysToDue: number
  group: DueGroup
}

const round2 = (n: number) => Math.round(n * 100) / 100
const sum = (os: { amount: number }[]) => round2(os.reduce((s, o) => s + o.amount, 0))

function make(base: Pick<Outflow, 'id' | 'kind' | 'title' | 'detail' | 'category' | 'amount' | 'dueDate'>, scheduled: Record<string, string>): Outflow {
  const overdue = base.dueDate < TODAY
  const scheduledFor = scheduled[base.id]
  return {
    ...base, scheduledFor, payDate: scheduledFor ?? base.dueDate, overdue,
    daysOverdue: overdue ? daysBetween(base.dueDate, TODAY) : 0, daysToDue: daysBetween(TODAY, base.dueDate),
    group: dueGroup(base.dueDate, overdue, scheduledFor !== undefined),
  }
}

// Supplier invoices still to pay + recurring costs + F24 deadlines, earliest due date first.
export function outflows(invs: Invoice[], txs: Tx[], scheduled: Record<string, string>, recurring: RecurringCost[], taxes: TaxDeadline[]): Outflow[] {
  const items: Outflow[] = []
  for (const i of invs) {
    if (i.direction !== 'received' || i.sdiStatus === 'rejected') continue
    const p = paymentInfo(i, txs)
    if (p.outstanding <= 0) continue
    items.push(make({ id: i.id, kind: 'supplier_invoice', title: `${i.counterparty} – ${i.number}`, detail: i.description, category: i.category ?? 'Other', amount: p.outstanding, dueDate: i.dueDate }, scheduled))
  }
  for (const r of recurring) {
    items.push(make({ id: r.id, kind: 'recurring', title: r.name, detail: `${FREQ_LABEL[r.frequency]} · ${r.supplier}`, category: r.category, amount: r.amount, dueDate: r.nextDue }, scheduled))
  }
  for (const t of taxes) {
    items.push(make({ id: t.id, kind: 'tax', title: t.name, detail: `Codici tributo ${t.codes.join(', ')} · estimate`, category: 'Taxes', amount: t.amount, dueDate: t.dueDate }, scheduled))
  }
  return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title))
}

export function groupOutflows(os: Outflow[]): Record<DueGroup, Outflow[]> {
  const out = { overdue: [], due_soon: [], scheduled: [] } as Record<DueGroup, Outflow[]>
  for (const o of os) out[o.group].push(o)
  return out
}

export const sumAmount = sum

// Date the payment is scheduled for when the user clicks "Schedule payment": tomorrow if already overdue, else the due date.
export const scheduleDate = (o: Outflow) => (o.overdue ? addDays(TODAY, 1) : o.dueDate)

// Overdue items nobody has scheduled yet are "pay now": they are not part of the 8-week outlook.
const outlook = (os: Outflow[]) => os.filter((o) => !(o.overdue && !o.scheduledFor))
const withinWindow = (date: string) => { const d = daysBetween(TODAY, date); return d >= 0 && d <= HORIZON_WEEKS * 7 }

export function outflowWeeks(os: Outflow[]): WeekBucket[] {
  return weekBuckets(outlook(os).map((o) => ({ date: o.payDate, name: o.title, amount: o.amount })))
}

export function outflowSummary(os: Outflow[]) {
  const planned = outlook(os)
  const inWindow = planned.filter((o) => withinWindow(o.payDate))
  const beyond = planned.filter((o) => daysBetween(TODAY, o.payDate) > HORIZON_WEEKS * 7)
  return {
    overdue: sum(os.filter((o) => o.group === 'overdue')),
    next8Weeks: sum(inWindow),
    taxes: sum(inWindow.filter((o) => o.kind === 'tax')),
    beyond: { count: beyond.length, amount: sum(beyond) },
  }
}

export type CategoryShare = { category: string; amount: number; share: number }

// Overdue (unscheduled) plus everything leaving in the next 8 weeks, by category.
export function categoryBreakdown(os: Outflow[]): CategoryShare[] {
  const scope = os.filter((o) => (o.overdue && !o.scheduledFor) || withinWindow(o.payDate))
  const total = sum(scope)
  const m = new Map<string, number>()
  for (const o of scope) m.set(o.category, round2((m.get(o.category) ?? 0) + o.amount))
  return [...m.entries()]
    .map(([category, amount]) => ({ category, amount, share: total ? amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category))
}
