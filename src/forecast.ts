import { TODAY, type RecurringCost } from './data/seed'
import { addDays, weekBuckets, type WeekBucket } from './cashflow'
import type { Receivable } from './receivables'
import type { Outflow } from './payables'

export const FORECAST_WEEKS = 13

export type Scenario = 'expected' | 'prudent'
export const SCENARIOS: Scenario[] = ['expected', 'prudent']
export const SCENARIO_LABEL: Record<Scenario, string> = { expected: 'Expected', prudent: 'Prudent' }

// Assumptions, stated on screen so nobody mistakes the forecast for a promise.
export const PRUDENT_DELAY_DAYS = 28 // prudent: customers pay four weeks late
export const OVERDUE_COLLECTION_DAYS = 8 // expected: overdue receivables are collected in week 2
export const SCENARIO_HELP: Record<Scenario, string> = {
  expected: `Receivables are collected on their due date. Overdue receivables are collected in week 2. Payables leave on their payment date; overdue payables are paid in week 1.`,
  prudent: `Receivables arrive ${PRUDENT_DELAY_DAYS / 7} weeks after their due date and overdue receivables are not counted at all. Payables are the same as in the expected scenario.`,
}

const round2 = (n: number) => Math.round(n * 100) / 100
const sum = (xs: { amount: number }[]) => round2(xs.reduce((s, x) => s + x.amount, 0))

export function addMonths(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1 + n, 1))
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last))).toISOString().slice(0, 10)
}

const FREQ_MONTHS = { monthly: 1, quarterly: 3, annual: 12 }

export type ForecastWeek = WeekBucket & { inflow: WeekBucket; outflow: WeekBucket; net: number; closing: number }

export type Forecast = {
  scenario: Scenario
  opening: number
  weeks: ForecastWeek[]
  totalIn: number
  totalOut: number
  closing: number
  low: { week: number; balance: number } // week is 1-based
  excludedOverdue: { count: number; amount: number } // overdue receivables left out (prudent only)
}

// Recurring costs come back every period: the list of outflows only carries the next occurrence, so project the rest.
function projectedRecurring(os: Outflow[], recurring: RecurringCost[]): { date: string; name: string; amount: number }[] {
  const end = addDays(TODAY, FORECAST_WEEKS * 7)
  const out: { date: string; name: string; amount: number }[] = []
  for (const o of os) {
    if (o.kind !== 'recurring') continue
    const rc = recurring.find((r) => r.id === o.id)
    if (!rc) continue
    for (let k = 1; ; k++) {
      const date = addMonths(rc.nextDue, k * FREQ_MONTHS[rc.frequency])
      if (date > end) break
      out.push({ date, name: `${rc.name} (recurring)`, amount: rc.amount })
    }
  }
  return out
}

export function forecast(balance: number, rs: Receivable[], os: Outflow[], recurring: RecurringCost[], scenario: Scenario): Forecast {
  const inEntries = rs.flatMap((r) => {
    const name = `${r.invoice.counterparty} (${r.invoice.number})`
    if (r.overdue) return scenario === 'prudent' ? [] : [{ date: addDays(TODAY, OVERDUE_COLLECTION_DAYS), name, amount: r.outstanding }]
    return [{ date: scenario === 'prudent' ? addDays(r.invoice.dueDate, PRUDENT_DELAY_DAYS) : r.invoice.dueDate, name, amount: r.outstanding }]
  })
  const outEntries = [
    ...os.map((o) => ({ date: o.overdue && !o.scheduledFor ? addDays(TODAY, 1) : o.payDate, name: o.title, amount: o.amount })),
    ...projectedRecurring(os, recurring),
  ]
  const ins = weekBuckets(inEntries, TODAY, FORECAST_WEEKS)
  const outs = weekBuckets(outEntries, TODAY, FORECAST_WEEKS)
  let running = balance
  const weeks: ForecastWeek[] = ins.map((inflow, i) => {
    const outflow = outs[i]
    const net = round2(inflow.total - outflow.total)
    running = round2(running + net)
    return { start: inflow.start, end: inflow.end, total: net, items: [], inflow, outflow, net, closing: running }
  })
  const lowIdx = weeks.reduce((best, w, i) => (w.closing < weeks[best].closing ? i : best), 0)
  const excluded = scenario === 'prudent' ? rs.filter((r) => r.overdue) : []
  return {
    scenario, opening: balance, weeks,
    totalIn: round2(weeks.reduce((s, w) => s + w.inflow.total, 0)),
    totalOut: round2(weeks.reduce((s, w) => s + w.outflow.total, 0)),
    closing: weeks[weeks.length - 1].closing,
    low: { week: lowIdx + 1, balance: weeks[lowIdx].closing },
    excludedOverdue: { count: excluded.length, amount: round2(excluded.reduce((s, r) => s + r.outstanding, 0)) },
  }
}

// Axis for a balance that may dip below zero: a clean step so that there are at most 4 intervals.
export function balanceAxis(min: number, max: number): { lo: number; hi: number; step: number } {
  const steps = [1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000, 200000, 250000, 500000, 1000000]
  const lowest = min
  for (const step of steps) {
    const lo = Math.floor(lowest / step) * step
    const hi = Math.ceil(max / step) * step || step
    if ((hi - lo) / step <= 4) return { lo, hi, step }
  }
  return { lo: lowest, hi: max, step: max - lowest || 1 }
}

