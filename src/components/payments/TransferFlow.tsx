import { useState } from 'react'
import { balanceOf } from '../../lib'
import {
  EMPTY_TRANSFER, SAMPLE_TRANSFER, buildTransfer, summarizeTransfer, validateTransfer,
  type Errors, type Receipt, type TransferForm,
} from '../../payments'
import { ConfirmStep, Field, ReceiptStep, inputProps, type FlowProps, type Step } from './FlowParts'

export default function TransferFlow({ txs, onPay, onViewTransactions }: FlowProps) {
  const [form, setForm] = useState<TransferForm>(EMPTY_TRANSFER)
  const [errors, setErrors] = useState<Errors>({})
  const [step, setStep] = useState<Step>('form')
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const set = <K extends keyof TransferForm>(k: K, v: TransferForm[K]) => setForm((f) => ({ ...f, [k]: v }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er = validateTransfer(form, balanceOf(txs))
    setErrors(er)
    if (Object.keys(er).length === 0) setStep('confirm')
  }
  const confirm = () => {
    const built = buildTransfer(form, txs)
    onPay(built.tx)
    setReceipt(built.receipt)
    setStep('receipt')
  }
  const reset = () => { setForm(EMPTY_TRANSFER); setErrors({}); setReceipt(null); setStep('form') }

  if (step === 'confirm') {
    return <ConfirmStep title="Confirm transfer" rows={summarizeTransfer(form)} confirmLabel="Confirm and send" onBack={() => setStep('form')} onConfirm={confirm} />
  }
  if (step === 'receipt' && receipt) {
    return <ReceiptStep receipt={receipt} onViewTransactions={onViewTransactions} onNew={reset} />
  }
  return (
    <form noValidate onSubmit={submit} className="flow-form">
      <fieldset className="radios">
        <legend>Transfer type</legend>
        <label><input type="radio" name="mode" checked={form.mode === 'sepa'} onChange={() => set('mode', 'sepa')} /> Standard (SEPA)</label>
        <label><input type="radio" name="mode" checked={form.mode === 'instant'} onChange={() => set('mode', 'instant')} /> Instant (SEPA)</label>
      </fieldset>
      <Field id="tr-name" label="Beneficiary name" error={errors.name}>
        <input {...inputProps('tr-name', errors.name)} value={form.name} onChange={(e) => set('name', e.target.value)} />
      </Field>
      <Field id="tr-iban" label="IBAN" error={errors.iban} hint="Checked for format, country length and checksum.">
        <input {...inputProps('tr-iban', errors.iban)} value={form.iban} onChange={(e) => set('iban', e.target.value)} autoComplete="off" />
      </Field>
      <Field id="tr-amount" label="Amount (EUR)" error={errors.amount}>
        <input {...inputProps('tr-amount', errors.amount)} inputMode="decimal" value={form.amount} onChange={(e) => set('amount', e.target.value)} />
      </Field>
      <Field id="tr-causale" label="Payment reference" error={errors.causale} hint="Optional, up to 140 characters.">
        <input {...inputProps('tr-causale', errors.causale)} value={form.causale} onChange={(e) => set('causale', e.target.value)} />
      </Field>
      <div className="form-actions">
        <button type="submit" className="action">Review transfer</button>
        <button type="button" className="secondary" onClick={() => { setForm(SAMPLE_TRANSFER); setErrors({}) }}>Fill sample data</button>
      </div>
    </form>
  )
}
