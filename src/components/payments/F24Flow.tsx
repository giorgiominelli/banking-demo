import { useState } from 'react'
import { eur, balanceOf } from '../../lib'
import {
  EMPTY_F24, EMPTY_F24_ROW, F24_CODES, SAMPLE_F24, buildF24, f24Totals, summarizeF24, validateF24,
  type Errors, type F24Form, type F24Row, type Receipt,
} from '../../payments'
import { ConfirmStep, ReceiptStep, type FlowProps, type Step } from './FlowParts'

export default function F24Flow({ txs, onPay, onViewTransactions }: FlowProps) {
  const [form, setForm] = useState<F24Form>(EMPTY_F24)
  const [errors, setErrors] = useState<Errors>({})
  const [step, setStep] = useState<Step>('form')
  const [receipt, setReceipt] = useState<Receipt | null>(null)

  const setRow = (i: number, patch: Partial<F24Row>) =>
    setForm((f) => ({ rows: f.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) }))
  const totals = f24Totals(form)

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
  const reset = () => { setForm({ rows: [{ ...EMPTY_F24_ROW }] }); setErrors({}); setReceipt(null); setStep('form') }

  if (step === 'confirm') {
    return <ConfirmStep title="Confirm F24 payment" rows={summarizeF24(form)} confirmLabel="Confirm and pay" onBack={() => setStep('form')} onConfirm={confirm} />
  }
  if (step === 'receipt' && receipt) {
    return <ReceiptStep receipt={receipt} onViewTransactions={onViewTransactions} onNew={reset} />
  }

  const cellError = (key: string) => errors[key] && <div className="error" role="alert">{errors[key]}</div>
  return (
    <form noValidate onSubmit={submit} className="flow-form">
      <p className="muted">Sezione Erario. Enter each codice tributo with its periodo di riferimento and either an importo a debito or a credito. Demo catalogue only: {Object.keys(F24_CODES).join(', ')}.</p>
      <table className="f24-table">
        <thead>
          <tr><th>Codice tributo</th><th>Periodo di riferimento</th><th>Importo a debito (€)</th><th>Importo a credito (€)</th><th><span className="sr-only">Remove row</span></th></tr>
        </thead>
        <tbody>
          {form.rows.map((r, i) => (
            <tr key={i}>
              <td>
                <input aria-label={`Codice tributo, row ${i + 1}`} inputMode="numeric" maxLength={4} value={r.code} aria-invalid={errors[`code.${i}`] ? true : undefined}
                  onChange={(e) => setRow(i, { code: e.target.value })} />
                {F24_CODES[r.code.trim()] && <div className="muted">{F24_CODES[r.code.trim()]}</div>}
                {cellError(`code.${i}`)}
              </td>
              <td>
                <input aria-label={`Periodo di riferimento, row ${i + 1}`} placeholder="MM/YYYY or YYYY" value={r.period} aria-invalid={errors[`period.${i}`] ? true : undefined}
                  onChange={(e) => setRow(i, { period: e.target.value })} />
                {cellError(`period.${i}`)}
              </td>
              <td>
                <input aria-label={`Importo a debito, row ${i + 1}`} inputMode="decimal" value={r.debit} aria-invalid={errors[`debit.${i}`] ? true : undefined}
                  onChange={(e) => setRow(i, { debit: e.target.value })} />
                {cellError(`debit.${i}`)}
              </td>
              <td>
                <input aria-label={`Importo a credito, row ${i + 1}`} inputMode="decimal" value={r.credit} aria-invalid={errors[`credit.${i}`] ? true : undefined}
                  onChange={(e) => setRow(i, { credit: e.target.value })} />
                {cellError(`credit.${i}`)}
              </td>
              <td>
                <button type="button" className="secondary" aria-label={`Remove row ${i + 1}`} disabled={form.rows.length === 1}
                  onClick={() => setForm((f) => ({ rows: f.rows.filter((_, j) => j !== i) }))}>✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {errors.rows && <div className="error" role="alert">{errors.rows}</div>}
      <button type="button" className="secondary" onClick={() => setForm((f) => ({ rows: [...f.rows, { ...EMPTY_F24_ROW }] }))}>Add row</button>

      <dl className="totals" aria-live="polite">
        <div><dt>Totale a debito</dt><dd data-testid="f24-debit">{eur(totals.debit)}</dd></div>
        <div><dt>Totale a credito</dt><dd data-testid="f24-credit">{eur(totals.credit)}</dd></div>
        <div className="saldo"><dt>Saldo da pagare</dt><dd data-testid="f24-saldo">{eur(totals.saldo)}</dd></div>
      </dl>
      {errors.saldo && <div className="error" role="alert">{errors.saldo}</div>}

      <div className="form-actions">
        <button type="submit" className="action">Review F24</button>
        <button type="button" className="secondary" onClick={() => { setForm(SAMPLE_F24); setErrors({}) }}>Fill sample data</button>
      </div>
    </form>
  )
}
