import { useState } from 'react'
import { balanceOf, eur } from '../../lib'
import {
  EMPTY_PAGOPA, SAMPLE_PAGOPA, buildPagoPA, findNotice, summarizePagoPA, validatePagoPA,
  type Errors, type PagoPAForm, type Receipt,
} from '../../payments'
import { ConfirmStep, Field, ReceiptStep, inputProps, type FlowProps, type Step } from './FlowParts'

export default function PagoPAFlow({ txs, onPay, onViewTransactions }: FlowProps) {
  const [form, setForm] = useState<PagoPAForm>(EMPTY_PAGOPA)
  const [errors, setErrors] = useState<Errors>({})
  const [step, setStep] = useState<Step>('form')
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const set = <K extends keyof PagoPAForm>(k: K, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const known = findNotice(form.notice)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er = validatePagoPA(form, balanceOf(txs))
    setErrors(er)
    if (Object.keys(er).length === 0) setStep('confirm')
  }
  const confirm = () => {
    const built = buildPagoPA(form, txs)
    onPay(built.tx)
    setReceipt(built.receipt)
    setStep('receipt')
  }
  const reset = () => { setForm(EMPTY_PAGOPA); setErrors({}); setReceipt(null); setStep('form') }

  if (step === 'confirm') {
    return <ConfirmStep title="Confirm PagoPA payment" rows={summarizePagoPA(form)} confirmLabel="Confirm and pay" onBack={() => setStep('form')} onConfirm={confirm} />
  }
  if (step === 'receipt' && receipt) {
    return <ReceiptStep receipt={receipt} onViewTransactions={onViewTransactions} onNew={reset} />
  }
  return (
    <form noValidate onSubmit={submit} className="flow-form">
      <Field id="pp-notice" label="Notice code" error={errors.notice}
        hint={known ? `Notice found: ${known.creditor} – ${known.purpose}, ${eur(known.amount)} due.` : 'Codice avviso: 18 digits, spaces allowed.'}>
        <input {...inputProps('pp-notice', errors.notice)} inputMode="numeric" value={form.notice} onChange={(e) => set('notice', e.target.value)} autoComplete="off" />
      </Field>
      <Field id="pp-taxcode" label="Creditor tax code" error={errors.taxCode} hint="Codice fiscale ente creditore: 11 digits.">
        <input {...inputProps('pp-taxcode', errors.taxCode)} inputMode="numeric" value={form.taxCode} onChange={(e) => set('taxCode', e.target.value)} />
      </Field>
      <Field id="pp-amount" label="Amount (EUR)" error={errors.amount}>
        <input {...inputProps('pp-amount', errors.amount)} inputMode="decimal" value={form.amount} onChange={(e) => set('amount', e.target.value)} />
      </Field>
      <div className="form-actions">
        <button type="submit" className="action">Review payment</button>
        <button type="button" className="secondary" onClick={() => { setForm(SAMPLE_PAGOPA); setErrors({}) }}>Fill sample data</button>
      </div>
    </form>
  )
}
