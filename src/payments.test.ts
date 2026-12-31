import { transactions } from './data/seed'
import { NO_FILTERS, balanceOf, filterTransactions } from './lib'
import * as P from './payments'

describe('parseAmount', () => {
  it('accepts dot or comma decimals and rejects junk', () => {
    expect([P.parseAmount('120'), P.parseAmount('120.5'), P.parseAmount('120,50')]).toEqual([120, 120.5, 120.5])
    expect([P.parseAmount('abc'), P.parseAmount('1.234'), P.parseAmount(''), P.parseAmount('-5')]).toEqual([null, null, null, null])
  })
})

describe('ibanError', () => {
  it('accepts valid IBANs regardless of spaces and case', () => {
    expect(P.ibanError('IT22Y9999900000000000012345')).toBeNull()
    expect(P.ibanError('it22 y999 9900 0000 0000 0012 345')).toBeNull()
    expect(P.ibanError('DE97999999990000012345')).toBeNull()
  })
  it('explains each kind of failure', () => {
    expect(P.ibanError('')).toBe('IBAN is required.')
    expect(P.ibanError('12345')).toMatch(/format is invalid/)
    expect(P.ibanError('XX22Y9999900000000000012345')).toMatch(/not supported/)
    expect(P.ibanError('IT22Y999990000000000001234')).toMatch(/must be 27 characters \(found 26\)/)
    expect(P.ibanError('IT23Y9999900000000000012345')).toBe('IBAN check digits are invalid.')
  })
})

describe('transfer', () => {
  it('validates required fields, balance and the instant limit', () => {
    expect(P.validateTransfer(P.SAMPLE_TRANSFER, 1000)).toEqual({})
    expect(Object.keys(P.validateTransfer(P.EMPTY_TRANSFER, 1000)).sort()).toEqual(['amount', 'iban', 'name'])
    expect(P.validateTransfer({ ...P.SAMPLE_TRANSFER, amount: '5000' }, 1000).amount).toMatch(/Insufficient balance/)
    expect(P.validateTransfer({ ...P.SAMPLE_TRANSFER, mode: 'instant', amount: '100000.01' }, 1e9).amount).toMatch(/limited to/)
    expect(P.validateTransfer({ ...P.SAMPLE_TRANSFER, causale: 'x'.repeat(141) }, 1000).causale).toMatch(/140/)
  })
})

describe('F24', () => {
  const row = (o: Partial<P.F24Row>) => ({ rows: [{ ...P.EMPTY_F24_ROW, code: '1001', period: '2026', debit: '10', ...o }] })
  it('computes debit, credit and saldo in cents', () => {
    expect(P.f24Totals(P.SAMPLE_F24)).toEqual({ debit: 960, credit: 100, saldo: 860 })
    expect(P.f24Totals({ rows: [{ ...P.EMPTY_F24_ROW, debit: '0.10' }, { ...P.EMPTY_F24_ROW, debit: '0.20' }] }).saldo).toBe(0.3)
  })
  it('validates codice tributo, periodo and amounts per row', () => {
    expect(P.validateF24(P.SAMPLE_F24, 1000)).toEqual({})
    expect(P.validateF24(row({ code: '12' }), 1e6)['code.0']).toMatch(/4 digits/)
    expect(P.validateF24(row({ code: '9999' }), 1e6)['code.0']).toMatch(/Unknown codice tributo/)
    expect(P.validateF24(row({ period: '13/2026' }), 1e6)['period.0']).toBeDefined()
    expect(P.validateF24(row({ period: '2027' }), 1e6)['period.0']).toBeDefined()
    expect(P.validateF24(row({ period: '03/2026' }), 1e6)['period.0']).toBeUndefined()
    expect(P.validateF24(row({ debit: '' }), 1e6)['debit.0']).toMatch(/debito or a credito/)
    expect(P.validateF24(row({ credit: '5' }), 1e6)['credit.0']).toMatch(/not both/)
    expect(P.validateF24(row({ debit: 'x' }), 1e6)['debit.0']).toMatch(/Invalid amount/)
    expect(P.validateF24({ rows: [] }, 1e6).rows).toMatch(/at least one row/)
  })
  it('rejects a saldo that is not positive or exceeds the balance', () => {
    expect(P.validateF24(row({ debit: '', credit: '5' }), 1e6).saldo).toMatch(/greater than zero/)
    expect(P.validateF24(P.SAMPLE_F24, 500).saldo).toMatch(/Insufficient balance/)
  })
})

describe('PagoPA', () => {
  it('validates notice code, creditor tax code and amount', () => {
    expect(P.validatePagoPA(P.SAMPLE_PAGOPA, 1000)).toEqual({})
    expect(Object.keys(P.validatePagoPA(P.EMPTY_PAGOPA, 1000)).sort()).toEqual(['amount', 'notice', 'taxCode'])
    expect(P.validatePagoPA({ ...P.SAMPLE_PAGOPA, notice: '123' }, 1000).notice).toMatch(/18 digits/)
  })
  it('checks known notices against creditor and amount, and accepts unknown ones', () => {
    expect(P.validatePagoPA({ ...P.SAMPLE_PAGOPA, amount: '200' }, 1000).amount).toMatch(/does not match the notice \(€ 186,00 due\)/)
    expect(P.validatePagoPA({ ...P.SAMPLE_PAGOPA, taxCode: '99999999999' }, 1000).taxCode).toMatch(/does not match/)
    expect(P.validatePagoPA({ notice: '301000000000000099', taxCode: '12345678901', amount: '10' }, 1000)).toEqual({})
  })
})

describe('PagoPA QR and PDF intake', () => {
  it('parses a PagoPA QR payload into notice code, creditor tax code and amount', () => {
    const r = P.parsePagoPAQr('PAGOPA|002|301000000000000002|99999999901|18600')
    expect(r).toEqual({ ok: true, form: { notice: '3010 0000 0000 0000 02', taxCode: '99999999901', amount: '186.00' } })
    expect(P.parsePagoPAQr('  PAGOPA|002|301000000000000003|99999999902|5  ')).toMatchObject({ ok: true, form: { amount: '0.05' } })
  })
  it('rejects QR codes that are not PagoPA or are incomplete', () => {
    expect(P.parsePagoPAQr('https://example.org')).toEqual({ ok: false, error: 'This QR code is not a PagoPA notice.' })
    const bad = P.parsePagoPAQr('PAGOPA|002|123|99999999901|18600')
    expect(bad.ok).toBe(false)
    expect(!bad.ok && bad.error).toMatch(/incomplete or unreadable/)
    expect(P.parsePagoPAQr('PAGOPA|002|301000000000000002|99999999901|abc')).toMatchObject({ ok: false })
    expect(P.parsePagoPAQr('')).toMatchObject({ ok: false })
  })
  it('sample QR and sample PDF values are valid and match the demo directory', () => {
    const qr = P.parsePagoPAQr(P.SAMPLE_QR_PAYLOAD)
    expect(qr.ok && P.validatePagoPA(qr.form, 1000)).toEqual({})
    expect(P.validatePagoPA(P.SAMPLE_PDF_FORM, 1000)).toEqual({})
    expect(P.findNotice(P.SAMPLE_QR_PAYLOAD.split('|')[2])?.amount).toBe(96.4)
  })
  it('only accepts non-empty PDF files within the size limit', () => {
    expect(P.pdfFileError({ name: 'avviso.pdf', type: 'application/pdf', size: 1200 })).toBeNull()
    expect(P.pdfFileError({ name: 'AVVISO.PDF', type: '', size: 1200 })).toBeNull()
    expect(P.pdfFileError({ name: 'notes.txt', type: 'text/plain', size: 10 })).toMatch(/not a PDF/)
    expect(P.pdfFileError({ name: 'a.pdf', type: 'application/pdf', size: 0 })).toMatch(/empty/)
    expect(P.pdfFileError({ name: 'a.pdf', type: 'application/pdf', size: P.MAX_PDF_BYTES + 1 })).toMatch(/10 MB/)
  })
})

describe('building payments', () => {
  it('creates uniquely referenced "to reconcile" movements and lowers the balance', () => {
    let txs = transactions
    const a = P.buildTransfer(P.SAMPLE_TRANSFER, txs); txs = [a.tx, ...txs]
    const b = P.buildTransfer({ ...P.SAMPLE_TRANSFER, mode: 'instant' }, txs); txs = [b.tx, ...txs]
    const c = P.buildTransfer(P.SAMPLE_TRANSFER, txs); txs = [c.tx, ...txs]
    const d = P.buildF24(P.SAMPLE_F24, txs); txs = [d.tx, ...txs]
    const e = P.buildPagoPA(P.SAMPLE_PAGOPA, txs); txs = [e.tx, ...txs]
    expect([a, b, c, d, e].map((x) => x.receipt.reference)).toEqual([
      'SEPA-20270104-0001', 'INST-20270104-0001', 'SEPA-20270104-0002', 'F24-20270104-0001', 'PPA-20270104-0001',
    ])
    expect(new Set(txs.map((t) => t.id)).size).toBe(txs.length)
    expect(d.tx).toMatchObject({ description: 'F24 – 1001, 1040, 6099', amount: -860, category: 'Taxes', status: 'to_reconcile' })
    expect(e.tx).toMatchObject({ counterparty: 'Comune di Esempio', amount: -186 })
    expect(balanceOf(txs)).toBeCloseTo(balanceOf(transactions) - 250 * 3 - 860 - 186, 2)
    expect(filterTransactions(txs, { ...NO_FILTERS, query: 'F24-20270104' }).map((t) => t.id)).toEqual([d.tx.id])
  })
})
