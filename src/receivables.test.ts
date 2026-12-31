import { invoices, transactions } from './data/seed'
import { resolveException } from './lib'
import { addDays, niceTop, shortDate, weekBuckets } from './cashflow'
import { customerTotals, groupReceivables, inflowSummary, inflowWeeks, receivables, sumOutstanding } from './receivables'

const nums = (rs: ReturnType<typeof receivables>) => rs.map((r) => r.invoice.number)

describe('cashflow helpers', () => {
  it('adds days and formats short dates', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-12-31', 56)).toBe('2027-02-25')
    expect(shortDate('2027-01-08')).toBe('8 Jan')
  })
  it('rounds chart axes to clean values', () => {
    expect([10330, 0, 5000, 8250, 950, 1300].map(niceTop)).toEqual([12000, 1000, 5000, 10000, 1000, 1600])
  })
  it('buckets by week and ignores dates outside the 8 weeks', () => {
    const totals = weekBuckets([
      { date: '2027-01-04', name: 'today', amount: 1 }, { date: '2027-03-01', name: 'last day', amount: 2 },
      { date: '2027-03-02', name: 'too late', amount: 4 }, { date: '2027-01-03', name: 'past', amount: 8 },
    ]).map((b) => b.total)
    expect(totals).toEqual([1, 0, 0, 0, 0, 0, 0, 2])
  })
})

describe('receivables', () => {
  const rs = receivables(invoices, transactions)
  it('groups invoices to collect by status and leaves out rejected ones', () => {
    const g = groupReceivables(rs)
    expect(nums(g.overdue)).toEqual(['2026/107', '2026/110'])
    expect(nums(g.due_soon)).toEqual(['2026/119', '2026/116', '2026/113', '2026/115'])
    expect(nums(g.scheduled)).toEqual(['2026/108', '2026/118', '2026/111', '2026/106', '2026/120'])
    expect(nums(rs)).not.toContain('2026/117')
    expect(sumOutstanding(rs)).toBe(38160)
    expect(sumOutstanding(g.overdue)).toBe(4050)
  })
  it('builds the 8-week expected inflow, excluding overdue and flagging what falls beyond', () => {
    const w = inflowWeeks(rs)
    expect(w.map((x) => x.total)).toEqual([6210, 5400, 2750, 2150, 6100, 0, 0, 1900])
    expect(w[0].start).toBe('2027-01-05')
    expect(w[7].end).toBe('2027-03-01')
    expect(inflowSummary(rs)).toEqual({ next8Weeks: 24510, overdue: 4050, beyond: { count: 1, amount: 9600 } })
  })
  it('totals by customer, largest first', () => {
    const c = customerTotals(rs)
    expect(c.slice(0, 3).map((x) => [x.customer, x.outstanding])).toEqual([
      ['Bianchi Servizi S.p.A.', 15000], ['Costa Verde Turismo S.r.l.', 8250], ['Gialli Impianti S.r.l.', 4580],
    ])
    expect(c.find((x) => x.customer === 'Rossi Forniture S.n.c.')).toEqual({
      customer: 'Rossi Forniture S.n.c.', count: 2, outstanding: 3680, overdue: 2400, nextDue: '2026-12-15',
    })
  })
  it('follows reconciliation: accepted matches stop being receivable, partial payments leave a balance', () => {
    const after = receivables(invoices, resolveException(resolveException(transactions, 't11', 'accept'), 't12', 'accept'))
    expect(nums(after)).not.toContain('2026/116')
    expect(after.find((r) => r.invoice.number === '2026/110')!.outstanding).toBe(150)
  })
})
