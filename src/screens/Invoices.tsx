import { useMemo, useState } from 'react'
import type { Invoice, Tx } from '../data/seed'
import { eur } from '../lib'
import { NO_INVOICE_FILTERS, SDI_LABEL, filterInvoices, invoiceSummary, paymentInfo, type InvoiceFilters } from '../invoices'
import InvoiceDetail from '../components/InvoiceDetail'
import EmptyState from '../components/EmptyState'
import { PayBadges, SdiBadge } from '../components/InvoiceBadges'

type Props = { invoices: Invoice[]; txs: Tx[]; onShowMovement: (tx: Tx) => void }

export default function Invoices({ invoices, txs, onShowMovement }: Props) {
  const [filters, setFilters] = useState<InvoiceFilters>(NO_INVOICE_FILTERS)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const rows = useMemo(() => filterInvoices(invoices, txs, filters), [invoices, txs, filters])
  const summary = useMemo(() => invoiceSummary(invoices, txs), [invoices, txs])
  const selected = invoices.find((i) => i.id === selectedId) ?? null
  const set = <K extends keyof InvoiceFilters>(k: K, v: InvoiceFilters[K]) => setFilters((f) => ({ ...f, [k]: v }))
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_INVOICE_FILTERS)

  return (
    <div className="invoices">
      <h1>Invoices (SDI)</h1>

      <section className="tiles" aria-label="Invoice summary">
        <div className="tile"><div className="muted">Receivables outstanding</div><div className="tile-value">{eur(summary.receivables)}</div></div>
        <div className="tile"><div className="muted">Payables outstanding</div><div className="tile-value">{eur(summary.payables)}</div></div>
        <div className="tile"><div className="muted">Overdue invoices</div><div className="tile-value neg" data-testid="overdue-count">{summary.overdue}</div></div>
      </section>

      <div className={selected ? 'inv-layout with-detail' : 'inv-layout'}>
        <section className="card" aria-label="Invoice list">
          <div className="toolbar">
            <label>Search
              <input type="search" placeholder="Number, counterparty…" value={filters.query} onChange={(e) => set('query', e.target.value)} />
            </label>
            <label>Direction
              <select value={filters.direction} onChange={(e) => set('direction', e.target.value as InvoiceFilters['direction'])}>
                <option value="all">Issued and received</option>
                <option value="issued">Issued</option>
                <option value="received">Received</option>
              </select>
            </label>
            <label>SDI status
              <select value={filters.sdi} onChange={(e) => set('sdi', e.target.value as InvoiceFilters['sdi'])}>
                <option value="all">All SDI statuses</option>
                {(Object.keys(SDI_LABEL) as (keyof typeof SDI_LABEL)[]).map((s) => (<option key={s} value={s}>{SDI_LABEL[s]}</option>))}
              </select>
            </label>
            <label>Payment
              <select value={filters.payment} onChange={(e) => set('payment', e.target.value as InvoiceFilters['payment'])}>
                <option value="all">All payment statuses</option>
                <option value="paid">Paid</option>
                <option value="open">Open (not fully paid)</option>
                <option value="overdue">Overdue</option>
              </select>
            </label>
            {filtered && <button className="secondary" onClick={() => setFilters(NO_INVOICE_FILTERS)}>Clear filters</button>}
          </div>
          <div className="muted count">Showing {rows.length} of {invoices.length} invoices</div>

          {rows.length === 0 ? (
            <EmptyState title="No invoices match the current filters." hint="Try a different search, or clear the filters." />
          ) : (
            <table className="tx inv-table" aria-label="Invoices">
              <thead>
                <tr><th>Invoice</th><th>Counterparty</th><th>Due date</th><th className="r">Amount</th><th>SDI</th><th>Payment</th></tr>
              </thead>
              <tbody>
                {rows.map((i) => {
                  const info = paymentInfo(i, txs)
                  const cls = [info.overdue ? 'overdue' : '', i.id === selectedId ? 'selected' : ''].join(' ').trim()
                  return (
                    <tr key={i.id} className={cls || undefined}>
                      <td>
                        <button className="link" aria-pressed={i.id === selectedId} onClick={() => setSelectedId(i.id)}>{i.number}</button>
                        <div className="muted">{i.direction === 'issued' ? 'Issued' : 'Received'}</div>
                      </td>
                      <td>{i.counterparty}</td>
                      <td>{i.dueDate}</td>
                      <td className="r">{eur(i.amount)}</td>
                      <td><SdiBadge status={i.sdiStatus} /></td>
                      <td><PayBadges info={info} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>

        {selected && (
          <InvoiceDetail invoice={selected} txs={txs} onClose={() => setSelectedId(null)} onShowMovement={onShowMovement} />
        )}
      </div>
    </div>
  )
}
