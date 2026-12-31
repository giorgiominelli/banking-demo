import { transactions } from './data/seed'
import { NO_FILTERS, balanceOf, filterTransactions } from './lib'
import * as F from './f24'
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
  // A form with one filled row in the given section on top of the pre-filled contribuente.
  const one = (id: F.SectionId, values: Record<string, string>) => {
    const f = F.emptyF24()
    f.rows.erario = []
    f.rows[id] = [{ ...F.emptyRow(F.sectionDef(id)), ...values }]
    return f
  }
  const erario = (o: Record<string, string>) => one('erario', { code: '1001', year: '2026', debit: '10', ...o })

  it('pre-fills the contribuente from the synthetic company profile', () => {
    const f = F.emptyF24()
    expect(f.taxpayer).toEqual({ name: 'Officina Verde S.r.l.', taxCode: '00000000000', domicile: 'Via delle Industrie 12, 06132 Perugia (PG)', coTaxCode: '', coCode: '' })
    expect(f.paymentDate).toBe('2027-01-04')
    expect(f.rows.erario).toHaveLength(1)
    expect(F.validateF24(f, 1e6).rows).toMatch(/at least one row/) // an untouched form is not a payment
  })
  it('computes section totals (A/B, C/D, E/F, G/H, I/L) and the saldo finale in cents', () => {
    const t = F.f24Totals(F.sampleF24())
    expect(t).toMatchObject({ debit: 5436.7, credit: 100, saldo: 5336.7 })
    expect(t.sections.erario).toEqual({ debit: 3336.5, credit: 100, saldo: 3236.5 })
    expect(t.sections.inps).toEqual({ debit: 1480.2, credit: 0, saldo: 1480.2 })
    expect(t.sections.regioni).toEqual({ debit: 620, credit: 0, saldo: 620 })
    expect(t.sections.imu.saldo).toBe(0)
    expect(F.SECTIONS.map((s) => s.debitLetter + s.creditLetter).join('')).toBe('ABCDEFGHIL')
    expect(F.f24Totals(one('erario', { code: '1001', year: '2026', debit: '0.10' })).saldo).toBe(0.1)
    const f = erario({ debit: '0.10' })
    f.rows.erario.push({ ...F.emptyRow(F.sectionDef('erario')), debit: '0.20' })
    expect(F.f24Totals(f).saldo).toBe(0.3)
  })
  it('accepts the sample and ignores completely empty rows', () => {
    expect(F.validateF24(F.sampleF24(), 1e6)).toEqual({})
    const f = F.sampleF24(); f.rows.imu.push(F.emptyRow(F.sectionDef('imu'))); f.rows.inail.push(F.emptyRow(F.sectionDef('inail')))
    expect(F.validateF24(f, 1e6)).toEqual({})
  })
  it('validates the contribuente and the payment date', () => {
    const f = erario({})
    f.taxpayer = { name: ' ', taxCode: 'abc', domicile: '', coTaxCode: '12345678901', coCode: '' }
    f.paymentDate = '2027-01-03'
    const e = F.validateF24(f, 1e6)
    expect(e['taxpayer.name']).toMatch(/required/)
    expect(e['taxpayer.taxCode']).toMatch(/11 digits/)
    expect(e['taxpayer.domicile']).toMatch(/required/)
    expect(e['taxpayer.coCode']).toMatch(/identification code/)
    expect(e.paymentDate).toMatch(/in the past/)
    expect(F.validateF24({ ...erario({}), paymentDate: '2027-06-30' }, 1e6).paymentDate).toMatch(/60 days/)
    expect(F.validateF24({ ...erario({}), paymentDate: '2027-03-05' }, 1e6)).toEqual({})
    const g = erario({}); g.taxpayer = { ...g.taxpayer, coTaxCode: '', coCode: 'ab' }
    expect(F.validateF24(g, 1e6)['taxpayer.coTaxCode']).toMatch(/tax code of the co-obligated/)
    const h = erario({}); h.taxpayer = { ...h.taxpayer, coTaxCode: 'RSSMRA80A01H501U', coCode: '07' }
    expect(F.validateF24(h, 1e6)).toEqual({})
  })
  it('validates Sezione Erario fields: codice tributo, rateazione, anno and amounts', () => {
    const err = (o: Record<string, string>) => F.validateF24(erario(o), 1e6)
    expect(err({ code: '12' })['erario.0.code']).toMatch(/4 digits/)
    expect(err({ code: '9999' })['erario.0.code']).toMatch(/Unknown codice tributo/)
    expect(err({ year: '' })['erario.0.year']).toMatch(/required/)
    expect(err({ year: '2028' })['erario.0.year']).toMatch(/between 2015 and 2027/)
    expect(err({ year: '2014' })['erario.0.year']).toBeDefined()
    expect(err({ year: '2027' })['erario.0.year']).toBeUndefined()
    expect(err({ rateazione: '12' })['erario.0.rateazione']).toMatch(/4 digits/)
    expect(err({ rateazione: '0012' })['erario.0.rateazione']).toBeUndefined()
    expect(err({ debit: '' })['erario.0.debit']).toMatch(/debito or a credito/)
    expect(err({ credit: '5' })['erario.0.credit']).toMatch(/not both/)
    expect(err({ debit: 'x' })['erario.0.debit']).toMatch(/Invalid amount/)
  })
  it('requires fields only in the sections that are used, with per-section formats', () => {
    const ok = F.validateF24(F.sampleF24(), 1e6)
    expect(ok).toEqual({}) // IMU and INAIL are empty: nothing required there
    const inps = (o: Record<string, string>) => F.validateF24(one('inps', { sede: '5800', causale: 'DM10', matricola: '0123456789', from: '12/2026', to: '12/2026', debit: '10', ...o }), 1e6)
    expect(inps({})).toEqual({})
    expect(inps({ sede: '58' })['inps.0.sede']).toMatch(/4 digits/)
    expect(inps({ causale: '' })['inps.0.causale']).toMatch(/required/)
    expect(inps({ matricola: '' })['inps.0.matricola']).toMatch(/required/)
    expect(inps({ from: '13/2026' })['inps.0.from']).toMatch(/MM\/YYYY/)
    expect(inps({ to: '11/2026' })['inps.0.to']).toMatch(/not be before/)
    const reg = (o: Record<string, string>) => F.validateF24(one('regioni', { regione: '10', code: '3800', year: '2025', debit: '10', ...o }), 1e6)
    expect(reg({})).toEqual({})
    expect(reg({ regione: '99' })['regioni.0.regione']).toMatch(/01–21/)
    expect(reg({ code: '6099' })['regioni.0.code']).toMatch(/Unknown codice tributo/) // 6099 is an Erario code
    const imu = (o: Record<string, string>) => F.validateF24(one('imu', { ente: 'G478', year: '2026', code: '3918', debit: '10', ...o }), 1e6)
    expect(imu({})).toEqual({})
    expect(imu({ ente: 'G4' })['imu.0.ente']).toMatch(/one letter and 3 digits/)
    expect(imu({ acconto: 'true', saldo: 'true' })['imu.0.saldo']).toMatch(/either acconto or saldo/)
    expect(imu({ numImmobili: '1234' })['imu.0.numImmobili']).toBeDefined()
    const inail = (o: Record<string, string>) => F.validateF24(one('inail', { sede: '12345', posizione: '1234567', causale: 'P', debit: '10', ...o }), 1e6)
    expect(inail({})).toEqual({})
    expect(inail({ sede: '1234' })['inail.0.sede']).toMatch(/5 digits/)
    expect(inail({ posizione: 'abc' })['inail.0.posizione']).toMatch(/up to 8 digits/)
    expect(inail({ cc: '123' })['inail.0.cc']).toBeDefined()
    expect(inail({ rif: '1234567' })['inail.0.rif']).toBeDefined()
  })
  it('handles negative, zero and too-large saldo, with simplified demo warnings', () => {
    const credit = erario({ debit: '', credit: '5' })
    expect(F.validateF24(credit, 1e6).saldo).toMatch(/cannot be negative/)
    expect(F.f24Warnings(credit)[0]).toMatch(/Credits exceed debits/)
    expect(F.validateF24(F.sampleF24(), 500).saldo).toMatch(/Insufficient balance/)
    const zero = erario({ debit: '50' }); zero.rows.erario.push({ ...F.emptyRow(F.sectionDef('erario')), code: '6099', year: '2026', credit: '50' })
    expect(F.f24Totals(zero).saldo).toBe(0)
    expect(F.validateF24(zero, 1e6)).toEqual({}) // a saldo zero F24 is valid and must still be filed
    expect(F.isZeroSaldo(zero)).toBe(true)
    expect(F.isZeroSaldo(F.emptyF24())).toBe(false)
    expect(F.ZERO_SALDO_NOTE).toMatch(/must still be filed/)
    const big = erario({ debit: '', credit: '6000' }); big.rows.erario.push({ ...F.emptyRow(F.sectionDef('erario')), code: '1001', year: '2026', debit: '7000' })
    expect(F.f24Warnings(big).join(' ')).toMatch(/simplified demo threshold/)
    expect(F.f24Warnings(F.sampleF24())).toEqual([])
  })
  it('builds a review with one table per used section and a flat receipt summary', () => {
    const rv = F.f24Review(F.sampleF24())
    expect(rv.sections.map((s) => s.title)).toEqual(['Sezione Erario', 'Sezione INPS', 'Sezione Regioni'])
    expect(rv.sections[0].head).toEqual(['Codice tributo', 'Rateazione / regione / prov. / mese rif.', 'Anno di riferimento', 'Importo a debito', 'Importo a credito'])
    expect(rv.sections[0].rows[0]).toEqual(['6012 – IVA – versamento mensile, dicembre', '0012', '2026', '€ 1.860,00', '–'])
    expect(rv.taxpayer[0]).toEqual(['Contribuente', 'Officina Verde S.r.l.'])
    expect(rv.totals.saldo).toBe(5336.7)
    expect(F.summarizeF24(F.sampleF24()).map((r) => r[0])).toEqual([
      'Contribuente', 'Tax code', 'Fiscal domicile', 'Data di versamento', 'Sezione Erario', 'Sezione INPS', 'Sezione Regioni', 'Totale a debito', 'Totale a credito', 'Saldo finale',
    ])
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
    const d = F.buildF24(F.sampleF24(), txs); txs = [d.tx, ...txs]
    const e = P.buildPagoPA(P.SAMPLE_PAGOPA, txs); txs = [e.tx, ...txs]
    expect([a, b, c, d, e].map((x) => x.receipt.reference)).toEqual([
      'SEPA-20270104-0001', 'INST-20270104-0001', 'SEPA-20270104-0002', 'F24-20270104-0001', 'PPA-20270104-0001',
    ])
    expect(new Set(txs.map((t) => t.id)).size).toBe(txs.length)
    expect(d.tx).toMatchObject({ description: 'F24 – 6012, 1001, 1040, 6099, DM10, 3800', amount: -5336.7, category: 'Taxes', status: 'to_reconcile' })
    expect(e.tx).toMatchObject({ counterparty: 'Comune di Esempio', amount: -186 })
    expect(balanceOf(txs)).toBeCloseTo(balanceOf(transactions) - 250 * 3 - 5336.7 - 186, 2)
    expect(filterTransactions(txs, { ...NO_FILTERS, query: 'F24-20270104' }).map((t) => t.id)).toEqual([d.tx.id])
  })
})
