import type { Tx } from '../data/seed'
import { eur } from '../lib'
import EmptyState from './EmptyState'

type Props = {
  items: Tx[]
  notice: string
  onResolve: (tx: Tx, action: 'accept' | 'reject') => void
}

export default function ExceptionsPanel({ items, notice, onResolve }: Props) {
  return (
    <section className="card" aria-labelledby="exceptions-title">
      <h2 id="exceptions-title">Exceptions ({items.length})</h2>
      <p className="muted">Movements with no certain match. Review the suggested SDI invoice and accept or reject it.</p>
      <div role="status" className="notice">{notice}</div>
      {items.length === 0 ? (
        <EmptyState title="No open exceptions." hint="Every movement has a certain match." />
      ) : (
        <ul className="exc-list">
          {items.map((t) => (
            <li key={t.id} className="exc-item">
              <div className="exc-main">
                <strong>{t.description}</strong>
                <div className="muted">{t.counterparty} · {t.date} · {eur(t.amount)}</div>
                {t.suggestion && (
                  <div className="suggestion">
                    Suggested match: SDI invoice <strong>{t.suggestion.invoice}</strong> · {t.suggestion.party} ·{' '}
                    {eur(t.suggestion.invoiceAmount)} · {t.suggestion.confidence}% confidence
                    <div className="muted">{t.suggestion.reason}</div>
                  </div>
                )}
              </div>
              <div className="exc-actions">
                <button className="action" aria-label={`Accept match for ${t.description}`} onClick={() => onResolve(t, 'accept')}>Accept</button>
                <button className="secondary" aria-label={`Reject match for ${t.description}`} onClick={() => onResolve(t, 'reject')}>Reject</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
