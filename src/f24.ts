// F24 ordinario, guided form. Own layout following the structure of the F24 (contribuente, data di versamento,
// then the five sections); no official artwork. Everything here is a DEMO: the catalogues are tiny and must be
// checked against the official tables before any real use.
//
// Written in erasable TypeScript only: demo.html embeds the JavaScript generated from this file (types stripped),
// so the React app and the single-file demo run exactly the same rules.
import { eur } from './lib'
import { TODAY, companyProfile, type Tx } from './data/seed'
import { cents, makeReceipt, nextId, nextReference, parseAmount, type Built, type Errors } from './payments'

export type SectionId = 'erario' | 'inps' | 'regioni' | 'imu' | 'inail'
export type F24Row = Record<string, string> // every value is text; checkboxes hold 'true' or ''
export type Taxpayer = { name: string; taxCode: string; domicile: string; coTaxCode: string; coCode: string }
export type F24Form = { taxpayer: Taxpayer; paymentDate: string; rows: Record<SectionId, F24Row[]> }

export type ColKind = 'text' | 'amount' | 'check' | 'tributo'
export type Col = { key: string; label: string; kind: ColKind; placeholder?: string; maxLength?: number }
export type SectionDef = {
  id: SectionId; title: string; short: string; debitLetter: string; creditLetter: string
  catalogue?: Record<string, string>; cols: Col[]
}

// ---- Demo catalogues of codici tributo (verify against the official tables before real use) ----
export const ERARIO_CODES: Record<string, string> = {
  '1001': 'Ritenute su retribuzioni, pensioni e trasferte',
  '1040': 'Ritenute su redditi di lavoro autonomo',
  '2001': 'IRES – saldo',
  '2002': 'IRES – acconto prima rata',
  '2003': 'IRES – acconto seconda rata',
  '4001': 'IRPEF – saldo',
  '4033': 'IRPEF – acconto prima rata',
  '4034': 'IRPEF – acconto seconda rata',
  '6012': 'IVA – versamento mensile, dicembre',
  '6034': 'IVA – versamento trimestrale, 4° trimestre',
  '6099': 'IVA – saldo annuale',
}
export const REGIONI_CODES: Record<string, string> = {
  '3800': 'IRAP – saldo',
  '3812': 'IRAP – acconto prima rata',
  '3813': 'IRAP – acconto seconda rata',
}
export const IMU_CODES: Record<string, string> = {
  '3912': 'IMU – abitazione principale e pertinenze',
  '3914': 'IMU – terreni (comune)',
  '3918': 'IMU – altri fabbricati (comune)',
  '3925': 'IMU – immobili uso produttivo gruppo D (Stato)',
  '3930': 'IMU – immobili uso produttivo gruppo D (comune)',
}

const AMOUNTS: Col[] = [
  { key: 'debit', label: 'Importo a debito', kind: 'amount' },
  { key: 'credit', label: 'Importo a credito', kind: 'amount' },
]

export const SECTIONS: SectionDef[] = [
  {
    id: 'erario', title: 'Sezione Erario', short: 'Erario', debitLetter: 'A', creditLetter: 'B', catalogue: ERARIO_CODES,
    cols: [
      { key: 'code', label: 'Codice tributo', kind: 'tributo', placeholder: 'e.g. 6012', maxLength: 4 },
      { key: 'rateazione', label: 'Rateazione / regione / prov. / mese rif.', kind: 'text', placeholder: 'e.g. 0012', maxLength: 4 },
      { key: 'year', label: 'Anno di riferimento', kind: 'text', placeholder: 'YYYY', maxLength: 4 },
      ...AMOUNTS,
    ],
  },
  {
    id: 'inps', title: 'Sezione INPS', short: 'INPS', debitLetter: 'C', creditLetter: 'D',
    cols: [
      { key: 'sede', label: 'Codice sede', kind: 'text', placeholder: '4 digits', maxLength: 4 },
      { key: 'causale', label: 'Causale contributo', kind: 'text', placeholder: 'e.g. DM10', maxLength: 4 },
      { key: 'matricola', label: 'Matricola / codice INPS', kind: 'text', maxLength: 17 },
      { key: 'from', label: 'Periodo da', kind: 'text', placeholder: 'MM/YYYY', maxLength: 7 },
      { key: 'to', label: 'Periodo a', kind: 'text', placeholder: 'MM/YYYY', maxLength: 7 },
      ...AMOUNTS,
    ],
  },
  {
    id: 'regioni', title: 'Sezione Regioni', short: 'Regioni', debitLetter: 'E', creditLetter: 'F', catalogue: REGIONI_CODES,
    cols: [
      { key: 'regione', label: 'Codice regione', kind: 'text', placeholder: '2 digits', maxLength: 2 },
      { key: 'code', label: 'Codice tributo', kind: 'tributo', placeholder: 'e.g. 3800', maxLength: 4 },
      { key: 'rateazione', label: 'Rateazione / mese rif.', kind: 'text', placeholder: 'e.g. 0101', maxLength: 4 },
      { key: 'year', label: 'Anno di riferimento', kind: 'text', placeholder: 'YYYY', maxLength: 4 },
      ...AMOUNTS,
    ],
  },
  {
    id: 'imu', title: 'Sezione IMU e altri tributi locali', short: 'IMU', debitLetter: 'G', creditLetter: 'H', catalogue: IMU_CODES,
    cols: [
      { key: 'ente', label: 'Codice ente / comune', kind: 'text', placeholder: 'e.g. G478', maxLength: 4 },
      { key: 'ravv', label: 'Ravvedimento', kind: 'check' },
      { key: 'variati', label: 'Immobili variati', kind: 'check' },
      { key: 'acconto', label: 'Acconto', kind: 'check' },
      { key: 'saldo', label: 'Saldo', kind: 'check' },
      { key: 'numImmobili', label: 'Numero immobili', kind: 'text', maxLength: 3 },
      { key: 'rateazione', label: 'Rateazione / mese rif.', kind: 'text', placeholder: 'e.g. 0101', maxLength: 4 },
      { key: 'year', label: 'Anno di riferimento', kind: 'text', placeholder: 'YYYY', maxLength: 4 },
      { key: 'code', label: 'Codice tributo', kind: 'tributo', placeholder: 'e.g. 3918', maxLength: 4 },
      ...AMOUNTS,
    ],
  },
  {
    id: 'inail', title: 'Sezione Altri enti previdenziali e assicurativi (INAIL)', short: 'INAIL', debitLetter: 'I', creditLetter: 'L',
    cols: [
      { key: 'sede', label: 'Codice sede', kind: 'text', placeholder: '5 digits', maxLength: 5 },
      { key: 'posizione', label: 'Posizione assicurativa', kind: 'text', placeholder: 'up to 8 digits', maxLength: 8 },
      { key: 'cc', label: 'Numero c.c.', kind: 'text', maxLength: 2 },
      { key: 'rif', label: 'Numero di riferimento', kind: 'text', maxLength: 6 },
      { key: 'causale', label: 'Causale', kind: 'text', placeholder: 'e.g. P', maxLength: 3 },
      ...AMOUNTS,
    ],
  },
]

export const sectionDef = (id: SectionId): SectionDef => SECTIONS.filter((s) => s.id === id)[0]

// ---- Form state ----
export const emptyRow = (def: SectionDef): F24Row => {
  const r: F24Row = {}
  def.cols.forEach((c) => { r[c.key] = '' })
  return r
}
export const emptyF24 = (): F24Form => ({
  taxpayer: {
    name: companyProfile.legalName, taxCode: companyProfile.codiceFiscale, domicile: companyProfile.registeredOffice, coTaxCode: '', coCode: '',
  },
  paymentDate: TODAY,
  rows: { erario: [emptyRow(sectionDef('erario'))], inps: [], regioni: [], imu: [], inail: [] },
})

const row = (def: SectionDef, values: Record<string, string>): F24Row => ({ ...emptyRow(def), ...values })
// Realistic SME example: IVA + ritenute + INPS + IRAP, with a small credit in compensazione.
export const sampleF24 = (): F24Form => {
  const f = emptyF24()
  f.rows.erario = [
    row(sectionDef('erario'), { code: '6012', rateazione: '0012', year: '2026', debit: '1860.00' }),
    row(sectionDef('erario'), { code: '1001', rateazione: '0012', year: '2026', debit: '1236.50' }),
    row(sectionDef('erario'), { code: '1040', rateazione: '0012', year: '2026', debit: '240.00' }),
    row(sectionDef('erario'), { code: '6099', year: '2025', credit: '100.00' }),
  ]
  f.rows.inps = [
    row(sectionDef('inps'), { sede: '5800', causale: 'DM10', matricola: '0123456789', from: '12/2026', to: '12/2026', debit: '1480.20' }),
  ]
  f.rows.regioni = [
    row(sectionDef('regioni'), { regione: '10', code: '3800', rateazione: '0101', year: '2025', debit: '620.00' }),
  ]
  return f
}

// A row counts as used as soon as one of its fields is filled in; completely empty rows are ignored everywhere.
export const rowUsed = (def: SectionDef, r: F24Row): boolean => def.cols.some((c) => (r[c.key] ?? '').trim() !== '')
export const usedRows = (f: F24Form, def: SectionDef): F24Row[] => f.rows[def.id].filter((r) => rowUsed(def, r))
export const sectionUsed = (f: F24Form, def: SectionDef): boolean => usedRows(f, def).length > 0

const centsOrZero = (s: string | undefined): number => cents(s ?? '')

export type Totals = { debit: number; credit: number; saldo: number }
export function sectionTotals(f: F24Form, def: SectionDef): Totals {
  let d = 0
  let c = 0
  usedRows(f, def).forEach((r) => { d += centsOrZero(r.debit); c += centsOrZero(r.credit) })
  return { debit: d / 100, credit: c / 100, saldo: (d - c) / 100 }
}
export function f24Totals(f: F24Form): Totals & { sections: Record<SectionId, Totals> } {
  const sections = {} as Record<SectionId, Totals>
  let d = 0
  let c = 0
  SECTIONS.forEach((def) => {
    const t = sectionTotals(f, def)
    sections[def.id] = t
    d += Math.round(t.debit * 100)
    c += Math.round(t.credit * 100)
  })
  return { debit: d / 100, credit: c / 100, saldo: (d - c) / 100, sections }
}

// ---- Validation ----
type Rule = (v: string, r: F24Row) => string | null
const YEAR_FROM = 2015
const thisYear = Number(TODAY.slice(0, 4))
const pattern = (label: string, re: RegExp, hint: string, required: boolean): Rule => (v) => {
  if (v === '') return required ? `${label} is required.` : null
  return re.test(v) ? null : `${label}: ${hint}.`
}
const yearRule = (v: string): string | null => {
  if (v === '') return 'Anno di riferimento is required.'
  const n = Number(v)
  return /^\d{4}$/.test(v) && n >= YEAR_FROM && n <= thisYear ? null : `Anno di riferimento: a year between ${YEAR_FROM} and ${thisYear}.`
}
const monthYear = (label: string): Rule => (v) => {
  if (v === '') return `${label} is required.`
  const m = /^(0[1-9]|1[0-2])\/(\d{4})$/.exec(v)
  return m && Number(m[2]) >= YEAR_FROM && Number(m[2]) <= thisYear ? null : `${label}: use MM/YYYY (${YEAR_FROM}–${thisYear}).`
}
const tributo = (catalogue: Record<string, string>): Rule => (v) => {
  if (!/^\d{4}$/.test(v)) return 'Codice tributo must be 4 digits.'
  return catalogue[v] ? null : 'Unknown codice tributo (not in the demo catalogue).'
}
const regionCode: Rule = (v) => {
  if (v === '') return 'Codice regione is required.'
  return /^\d{2}$/.test(v) && Number(v) >= 1 && Number(v) <= 21 ? null : 'Codice regione: 2 digits, 01–21.'
}

const RULES: Record<string, Rule> = {
  'erario.code': tributo(ERARIO_CODES),
  'erario.rateazione': pattern('Rateazione / mese rif.', /^\d{4}$/, '4 digits, e.g. 0012', false),
  'erario.year': yearRule,
  'inps.sede': pattern('Codice sede', /^\d{4}$/, '4 digits', true),
  'inps.causale': pattern('Causale contributo', /^[A-Z0-9]{2,4}$/i, '2 to 4 letters or digits, e.g. DM10', true),
  'inps.matricola': pattern('Matricola / codice INPS', /^[A-Z0-9]{1,17}$/i, 'up to 17 letters or digits', true),
  'inps.from': monthYear('Periodo da'),
  'inps.to': monthYear('Periodo a'),
  'regioni.regione': regionCode,
  'regioni.code': tributo(REGIONI_CODES),
  'regioni.rateazione': pattern('Rateazione / mese rif.', /^\d{4}$/, '4 digits, e.g. 0101', false),
  'regioni.year': yearRule,
  'imu.ente': pattern('Codice ente', /^[A-Z]\d{3}$/i, 'one letter and 3 digits, e.g. G478', true),
  'imu.numImmobili': pattern('Numero immobili', /^\d{1,3}$/, 'up to 3 digits', false),
  'imu.rateazione': pattern('Rateazione / mese rif.', /^\d{4}$/, '4 digits, e.g. 0101', false),
  'imu.year': yearRule,
  'imu.code': tributo(IMU_CODES),
  'inail.sede': pattern('Codice sede', /^\d{5}$/, '5 digits', true),
  'inail.posizione': pattern('Posizione assicurativa', /^\d{1,8}$/, 'up to 8 digits', true),
  'inail.cc': pattern('Numero c.c.', /^\d{1,2}$/, '1 or 2 digits', false),
  'inail.rif': pattern('Numero di riferimento', /^\d{1,6}$/, 'up to 6 digits', false),
  'inail.causale': pattern('Causale', /^[A-Z0-9]{1,3}$/i, '1 to 3 letters or digits', true),
}

const yyyymm = (s: string): number => Number(s.slice(3) + s.slice(0, 2))

export function rowErrors(def: SectionDef, r: F24Row): Record<string, string> {
  const e: Record<string, string> = {}
  def.cols.forEach((c) => {
    if (c.kind === 'amount' || c.kind === 'check') return
    const rule = RULES[`${def.id}.${c.key}`]
    const msg = rule ? rule((r[c.key] ?? '').trim(), r) : null
    if (msg) e[c.key] = msg
  })
  if (def.id === 'inps' && !e.from && !e.to && yyyymm((r.to ?? '').trim()) < yyyymm((r.from ?? '').trim())) e.to = 'Periodo a must not be before periodo da.'
  if (def.id === 'imu' && r.acconto === 'true' && r.saldo === 'true') e.saldo = 'Choose either acconto or saldo, not both.'
  const dRaw = (r.debit ?? '').trim()
  const cRaw = (r.credit ?? '').trim()
  const d = dRaw === '' ? 0 : parseAmount(dRaw)
  const c = cRaw === '' ? 0 : parseAmount(cRaw)
  if (d === null) e.debit = 'Invalid amount.'
  if (c === null) e.credit = 'Invalid amount.'
  if (d !== null && c !== null) {
    if (d === 0 && c === 0) e.debit = 'Enter an importo a debito or a credito.'
    else if (d > 0 && c > 0) e.credit = 'Use either debito or credito on a row, not both.'
  }
  return e
}

const TAX_CODE = /^(\d{11}|[A-Z0-9]{16})$/i
export const MAX_DAYS_AHEAD = 60
const addDaysIso = (iso: string, n: number): string => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10)

export function validateF24(f: F24Form, balance: number): Errors {
  const e: Errors = {}
  const t = f.taxpayer
  if (t.name.trim() === '') e['taxpayer.name'] = 'Name or company name is required.'
  if (t.taxCode.trim() === '') e['taxpayer.taxCode'] = 'Tax code is required.'
  else if (!TAX_CODE.test(t.taxCode.trim())) e['taxpayer.taxCode'] = 'Tax code: 11 digits, or 16 characters for an individual.'
  if (t.domicile.trim() === '') e['taxpayer.domicile'] = 'Fiscal domicile is required.'
  const co = t.coTaxCode.trim()
  const coCode = t.coCode.trim()
  if (co !== '' && !TAX_CODE.test(co)) e['taxpayer.coTaxCode'] = 'Co-obligated tax code: 11 digits, or 16 characters for an individual.'
  if (co !== '' && coCode === '') e['taxpayer.coCode'] = 'Add the identification code of the co-obligated party.'
  if (co === '' && coCode !== '') e['taxpayer.coTaxCode'] = 'Add the tax code of the co-obligated party.'
  if (coCode !== '' && !/^[A-Z0-9]{2}$/i.test(coCode)) e['taxpayer.coCode'] = 'Identification code: 2 characters.'

  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.paymentDate) || Number.isNaN(Date.parse(f.paymentDate))) e.paymentDate = 'Enter a valid payment date.'
  else if (f.paymentDate < TODAY) e.paymentDate = 'The payment date cannot be in the past.'
  else if (f.paymentDate > addDaysIso(TODAY, MAX_DAYS_AHEAD)) e.paymentDate = `In this demo the payment date can be at most ${MAX_DAYS_AHEAD} days ahead.`

  let anyRow = false
  SECTIONS.forEach((def) => {
    f.rows[def.id].forEach((r, i) => {
      if (!rowUsed(def, r)) return
      anyRow = true
      const re = rowErrors(def, r)
      Object.keys(re).forEach((k) => { e[`${def.id}.${i}.${k}`] = re[k] })
    })
  })
  if (!anyRow) e.rows = 'Fill in at least one row in one of the sections.'

  if (Object.keys(e).length === 0) {
    const { saldo } = f24Totals(f)
    if (saldo < 0) e.saldo = 'Credits exceed debits: the saldo finale cannot be negative (simplified demo rule, no refund is requested here).'
    else if (saldo > balance) e.saldo = `Insufficient balance (available ${eur(balance)}).`
  }
  return e
}

// Non-blocking notes shown live. Simplified demo rules: real compensation checks are done by the tax authority.
export const CREDIT_WARN_THRESHOLD = 5000
export function f24Warnings(f: F24Form): string[] {
  const w: string[] = []
  const t = f24Totals(f)
  if (t.saldo < 0) w.push('Credits exceed debits: an F24 cannot end with a negative saldo (simplified demo rule).')
  const credits = f24Totals(f).sections.erario.credit
  if (credits > CREDIT_WARN_THRESHOLD) {
    w.push(`Erario credits above ${eur(CREDIT_WARN_THRESHOLD)} in compensazione may need extra checks from your accountant (simplified demo threshold, not a legal rule).`)
  }
  return w
}
export const ZERO_SALDO_NOTE = 'Saldo zero: an F24 where credits fully offset debits must still be filed, even though no money moves.'
export const isZeroSaldo = (f: F24Form): boolean => f24Totals(f).saldo === 0 && SECTIONS.some((d) => sectionUsed(f, d))

// ---- Review, receipt, movement ----
const plainBool = (v: string | undefined): string => (v === 'true' ? 'yes' : '–')
const money = (s: string | undefined): string => (cents(s ?? '') > 0 ? eur(cents(s ?? '') / 100) : '–')
const dash = (s: string | undefined): string => ((s ?? '').trim() === '' ? '–' : (s ?? '').trim())

export type ReviewSection = { id: SectionId; title: string; head: string[]; rows: string[][]; totals: Totals; debitLetter: string; creditLetter: string }

// One clean table per used section, for the review step.
export function f24Review(f: F24Form): { taxpayer: [string, string][]; sections: ReviewSection[]; totals: Totals } {
  const t = f.taxpayer
  const taxpayer: [string, string][] = [
    ['Contribuente', t.name.trim()], ['Tax code', t.taxCode.trim().toUpperCase()], ['Fiscal domicile', t.domicile.trim()],
  ]
  if (t.coTaxCode.trim() !== '') taxpayer.push(['Co-obligated party', `${t.coTaxCode.trim().toUpperCase()} (code ${t.coCode.trim().toUpperCase()})`])
  taxpayer.push(['Data di versamento', f.paymentDate])
  const sections: ReviewSection[] = SECTIONS.filter((d) => sectionUsed(f, d)).map((def) => ({
    id: def.id, title: def.title, debitLetter: def.debitLetter, creditLetter: def.creditLetter, totals: sectionTotals(f, def),
    head: def.cols.map((c) => c.label),
    rows: usedRows(f, def).map((r) => def.cols.map((c) => {
      if (c.kind === 'check') return plainBool(r[c.key])
      if (c.kind === 'amount') return money(r[c.key])
      if (c.kind === 'tributo') {
        const v = (r[c.key] ?? '').trim()
        return def.catalogue && def.catalogue[v] ? `${v} – ${def.catalogue[v]}` : dash(v)
      }
      return dash(r[c.key])
    })),
  }))
  const all = f24Totals(f)
  return { taxpayer, sections, totals: { debit: all.debit, credit: all.credit, saldo: all.saldo } }
}

// Flat summary for the receipt.
export function summarizeF24(f: F24Form): [string, string][] {
  const rv = f24Review(f)
  const rows: [string, string][] = [...rv.taxpayer]
  rv.sections.forEach((s) => {
    rows.push([s.title, `${s.debitLetter} ${eur(s.totals.debit)} · ${s.creditLetter} ${eur(s.totals.credit)} · saldo ${eur(s.totals.saldo)}`])
  })
  rows.push(['Totale a debito', eur(rv.totals.debit)], ['Totale a credito', eur(rv.totals.credit)], ['Saldo finale', eur(rv.totals.saldo)])
  return rows
}

export function f24Codes(f: F24Form): string[] {
  const out: string[] = []
  SECTIONS.forEach((def) => {
    usedRows(f, def).forEach((r) => {
      const v = (def.id === 'inps' || def.id === 'inail' ? r.causale : r.code) ?? ''
      const code = v.trim().toUpperCase()
      if (code !== '' && out.indexOf(code) === -1) out.push(code)
    })
  })
  return out
}

export function buildF24(f: F24Form, txs: Tx[]): Built {
  const { saldo } = f24Totals(f)
  const reference = nextReference('F24', txs)
  const zero = saldo === 0
  const tx: Tx = {
    id: nextId(txs), date: TODAY, description: `F24${zero ? ' (saldo zero)' : ''} – ${f24Codes(f).join(', ')}`,
    counterparty: 'Agenzia Entrate (demo)', category: 'Taxes', amount: zero ? 0 : -saldo, status: 'to_reconcile', reference,
  }
  const rows = summarizeF24(f)
  if (f.paymentDate > TODAY) rows.push(['Note (demo)', `Recorded today; the debit date is ${f.paymentDate}.`])
  return { tx, receipt: makeReceipt(zero ? 'F24 a saldo zero filed' : 'F24 paid', reference, saldo, rows) }
}
