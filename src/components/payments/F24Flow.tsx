import { useState } from 'react'
import { balanceOf, eur } from '../../lib'
import { TODAY } from '../../data/seed'
import {
  SECTIONS, ZERO_SALDO_NOTE, buildF24, emptyF24, emptyRow, f24Review, f24Totals, f24Warnings, isZeroSaldo, sampleF24, sectionTotals, validateF24,
  type F24Form, type SectionDef, type SectionId, type Taxpayer,
} from '../../f24'
import type { Errors, Receipt } from '../../payments'
import { Field, ReceiptStep, SummaryList, inputProps, type FlowProps, type Step } from './FlowParts'

const CUTOFF_NOTE = 'Demo cut-off: orders confirmed before 16:30 on a working day are dated the same day, later ones the next working day. Demo rule only, no real bank cut-off applies.'

function SectionBlock(props: {
  def: SectionDef; form: F24Form; errors: Errors
  onCell: (i: number, key: string, value: string) => void; onAdd: () => void; onRemove: (i: number) => void
}) {
  const { def, form, errors } = props
  const rows = form.rows[def.id]
  const t = sectionTotals(form, def)
  const listId = `f24-codes-${def.id}`
  return (
    <fieldset className="f24-block">
      <legend>{def.title}</legend>
      {def.catalogue && (
        <datalist id={listId}>
          {Object.keys(def.catalogue).map((c) => <option key={c} value={c}>{def.catalogue?.[c]}</option>)}
        </datalist>
      )}
      {rows.length === 0 ? (
        <p className="muted">No rows. Leave this section empty if it is not used.</p>
      ) : (
        <div className="f24-scroll">
          <table className="f24-table">
            <thead>
              <tr>
                {def.cols.map((c) => <th key={c.key}>{c.label}{c.kind === 'amount' ? ' (€)' : ''}</th>)}
                <th><span className="sr-only">Remove row</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {def.cols.map((c) => {
                    const err = errors[`${def.id}.${i}.${c.key}`]
                    const label = `${c.label}, ${def.short} row ${i + 1}`
                    return (
                      <td key={c.key} data-label={c.label + (c.kind === 'amount' ? ' (€)' : '')}>
                        {c.kind === 'check' ? (
                          <input type="checkbox" aria-label={label} checked={r[c.key] === 'true'} onChange={(e) => props.onCell(i, c.key, e.target.checked ? 'true' : '')} />
                        ) : (
                          <input aria-label={label} value={r[c.key]} placeholder={c.placeholder} maxLength={c.maxLength}
                            inputMode={c.kind === 'amount' ? 'decimal' : undefined} list={c.kind === 'tributo' ? listId : undefined}
                            aria-invalid={err ? true : undefined} onChange={(e) => props.onCell(i, c.key, e.target.value)} />
                        )}
                        {c.kind === 'tributo' && def.catalogue?.[r[c.key].trim()] && <div className="muted">{def.catalogue[r[c.key].trim()]}</div>}
                        {err && <div className="error" role="alert">{err}</div>}
                      </td>
                    )
                  })}
                  <td>
                    <button type="button" className="secondary" aria-label={`Remove ${def.short} row ${i + 1}`} onClick={() => props.onRemove(i)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <button type="button" className="secondary" aria-label={`Add row, ${def.short}`} onClick={props.onAdd}>Add row</button>
      <dl className="totals section-totals">
        <div><dt>Totale {def.debitLetter}</dt><dd data-testid={`f24-${def.id}-debit`}>{eur(t.debit)}</dd></div>
        <div><dt>Totale {def.creditLetter}</dt><dd data-testid={`f24-${def.id}-credit`}>{eur(t.credit)}</dd></div>
        <div><dt>Saldo {def.debitLetter}-{def.creditLetter}</dt><dd data-testid={`f24-${def.id}-saldo`}>{eur(t.saldo)}</dd></div>
      </dl>
    </fieldset>
  )
}

function Review({ form, onBack, onConfirm }: { form: F24Form; onBack: () => void; onConfirm: () => void }) {
  const rv = f24Review(form)
  const zero = rv.totals.saldo === 0
  return (
    <div className="step f24-review">
      <h3>Confirm F24 payment</h3>
      <p className="muted">Check the details, then confirm. This is a demo: no real payment is made.</p>
      <SummaryList rows={rv.taxpayer} />
      {rv.sections.map((s) => (
        <section key={s.id} className="review-section" aria-label={s.title}>
          <h4>{s.title}</h4>
          <div className="f24-scroll">
            <table className="review-table" aria-label={`${s.title}, summary`}>
              <thead><tr>{s.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{s.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <p className="muted">Totale {s.debitLetter} {eur(s.totals.debit)} · Totale {s.creditLetter} {eur(s.totals.credit)} · Saldo {s.debitLetter}-{s.creditLetter} {eur(s.totals.saldo)}</p>
        </section>
      ))}
      <SummaryList rows={[['Totale a debito', eur(rv.totals.debit)], ['Totale a credito', eur(rv.totals.credit)], ['Saldo finale', eur(rv.totals.saldo)]]} />
      {zero && <p className="muted">{ZERO_SALDO_NOTE}</p>}
      <div className="form-actions">
        <button className="action" onClick={onConfirm}>{zero ? 'Confirm and file' : 'Confirm and pay'}</button>
        <button className="secondary" onClick={onBack}>Back</button>
      </div>
    </div>
  )
}

export default function F24Flow({ txs, onPay, onViewTransactions }: FlowProps) {
  const [form, setForm] = useState<F24Form>(emptyF24)
  const [errors, setErrors] = useState<Errors>({})
  const [step, setStep] = useState<Step>('form')
  const [receipt, setReceipt] = useState<Receipt | null>(null)

  const setTaxpayer = (k: keyof Taxpayer, v: string) => setForm((f) => ({ ...f, taxpayer: { ...f.taxpayer, [k]: v } }))
  const setRows = (id: SectionId, fn: (rows: F24Form['rows'][SectionId]) => F24Form['rows'][SectionId]) =>
    setForm((f) => ({ ...f, rows: { ...f.rows, [id]: fn(f.rows[id]) } }))
  const totals = f24Totals(form)
  const warnings = f24Warnings(form)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er = validateF24(form, balanceOf(txs))
    setErrors(er)
    if (Object.keys(er).length === 0) setStep('confirm')
  }
  const confirm = () => {
    const built = buildF24(form, txs)
    onPay(built.tx)
    setReceipt(built.receipt)
    setStep('receipt')
  }
  const reset = () => { setForm(emptyF24()); setErrors({}); setReceipt(null); setStep('form') }

  if (step === 'confirm') return <Review form={form} onBack={() => setStep('form')} onConfirm={confirm} />
  if (step === 'receipt' && receipt) return <ReceiptStep receipt={receipt} onViewTransactions={onViewTransactions} onNew={reset} />

  const t = form.taxpayer
  return (
    <form noValidate onSubmit={submit} className="flow-form f24-form">
      <p className="muted">Guided F24 ordinario: our own layout following the structure of the form (contribuente, data di versamento, then the sections). Demo only: small catalogues, simplified rules, no real payment.</p>

      <fieldset className="f24-block">
        <legend>Contribuente</legend>
        <div className="f24-grid">
          <Field id="f24-name" label="Name or company name" error={errors['taxpayer.name']}>
            <input {...inputProps('f24-name', errors['taxpayer.name'])} value={t.name} onChange={(e) => setTaxpayer('name', e.target.value)} />
          </Field>
          <Field id="f24-taxcode" label="Tax code (codice fiscale)" error={errors['taxpayer.taxCode']} hint="Pre-filled from the synthetic company profile; editable.">
            <input {...inputProps('f24-taxcode', errors['taxpayer.taxCode'])} value={t.taxCode} onChange={(e) => setTaxpayer('taxCode', e.target.value)} />
          </Field>
          <Field id="f24-domicile" label="Fiscal domicile (domicilio fiscale)" error={errors['taxpayer.domicile']}>
            <input {...inputProps('f24-domicile', errors['taxpayer.domicile'])} value={t.domicile} onChange={(e) => setTaxpayer('domicile', e.target.value)} />
          </Field>
          <Field id="f24-cotaxcode" label="Co-obligated party tax code (optional)" error={errors['taxpayer.coTaxCode']}>
            <input {...inputProps('f24-cotaxcode', errors['taxpayer.coTaxCode'])} value={t.coTaxCode} onChange={(e) => setTaxpayer('coTaxCode', e.target.value)} />
          </Field>
          <Field id="f24-cocode" label="Identification code (optional)" error={errors['taxpayer.coCode']}>
            <input {...inputProps('f24-cocode', errors['taxpayer.coCode'])} value={t.coCode} maxLength={2} onChange={(e) => setTaxpayer('coCode', e.target.value)} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="f24-block">
        <legend>Data di versamento</legend>
        <Field id="f24-date" label="Payment date (data di versamento)" error={errors.paymentDate} hint={CUTOFF_NOTE}>
          <input {...inputProps('f24-date', errors.paymentDate)} type="date" min={TODAY} value={form.paymentDate} onChange={(e) => setForm((f) => ({ ...f, paymentDate: e.target.value }))} />
        </Field>
      </fieldset>

      {SECTIONS.map((def) => (
        <SectionBlock key={def.id} def={def} form={form} errors={errors}
          onCell={(i, key, value) => setRows(def.id, (rows) => rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)))}
          onAdd={() => setRows(def.id, (rows) => [...rows, emptyRow(def)])}
          onRemove={(i) => setRows(def.id, (rows) => rows.filter((_, j) => j !== i))} />
      ))}
      {errors.rows && <div className="error" role="alert">{errors.rows}</div>}

      <dl className="totals" aria-live="polite">
        <div><dt>Totale a debito (A+C+E+G+I)</dt><dd data-testid="f24-debit">{eur(totals.debit)}</dd></div>
        <div><dt>Totale a credito (B+D+F+H+L)</dt><dd data-testid="f24-credit">{eur(totals.credit)}</dd></div>
        <div className="saldo"><dt>Saldo finale</dt><dd data-testid="f24-saldo">{eur(totals.saldo)}</dd></div>
      </dl>
      {isZeroSaldo(form) && <p className="notice-banner" role="status">{ZERO_SALDO_NOTE}</p>}
      {warnings.length > 0 && <ul className="f24-warnings" role="status">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
      {errors.saldo && <div className="error" role="alert">{errors.saldo}</div>}

      <div className="form-actions">
        <button type="submit" className="action">Review F24</button>
        <button type="button" className="secondary" onClick={() => { setForm(sampleF24()); setErrors({}) }}>Fill sample data</button>
      </div>
    </form>
  )
}
