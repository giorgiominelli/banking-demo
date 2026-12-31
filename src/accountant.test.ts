import { invoices, transactions } from './data/seed'
import { resolveException } from './lib'
import { csvCell, exportFiles, f24Csv, f24Receipts, invoicesCsv, movementsCsv, sharedSummary, toCsv } from './accountant'

describe('csv', () => {
  it('quotes separators, quotes and line breaks', () => {
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell('two\nlines')).toBe('"two\nlines"')
    expect(csvCell(undefined)).toBe('')
  })
  it('neutralises spreadsheet formulas in text but keeps negative numbers', () => {
    expect(csvCell('=1+1')).toBe("'=1+1")
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)")
    expect(csvCell('-cmd')).toBe("'-cmd")
    expect(csvCell(-5)).toBe('-5.00')
    expect(csvCell(1830)).toBe('1830.00')
  })
  it('joins rows with CRLF and ends with a line break', () => {
    expect(toCsv(['a', 'b'], [[1, 'x']])).toBe('a,b\r\n1.00,x\r\n')
  })
})

describe('export package', () => {
  it('movements: one row per movement', () => {
    const f = movementsCsv(transactions)
    const lines = f.content.trim().split('\r\n')
    expect(f.name).toBe('movements-2027-01-04.csv')
    expect(f.rows).toBe(17)
    expect(lines).toHaveLength(18)
    expect(lines[0]).toBe('id,date,description,counterparty,category,amount_eur,reconciliation,matched_invoice,reference,virtual_iban')
    expect(lines[1]).toBe('t11,2026-12-30,Bonifico – unclear reference,Gialli Impianti S.r.l.,Customer payment,1830.00,Exception,,,vi5')
  })
  it('invoices: net, VAT, SDI and payment status', () => {
    const f = invoicesCsv(invoices, transactions)
    const lines = f.content.trim().split('\r\n')
    expect(f.rows).toBe(25)
    expect(lines[1]).toBe('2026/120,issued,2027-01-04,2027-03-02,Bianchi Servizi S.p.A.,Annual support contract,,7868.85,22,1731.15,9600.00,Sent,9100000120,Unpaid,0.00,9600.00')
    expect(f.content).toContain('Rejected')
  })
  it('F24 receipts: only F24 payments, amount as a positive number', () => {
    expect(f24Receipts(transactions).map((t) => t.id)).toEqual(['t03'])
    const f = f24Csv(transactions)
    expect(f.rows).toBe(1)
    expect(f.content.trim().split('\r\n')[1]).toBe('t03,2026-12-24,,F24 – VAT Q4,Agenzia Entrate (demo),2350.40,Reconciled')
  })
  it('contains three files', () => {
    expect(exportFiles(transactions, invoices).map((f) => f.label)).toEqual(['Movements', 'Invoices', 'F24 receipts'])
  })
})

describe('sharedSummary', () => {
  it('counts movements, invoices and F24 receipts', () => {
    const s = sharedSummary(transactions, invoices)
    expect(s.movements).toEqual({ count: 17, reconciled: 10, open: 7 })
    expect(s.invoices).toEqual({ count: 25, issued: 16, received: 9, rejected: 1 })
    expect(s.f24).toEqual({ count: 1, total: 2350.4 })
  })
  it('flags open movements and SDI rejections', () => {
    const s = sharedSummary(transactions, invoices)
    expect(s.checks.map((c) => [c.id, c.ok])).toEqual([['recon', false], ['sdi', false], ['f24', true]])
    expect(s.checks[0].detail).toBe('7 movements still open (3 exceptions). The accountant sees them as unmatched.')
    expect(s.checks[1].detail).toContain('2026/117')
  })
  it('follows reconciliation', () => {
    const s = sharedSummary(resolveException(transactions, 't11', 'accept'), invoices)
    expect(s.movements.open).toBe(6)
    expect(s.checks[0].detail).toContain('6 movements still open (2 exceptions)')
  })
})
