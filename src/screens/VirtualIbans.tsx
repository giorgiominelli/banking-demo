import { useMemo, useState } from 'react'
import { TODAY, type Tx, type VirtualIban } from '../data/seed'
import { eur } from '../lib'
import { formatIban, type Errors } from '../payments'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import {
  EMPTY_VIBAN_FORM, assignedTo, createVirtualIban, recLabel, validateNewVirtualIban, vibanStats, vibanTotals,
  type NewVibanForm, type VibanStats,
} from '../virtualIbans'

type Props = { vibans: VirtualIban[]; txs: Tx[]; onCreate: (v: VirtualIban) => void; onShowMovement: (tx: Tx) => void }

// Text + icon, never colour alone.
function RecBadge({ s }: { s: VibanStats }) {
  const cls = s.status === 'reconciled' ? 'badge-reconciled' : s.status === 'attention' ? (s.hasException ? 'badge-exception' : 'badge-to_reconcile') : 'badge-pay-na'
  const icon = s.status === 'reconciled' ? '✓' : s.status === 'attention' ? '!' : '–'
  return <span className={`badge ${cls}`}><span aria-hidden="true">{icon}</span> {recLabel(s)}</span>
}

export default function VirtualIbans({ vibans, txs, onCreate, onShowMovement }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<NewVibanForm>(EMPTY_VIBAN_FORM)
  const [errors, setErrors] = useState<Errors>({})
  const [notice, setNotice] = useState('')

  const stats = useMemo(() => new Map(vibans.map((v) => [v.id, vibanStats(v, txs)])), [vibans, txs])
  const totals = useMemo(() => vibanTotals(vibans, txs), [vibans, txs])
  const selected = vibans.find((v) => v.id === selectedId) ?? null
  const set = <K extends keyof NewVibanForm>(k: K, v: NewVibanForm[K]) => setForm((f) => ({ ...f, [k]: v }))

  const create = (e: React.FormEvent) => {
    e.preventDefault()
    const er = validateNewVirtualIban(form, vibans)
    setErrors(er)
    if (Object.keys(er).length > 0) return
    const v = createVirtualIban(form, vibans)
    onCreate(v)
    setSelectedId(v.id)
    setForm(EMPTY_VIBAN_FORM)
    setNotice(`Virtual IBAN created: ${formatIban(v.iban)} (demo: not a real account).`)
  }

  return (
    <div className="vibans">
      <h1>Virtual IBANs</h1>

      <section className="tiles" aria-label="Virtual IBAN summary">
        <div className="tile"><div className="muted">Collected</div><div className="tile-value" data-testid="vib-collected">{eur(totals.collected)}</div></div>
        <div className="tile"><div className="muted">Payments received</div><div className="tile-value" data-testid="vib-payments">{totals.payments}</div></div>
        <div className="tile"><div className="muted">Automatically reconciled</div><div className="tile-value" data-testid="vib-rate">{Math.round(totals.rate * 100)}%</div><div className="muted">{totals.reconciled} of {totals.payments} payments</div></div>
      </section>

      <div role="status" className="notice">{notice}</div>

      <div className={selected ? 'inv-layout with-detail' : 'inv-layout'}>
        <section className="card" aria-labelledby="vib-list-title">
          <h2 id="vib-list-title">Virtual IBANs ({vibans.length})</h2>
          <p className="muted">Each payment received on a virtual IBAN is matched to its customer or purpose automatically.</p>
          <table className="tx" aria-label="Virtual IBANs">
            <thead>
              <tr><th>Name</th><th>Virtual IBAN</th><th className="r">Collected</th><th className="r">Payments</th><th>Reconciliation</th><th>Created</th></tr>
            </thead>
            <tbody>
              {vibans.map((v) => {
                const s = stats.get(v.id)!
                return (
                  <tr key={v.id} className={v.id === selectedId ? 'selected' : undefined}>
                    <td>
                      <button className="link" aria-pressed={v.id === selectedId} onClick={() => setSelectedId(v.id)}>{v.label}</button>
                      <div className="muted">{assignedTo(v)}</div>
                    </td>
                    <td className="iban-cell">{formatIban(v.iban)}</td>
                    <td className="r">{eur(s.collected)}</td>
                    <td className="r">{s.count}</td>
                    <td><RecBadge s={s} />{s.count > 0 && <div className="muted">{s.reconciled} of {s.count} matched</div>}</td>
                    <td>{v.createdAt}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        {selected && (
          <aside className="card detail" aria-label="Virtual IBAN details">
            <div className="detail-head">
              <h2>{selected.label}</h2>
              <button className="secondary" onClick={() => setSelectedId(null)}>Close</button>
            </div>
            <dl>
              <div><dt>Virtual IBAN</dt><dd>{formatIban(selected.iban)}</dd></div>
              <div><dt>Assigned to</dt><dd>{assignedTo(selected)}</dd></div>
              <div><dt>Created</dt><dd>{selected.createdAt}</dd></div>
              <div><dt>Collected</dt><dd><strong>{eur(stats.get(selected.id)!.collected)}</strong></dd></div>
              <div><dt>Reconciliation</dt><dd><RecBadge s={stats.get(selected.id)!} /></dd></div>
            </dl>
            <h3>Payments received</h3>
            {stats.get(selected.id)!.payments.length === 0 ? (
              <EmptyState title="No payments received yet." hint="Payments sent to this virtual IBAN will appear here." />
            ) : (
              <ul className="mov-list">
                {stats.get(selected.id)!.payments.map((t) => (
                  <li key={t.id}>
                    <div><strong>{t.description}</strong></div>
                    <div className="muted">{t.date} · {eur(t.amount)} · <StatusBadge status={t.status} /></div>
                    <button className="link" onClick={() => onShowMovement(t)}>Show in Transactions</button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}
      </div>

      <section className="card" aria-labelledby="vib-new-title">
        <h2 id="vib-new-title">New virtual IBAN</h2>
        <form noValidate onSubmit={create} className="flow-form">
          <div className="field">
            <label htmlFor="vib-label">Name</label>
            <input id="vib-label" value={form.label} aria-invalid={errors.label ? true : undefined} aria-describedby={errors.label ? 'vib-label-error' : undefined}
              onChange={(e) => set('label', e.target.value)} />
            {errors.label && <div className="error" id="vib-label-error" role="alert">{errors.label}</div>}
          </div>
          <fieldset className="radios">
            <legend>Assigned to</legend>
            <label><input type="radio" name="vib-kind" checked={form.kind === 'customer'} onChange={() => set('kind', 'customer')} /> Customer</label>
            <label><input type="radio" name="vib-kind" checked={form.kind === 'purpose'} onChange={() => set('kind', 'purpose')} /> Purpose</label>
          </fieldset>
          {form.kind === 'customer' && (
            <div className="field">
              <label htmlFor="vib-customer">Customer name</label>
              <input id="vib-customer" value={form.customer} aria-invalid={errors.customer ? true : undefined} aria-describedby={errors.customer ? 'vib-customer-error' : undefined}
                onChange={(e) => set('customer', e.target.value)} />
              {errors.customer && <div className="error" id="vib-customer-error" role="alert">{errors.customer}</div>}
            </div>
          )}
          <p className="muted">Created today ({TODAY}). Incoming payments are reconciled automatically against this virtual IBAN.</p>
          <div className="form-actions"><button type="submit" className="action">Create virtual IBAN</button></div>
        </form>
      </section>
    </div>
  )
}
