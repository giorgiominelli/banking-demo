import { useMemo, useState } from 'react'
import type { Tx } from '../data/seed'
import { NO_FILTERS, STATUS_LABEL, eur, filterTransactions, type Filters } from '../lib'
import ExceptionsPanel from '../components/ExceptionsPanel'
import EmptyState from '../components/EmptyState'
import StatusBadge from '../components/StatusBadge'

type Props = { txs: Tx[]; onResolve: (id: string, action: 'accept' | 'reject') => void; initialQuery?: string }

export default function Transactions({ txs, onResolve, initialQuery = '' }: Props) {
  const [filters, setFilters] = useState<Filters>({ ...NO_FILTERS, query: initialQuery })
  const [notice, setNotice] = useState('')

  const categories = useMemo(() => [...new Set(txs.map((t) => t.category))].sort(), [txs])
  const rows = useMemo(() => filterTransactions(txs, filters), [txs, filters])
  const exceptions = useMemo(() => txs.filter((t) => t.status === 'exception'), [txs])
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }))
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)

  const resolve = (tx: Tx, action: 'accept' | 'reject') => {
    onResolve(tx.id, action)
    setNotice(
      action === 'accept'
        ? `Match accepted: ${tx.description} reconciled with SDI invoice ${tx.suggestion?.invoice}.`
        : `Match rejected: ${tx.description} moved to "To reconcile".`,
    )
  }

  return (
    <div className="transactions">
      <h1>Transactions</h1>

      <ExceptionsPanel items={exceptions} notice={notice} onResolve={resolve} />

      <section className="card" aria-label="All transactions">
        <h2>All movements</h2>
        <div className="toolbar">
          <label>Search
            <input type="search" placeholder="Description, counterparty, category…" value={filters.query}
              onChange={(e) => set('query', e.target.value)} />
          </label>
          <label>Status
            <select value={filters.status} onChange={(e) => set('status', e.target.value as Filters['status'])}>
              <option value="all">All statuses</option>
              {(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((s) => (
                <option key={s} value={s}>{STATUS_LABEL[s]}</option>
              ))}
            </select>
          </label>
          <label>Category
            <select value={filters.category} onChange={(e) => set('category', e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((c) => (<option key={c} value={c}>{c}</option>))}
            </select>
          </label>
          <label>Type
            <select value={filters.direction} onChange={(e) => set('direction', e.target.value as Filters['direction'])}>
              <option value="all">In and out</option>
              <option value="in">Income</option>
              <option value="out">Expenses</option>
            </select>
          </label>
          {filtered && <button className="secondary" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button>}
        </div>
        <div className="muted count">Showing {rows.length} of {txs.length} movements</div>

        {rows.length === 0 ? (
          <EmptyState title="No transactions match the current filters." hint="Try a different search, or clear the filters." />
        ) : (
          <table className="tx" aria-label="Transactions">
            <thead>
              <tr><th>Date</th><th>Description</th><th>Counterparty</th><th>Category</th><th>Status</th><th className="r">Amount</th></tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td>{t.date}</td>
                  <td>{t.description}{t.reference && <div className="muted">Ref. {t.reference}</div>}</td>
                  <td>{t.counterparty}</td><td>{t.category}</td>
                  <td>
                    <StatusBadge status={t.status} />
                    {t.matchedInvoice && <div className="muted">SDI {t.matchedInvoice}</div>}
                  </td>
                  <td className={`r ${t.amount >= 0 ? 'pos' : 'neg'}`}>{eur(t.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
