import { NO_FILTERS, axisEur, balanceOf, eur, filterTransactions, formatNumber, monthSummary, pctText, resolveException } from './lib'
import { TODAY, dailyBalance, transactions } from './data/seed'

describe('Italian number formats', () => {
  it('formats amounts as \u20AC 43.437,95 with dot thousands and comma decimals', () => {
    expect(eur(43437.95)).toBe('\u20AC 43.437,95')
    expect(eur(0)).toBe('\u20AC 0,00')
    expect(eur(1234567.5)).toBe('\u20AC 1.234.567,50')
    expect(eur(999.999)).toBe('\u20AC 1.000,00')
  })
  it('puts the minus sign before the euro sign and never shows -0', () => {
    expect(eur(-1800)).toBe('-\u20AC 1.800,00')
    expect(eur(-0.004)).toBe('\u20AC 0,00')
  })
  it('formats plain numbers, percentages and chart axis labels', () => {
    expect(formatNumber(1234.5)).toBe('1.234,50')
    expect(formatNumber(10000, 0)).toBe('10.000')
    expect(pctText(39)).toBe('39,0%')
    expect(axisEur(45000)).toBe('\u20AC 45.000')
    expect(axisEur(-5000)).toBe('-\u20AC 5.000')
    expect(axisEur(0)).toBe('\u20AC 0')
  })
})

describe('demo date and balance series', () => {
  it('the demo date is Monday 4 January 2027, with nothing booked in January yet', () => {
    expect(TODAY).toBe('2027-01-04')
    expect(new Date(TODAY).getUTCDay()).toBe(1)
    expect(transactions.filter((t) => t.date >= '2027-01-01')).toHaveLength(0)
  })
  it('daily balance runs from 1 December to the demo date and ends on the current balance', () => {
    const s = dailyBalance()
    expect(s).toHaveLength(35)
    expect(s[0]).toEqual({ date: '2026-12-01', balance: 31235.5 })
    expect(s.at(-1)).toEqual({ date: '2027-01-04', balance: 43437.95 })
    expect(s.at(-1)!.balance).toBe(balanceOf(transactions))
  })
  it('summarises one month only', () => {
    expect(monthSummary(transactions, '2026-12')).toMatchObject({ income: 23580, expenses: 11392.05, net: 12187.95 })
    expect(monthSummary(transactions, '2027-01')).toMatchObject({ income: 0, expenses: 0, net: 0 })
  })
})

describe('filterTransactions', () => {
  it('returns everything with no filters', () => {
    expect(filterTransactions(transactions, NO_FILTERS)).toHaveLength(transactions.length)
  })
  it('searches description, counterparty and category, case-insensitively', () => {
    expect(filterTransactions(transactions, { ...NO_FILTERS, query: 'ROSSI' }).map((t) => t.id)).toEqual(['t01', 't14'])
    expect(filterTransactions(transactions, { ...NO_FILTERS, query: 'pagopa' }).map((t) => t.id)).toEqual(['t06'])
  })
  it('combines status, category and direction filters', () => {
    const r = filterTransactions(transactions, { ...NO_FILTERS, status: 'exception', direction: 'in' })
    expect(r.map((t) => t.id)).toEqual(['t11', 't12'])
    expect(filterTransactions(transactions, { ...NO_FILTERS, category: 'Taxes', direction: 'out' })).toHaveLength(2)
  })
})

describe('resolveException', () => {
  it('accept reconciles the movement with the suggested invoice', () => {
    const t = resolveException(transactions, 't11', 'accept').find((x) => x.id === 't11')!
    expect(t.status).toBe('reconciled')
    expect(t.matchedInvoice).toBe('2026/116')
    expect(t.suggestion).toBeUndefined()
  })
  it('reject sends the movement back to "to reconcile"', () => {
    const t = resolveException(transactions, 't12', 'reject').find((x) => x.id === 't12')!
    expect(t.status).toBe('to_reconcile')
    expect(t.suggestion).toBeUndefined()
  })
  it('ignores non-exception movements and does not mutate the input', () => {
    expect(resolveException(transactions, 't01', 'reject')).toEqual(transactions)
    expect(transactions.find((x) => x.id === 't11')!.status).toBe('exception')
  })
})
