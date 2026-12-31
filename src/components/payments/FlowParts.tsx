import type { ReactNode } from 'react'
import type { Tx } from '../../data/seed'
import type { Receipt } from '../../payments'

export type Step = 'form' | 'confirm' | 'receipt'
export type FlowProps = { txs: Tx[]; onPay: (tx: Tx) => void; onViewTransactions: (reference: string) => void }

export function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <div className="muted">{hint}</div>}
      {error && <div className="error" id={`${id}-error`} role="alert">{error}</div>}
    </div>
  )
}

// Accessibility props for an input that may show an error.
export const inputProps = (id: string, error?: string) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-error` : undefined,
})

export function SummaryList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="summary-list">
      {rows.map(([k, v], i) => (<div key={i}><dt>{k}</dt><dd>{v}</dd></div>))}
    </dl>
  )
}

export function ConfirmStep(props: { title: string; rows: [string, string][]; confirmLabel: string; onBack: () => void; onConfirm: () => void }) {
  return (
    <div className="step">
      <h3>{props.title}</h3>
      <p className="muted">Check the details, then confirm. This is a demo: no real payment is made.</p>
      <SummaryList rows={props.rows} />
      <div className="form-actions">
        <button className="action" onClick={props.onConfirm}>{props.confirmLabel}</button>
        <button className="secondary" onClick={props.onBack}>Back</button>
      </div>
    </div>
  )
}

export function ReceiptStep(props: { receipt: Receipt; onViewTransactions: (reference: string) => void; onNew: () => void }) {
  const { receipt } = props
  return (
    <div className="step receipt" role="status">
      <h3><span aria-hidden="true">✓ </span>{receipt.title}</h3>
      <SummaryList rows={receipt.rows} />
      <div className="form-actions">
        <button className="action" onClick={() => props.onViewTransactions(receipt.reference)}>View in Transactions</button>
        <button className="secondary" onClick={props.onNew}>New payment</button>
      </div>
    </div>
  )
}
