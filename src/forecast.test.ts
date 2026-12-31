import { invoices, recurringCosts, taxDeadlines, transactions } from './data/seed'
import { balanceOf } from './lib'
import { receivables } from './receivables'
import { outflows } from './payables'
import { addMonths, balanceAxis, forecast } from './forecast'

const rs = receivables(invoices, transactions)
const build = (scenario: 'expected' | 'prudent', scheduled: Record<string, string> = {}) =>
  forecast(balanceOf(transactions), rs, outflows(invoices, transactions, scheduled, recurringCosts, taxDeadlines), recurringCosts, scenario)

describe('forecast', () => {
  it('expected scenario: 13 weeks starting from the current balance', () => {
    const f = build('expected')
    expect(f.weeks).toHaveLength(13)
    expect(f.opening).toBe(43437.95)
    expect(f.weeks[0]).toMatchObject({ start: '2027-01-05', end: '2027-01-11' })
    expect(f.weeks[0]).toMatchObject({ net: 825.03, closing: 44262.98 })
    expect(f.weeks[1].inflow.total).toBe(9450) // 5,400 due + 4,050 overdue collected in week 2
    expect(f.weeks[1].closing).toBe(47163.38)
    expect(f.totalIn).toBe(38160)
    expect(f.totalOut).toBe(38538.17)
    expect(f.closing).toBe(43059.78)
    expect(f.low).toEqual({ week: 13, balance: 43059.78 }) // the lowest point is the last week
    expect(f.excludedOverdue).toEqual({ count: 0, amount: 0 })
  })
  it('closing balance is the opening balance plus the running net', () => {
    const f = build('expected')
    expect(Math.round((f.opening + f.totalIn - f.totalOut) * 100) / 100).toBe(f.closing)
    let run = f.opening
    for (const w of f.weeks) { run = Math.round((run + w.net) * 100) / 100; expect(w.closing).toBe(run) }
  })
  it('prudent scenario delays receivables by 4 weeks and drops overdue ones', () => {
    const f = build('prudent')
    expect(f.totalIn).toBe(34110)
    expect(f.totalOut).toBe(38538.17) // payables are the same in both scenarios
    expect(f.closing).toBe(39009.78)
    expect(f.low).toEqual({ week: 11, balance: 29324.28 })
    expect(f.excludedOverdue).toEqual({ count: 2, amount: 4050 })
    expect(f.weeks[0].inflow.total).toBe(0)
  })
  it('prudent is never above expected at the end of any week', () => {
    const e = build('expected'), p = build('prudent')
    e.weeks.forEach((w, i) => expect(p.weeks[i].closing).toBeLessThanOrEqual(w.closing))
  })
  it('projects recurring costs after their next occurrence', () => {
    const f = build('expected')
    const payrollRuns = f.weeks.flatMap((w) => w.outflow.items).filter((i) => i.name.startsWith('Payroll'))
    expect(payrollRuns.map((i) => i.amount)).toEqual([5400, 5400, 5400]) // 12 Jan, 12 Feb, 12 Mar
  })
  it('follows payments scheduled in Expenses', () => {
    const f = build('expected', { rc1: '2027-02-01' })
    expect(f.weeks[0].outflow.total).toBe(5384.97)
    expect(f.weeks[1].outflow.items.map((i) => i.name)).not.toContain('Payroll') // 12 Jan run moved away
    expect(f.weeks[3].outflow.items.map((i) => i.name)).toContain('Payroll') // 26 Jan - 1 Feb
  })
  it('addMonths clamps to the end of the month', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2027-11-15', 3)).toBe('2028-02-15')
  })
  it('balanceAxis gives clean ticks and includes negative values', () => {
    expect(balanceAxis(39752.98, 56678.98)).toEqual({ lo: 30000, hi: 60000, step: 10000 })
    expect(balanceAxis(-3200, 8000)).toEqual({ lo: -5000, hi: 10000, step: 5000 })
  })
})
