import { invoices, recurringCosts, taxDeadlines, transactions } from './data/seed'
import { resolveException } from './lib'
import { categoryBreakdown, groupOutflows, outflowSummary, outflowWeeks, outflows, scheduleDate, sumAmount } from './payables'

const build = (scheduled: Record<string, string> = {}, txs = transactions) => outflows(invoices, txs, scheduled, recurringCosts, taxDeadlines)
const titles = (os: ReturnType<typeof build>) => os.map((o) => o.title)

describe('outflows', () => {
  const os = build()
  it('combines supplier invoices, recurring costs and F24 deadlines, earliest due first', () => {
    expect(os).toHaveLength(16)
    expect(new Set(os.map((o) => o.kind))).toEqual(new Set(['supplier_invoice', 'recurring', 'tax']))
    expect(os.map((o) => o.dueDate)).toEqual([...os.map((o) => o.dueDate)].sort())
    expect(titles(os)).toContain('F24 – withholdings, December')
  })
  it('groups by overdue, due soon and scheduled', () => {
    const g = groupOutflows(os)
    expect(titles(g.overdue)).toEqual(['Nuvola Demo Ltd – NV-2026/553', 'Energia Demo S.p.A. – EN-2026/0841', 'Forniture Ufficio Demo S.r.l. – FP-2026/1187'])
    expect(g.due_soon).toHaveLength(6)
    expect(g.scheduled).toHaveLength(7)
    expect([g.overdue, g.due_soon, g.scheduled].map(sumAmount)).toEqual([3150.47, 8784.1, 10820.3])
  })
  it('builds the 8-week outlook (overdue excluded) with F24 taxes inside it', () => {
    expect(outflowWeeks(os).map((w) => w.total)).toEqual([2234.5, 6549.6, 1469.9, 0, 1800, 0, 4560, 0])
    expect(outflowSummary(os)).toEqual({ overdue: 3150.47, next8Weeks: 16614, taxes: 1920, beyond: { count: 2, amount: 2990.4 } })
  })
  it('breaks expenses down by category, largest first', () => {
    const c = categoryBreakdown(os)
    expect(c.slice(0, 5).map((x) => [x.category, x.amount])).toEqual([['Payroll', 5400], ['Marketing', 3600], ['Rent', 3600], ['Office', 2480], ['Taxes', 1920]])
    expect(c.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1, 6)
    expect(c.at(-1)!.category).toBe('Bank fees')
  })
})

describe('scheduling a payment', () => {
  it('schedules overdue items for tomorrow and others for their due date', () => {
    const g = groupOutflows(build())
    expect(scheduleDate(g.overdue[0])).toBe('2027-01-05')
    expect(scheduleDate(g.due_soon.find((o) => o.title === 'Payroll')!)).toBe('2027-01-12')
  })
  it('moves a scheduled overdue item to "scheduled" and into the outlook at its payment date', () => {
    const os = build({ r03: '2027-01-05' })
    const g = groupOutflows(os)
    expect([g.overdue.length, g.due_soon.length, g.scheduled.length]).toEqual([2, 6, 8])
    expect(outflowSummary(os)).toMatchObject({ overdue: 2900.57, next8Weeks: 16863.9 })
    expect(outflowWeeks(os)[0].total).toBe(2484.4)
  })
})

describe('reconciliation', () => {
  it('a reconciled supplier payment stops being payable', () => {
    const after = build({}, resolveException(transactions, 't13', 'accept'))
    expect(titles(after)).not.toContain('Energia Demo S.p.A. – EN-2026/0841')
    expect(outflowSummary(after).overdue).toBe(2729.9)
  })
})
