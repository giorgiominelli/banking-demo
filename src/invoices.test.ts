import { invoices, transactions } from './data/seed'
import { resolveException } from './lib'
import { NO_INVOICE_FILTERS, filterInvoices, invoiceSummary, paymentInfo, splitVat } from './invoices'

const inv = (number: string) => invoices.find((i) => i.number === number)!

describe('paymentInfo', () => {
  it('links a paid invoice to its bank movement', () => {
    const p = paymentInfo(inv('2026/114'), transactions)
    expect(p.base).toBe('paid')
    expect(p.movements.map((t) => t.id)).toEqual(['t01'])
    expect(p.overdue).toBe(false)
  })
  it('works for received invoices (money out)', () => {
    expect(paymentInfo(inv('IF-2026/12'), transactions).movements.map((t) => t.id)).toEqual(['t02'])
  })
  it('flags unpaid invoices past their due date as overdue, with the number of days', () => {
    const p = paymentInfo(inv('2026/107'), transactions)
    expect(p.base).toBe('unpaid')
    expect(p.overdue).toBe(true)
    expect(p.daysOverdue).toBe(20)
  })
  it('does not flag invoices that are not due yet', () => {
    expect(paymentInfo(inv('2026/116'), transactions).overdue).toBe(false)
  })
  it('treats rejected invoices as not payable and never overdue', () => {
    const p = paymentInfo(inv('2026/117'), transactions)
    expect(p.base).toBe('na')
    expect(p.overdue).toBe(false)
  })
  it('follows reconciliation: accepting a match marks the invoice paid, or partially paid', () => {
    const after = resolveException(resolveException(transactions, 't11', 'accept'), 't12', 'accept')
    expect(paymentInfo(inv('2026/116'), after).base).toBe('paid')
    const partial = paymentInfo(inv('2026/110'), after)
    expect(partial.base).toBe('partial')
    expect(partial.outstanding).toBe(150)
    expect(partial.overdue).toBe(true)
  })
})

describe('invoice helpers', () => {
  it('splits VAT', () => {
    expect(splitVat(1830, 22)).toEqual({ net: 1500, vat: 330 })
    expect(splitVat(640, 0)).toEqual({ net: 640, vat: 0 })
  })
  it('filters by direction, SDI status, payment and search', () => {
    const n = (f: object) => filterInvoices(invoices, transactions, { ...NO_INVOICE_FILTERS, ...f }).length
    expect(n({})).toBe(25)
    expect(n({ direction: 'received' })).toBe(9)
    expect(n({ sdi: 'rejected' })).toBe(1)
    expect(n({ sdi: 'sent' })).toBe(1)
    expect(n({ payment: 'paid' })).toBe(6)
    expect(n({ payment: 'overdue' })).toBe(5)
    expect(n({ payment: 'open' })).toBe(18)
    expect(n({ query: 'verdi' })).toBe(2)
  })
  it('summarises outstanding amounts and overdue count', () => {
    expect(invoiceSummary(invoices, transactions)).toEqual({ receivables: 38160, payables: 9960.07, overdue: 5 })
  })
})
