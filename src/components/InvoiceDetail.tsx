import type { Invoice, Tx } from '../data/seed'
import { eur } from '../lib'
import { paymentInfo, splitVat } from '../invoices'
import StatusBadge from './StatusBadge'
import EmptyState from './EmptyState'
import { PayBadges, SdiBadge } from './InvoiceBadges'

type Props = { invoice: Invoice; txs: Tx[]; onClose: () => void; onShowMovement: (tx: Tx) => void }

export default function InvoiceDetail({ invoice: inv, txs, onClose, onShowMovement }: Props) {
  const info = paymentInfo(inv, txs)
  const { net, vat } = splitVat(inv.amount, inv.vatRate)
  return (
    <aside className="card detail" aria-label="Invoice details">
      <div className="detail-head">
        <h2>Invoice {inv.number}</h2>
        <button className="secondary" onClick={onClose}>Close</button>
      </div>
      <dl>
        <div><dt>Type</dt><dd>{inv.direction === 'issued' ? 'Issued (to customer)' : 'Received (from supplier)'}</dd></div>
        <div><dt>Counterparty</dt><dd>{inv.counterparty}</dd></div>
        <div><dt>Description</dt><dd>{inv.description}</dd></div>
        <div><dt>Issue date</dt><dd>{inv.issueDate}</dd></div>
        <div><dt>Due date</dt><dd>{inv.dueDate}</dd></div>
        <div><dt>Net amount</dt><dd>{eur(net)}</dd></div>
        <div><dt>VAT ({inv.vatRate}%)</dt><dd>{eur(vat)}</dd></div>
        <div><dt>Total</dt><dd><strong>{eur(inv.amount)}</strong></dd></div>
        <div><dt>SDI status</dt><dd><SdiBadge status={inv.sdiStatus} /></dd></div>
        <div><dt>SDI identifier</dt><dd>{inv.sdiId}</dd></div>
        <div><dt>SDI date</dt><dd>{inv.sdiDate}</dd></div>
        <div><dt>Payment</dt><dd><PayBadges info={info} /></dd></div>
        {info.base !== 'na' && (
          <>
            <div><dt>Paid</dt><dd>{eur(info.paid)}</dd></div>
            <div><dt>Outstanding</dt><dd>{eur(info.outstanding)}</dd></div>
          </>
        )}
      </dl>

      {inv.rejectionReason && <p className="notice-box" role="note"><strong>Rejected by SDI.</strong> {inv.rejectionReason}</p>}

      <h3>Bank movements</h3>
      {inv.sdiStatus === 'rejected' ? (
        <p className="muted">Rejected invoices are not payable until corrected and resent.</p>
      ) : info.movements.length === 0 ? (
        <EmptyState title="No matching bank movement yet." hint="A reconciled payment will appear here." />
      ) : (
        <ul className="mov-list">
          {info.movements.map((t) => (
            <li key={t.id}>
              <div><strong>{t.description}</strong></div>
              <div className="muted">{t.date} · {eur(t.amount)} · <StatusBadge status={t.status} /></div>
              <button className="link" onClick={() => onShowMovement(t)}>Show in Transactions</button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
