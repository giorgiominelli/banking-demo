import { useState } from 'react'
import type { Tx } from '../data/seed'
import type { FlowId } from '../assistant'
import { balanceOf, eur } from '../lib'
import TransferFlow from '../components/payments/TransferFlow'
import F24Flow from '../components/payments/F24Flow'
import PagoPAFlow from '../components/payments/PagoPAFlow'

type Props = { initialTab?: FlowId; txs: Tx[]; onPay: (tx: Tx) => void; onViewTransactions: (reference: string) => void }
const TABS: [FlowId, string][] = [['transfer', 'SEPA / Instant transfer'], ['f24', 'F24'], ['pagopa', 'PagoPA notice']]

export default function Payments(props: Props) {
  const [tab, setTab] = useState<FlowId>(props.initialTab ?? 'transfer')
  const flow = { txs: props.txs, onPay: props.onPay, onViewTransactions: props.onViewTransactions }
  return (
    <div className="payments">
      <h1>Payments</h1>
      <p className="muted">Available balance: <strong data-testid="available-balance">{eur(balanceOf(props.txs))}</strong>. Demo flows: no real payment is made.</p>
      <div role="tablist" aria-label="Payment type" className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="payment-panel" className={tab === id ? 'tab active' : 'tab'} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <section className="card" role="tabpanel" id="payment-panel" aria-labelledby={`tab-${tab}`}>
        {tab === 'transfer' && <TransferFlow {...flow} />}
        {tab === 'f24' && <F24Flow {...flow} />}
        {tab === 'pagopa' && <PagoPAFlow {...flow} />}
      </section>
    </div>
  )
}
