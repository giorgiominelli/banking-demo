import { useState } from 'react'
import { balanceOf, eur } from '../../lib'
import {
  EMPTY_PAGOPA, NOTE_PDF, NOTE_QR, NOTE_QR_SAMPLE, SAMPLE_PAGOPA, SAMPLE_PDF_FORM, SAMPLE_QR_PAYLOAD,
  buildPagoPA, findNotice, parsePagoPAQr, pdfFileError, summarizePagoPA, validatePagoPA,
  type Errors, type PagoPAForm, type Receipt,
} from '../../payments'
import { ConfirmStep, Field, ReceiptStep, inputProps, type FlowProps, type Step } from './FlowParts'
import QrScanner from './QrScanner'

type Source = 'manual' | 'qr' | 'pdf'
const SOURCES: [Source, string][] = [['manual', 'Enter manually'], ['qr', 'Scan QR code'], ['pdf', 'Upload PDF notice']]

export default function PagoPAFlow({ txs, onPay, onViewTransactions }: FlowProps) {
  const [form, setForm] = useState<PagoPAForm>(EMPTY_PAGOPA)
  const [errors, setErrors] = useState<Errors>({})
  const [step, setStep] = useState<Step>('form')
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [source, setSource] = useState<Source>('manual')
  const [note, setNote] = useState<string | null>(null)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const set = <K extends keyof PagoPAForm>(k: K, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const known = findNotice(form.notice)

  // Every way of filling the notice ends here: the form is pre-filled and shown for review, never paid directly.
  const prefill = (next: PagoPAForm, why: string) => { setForm(next); setErrors({}); setNote(why); setPdfError(null); setSource('manual') }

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
  const reset = () => { setForm(EMPTY_PAGOPA); setErrors({}); setReceipt(null); setNote(null); setPdfError(null); setSource('manual'); setStep('form') }

  const onQr = (raw: string): string | null => {
    const r = parsePagoPAQr(raw)
    if (!r.ok) return r.error
    prefill(r.form, NOTE_QR)
    return null
  }
  const onSampleQr = () => {
    const r = parsePagoPAQr(SAMPLE_QR_PAYLOAD)
    if (r.ok) prefill(r.form, NOTE_QR_SAMPLE)
  }
  const onPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const err = pdfFileError(file)
    if (err) { setPdfError(err); e.target.value = ''; return }
    prefill({ ...SAMPLE_PDF_FORM }, NOTE_PDF)
  }

  if (step === 'confirm') {
    return <ConfirmStep title="Confirm PagoPA payment" rows={summarizePagoPA(form)} confirmLabel="Confirm and pay" onBack={() => setStep('form')} onConfirm={confirm} />
  }
  if (step === 'receipt' && receipt) {
    return <ReceiptStep receipt={receipt} onViewTransactions={onViewTransactions} onNew={reset} />
  }
  return (
    <div>
      <div className="source-picker" role="group" aria-label="How to fill in the notice">
        {SOURCES.map(([id, label]) => (
          <button key={id} type="button" className="secondary" aria-pressed={source === id} onClick={() => { setSource(id); setPdfError(null) }}>{label}</button>
        ))}
      </div>
      {note && <div className="notice-banner" role="status">{note}</div>}
      {source === 'qr' && <QrScanner onCode={onQr} onSample={onSampleQr} />}
      {source === 'pdf' && (
        <div className="source-panel">
          <p className="muted">Choose the PDF of a PagoPA notice. The file is processed in your browser only and is never uploaded anywhere.</p>
          <p className="muted">Demo: no text is extracted from your file. Synthetic values are filled in, labelled as a demo extraction, for you to review.</p>
          <div className="field">
            <label htmlFor="pp-pdf">PDF notice file</label>
            <input id="pp-pdf" type="file" accept="application/pdf,.pdf" onChange={onPdf} aria-invalid={pdfError ? true : undefined} aria-describedby={pdfError ? 'pp-pdf-error' : undefined} />
            {pdfError && <div className="error" id="pp-pdf-error" role="alert">{pdfError}</div>}
          </div>
        </div>
      )}
      {source === 'manual' && (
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
      )}
    </div>
  )
}
