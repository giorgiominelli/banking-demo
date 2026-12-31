import { useMemo, useState } from 'react'
import { accountant, integrations, type Invoice, type Tx } from '../data/seed'
import { eur } from '../lib'
import { exportFiles, sharedSummary, type CsvFile } from '../accountant'

type Props = { invoices: Invoice[]; txs: Tx[] }

// Standard CSV, UTF-8 with a byte order mark so that Excel shows accented characters correctly.
function download(file: CsvFile) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', file.content], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export default function Accountant({ invoices, txs }: Props) {
  const [notice, setNotice] = useState('')
  const s = useMemo(() => sharedSummary(txs, invoices), [txs, invoices])
  const files = useMemo(() => exportFiles(txs, invoices), [txs, invoices])

  const onDownload = (f: CsvFile) => {
    download(f)
    setNotice(`Downloaded ${f.name} (${f.rows} ${f.rows === 1 ? 'row' : 'rows'}, synthetic demo data).`)
  }

  return (
    <div className="accountant">
      <h1>Accountant</h1>

      <section className="card" aria-labelledby="acc-shared-title">
        <h2 id="acc-shared-title">Shared view for the commercialista</h2>
        <p className="muted">What {accountant.firm} sees when they open the shared link: the same figures as you, with no way to edit, pay or approve anything.</p>
        <dl className="kv">
          <div><dt>Firm</dt><dd>{accountant.firm}</dd></div>
          <div><dt>Contact</dt><dd>{accountant.contact}</dd></div>
          <div><dt>Access</dt><dd><span className="badge badge-pay-na"><span aria-hidden="true">🔒</span> {accountant.access}</span></dd></div>
          <div><dt>Shared since</dt><dd>{accountant.sharedSince}</dd></div>
          <div><dt>Last viewed</dt><dd>{accountant.lastViewed}</dd></div>
          <div><dt>Includes</dt><dd>{accountant.scope.join(', ')}</dd></div>
        </dl>
      </section>

      <section className="tiles" aria-label="Shared data summary">
        <div className="tile">
          <div className="muted">Movements</div>
          <div className="tile-value" data-testid="acc-movements">{s.movements.count}</div>
          <div className="muted">{s.movements.reconciled} reconciled · {s.movements.open} open</div>
        </div>
        <div className="tile">
          <div className="muted">Invoices (SDI)</div>
          <div className="tile-value" data-testid="acc-invoices">{s.invoices.count}</div>
          <div className="muted">{s.invoices.issued} issued · {s.invoices.received} received</div>
        </div>
        <div className="tile">
          <div className="muted">F24 receipts</div>
          <div className="tile-value" data-testid="acc-f24">{s.f24.count}</div>
          <div className="muted">{eur(s.f24.total)} paid</div>
        </div>
      </section>

      <section className="card" aria-labelledby="acc-ready-title">
        <h2 id="acc-ready-title">Ready for the accountant?</h2>
        <ul className="checks">
          {s.checks.map((c) => (
            <li key={c.id}>
              <span className={`badge ${c.ok ? 'badge-reconciled' : 'badge-to_reconcile'}`}><span aria-hidden="true">{c.ok ? '✓' : '!'}</span> {c.ok ? 'OK' : 'Check'}</span>
              <div><strong>{c.label}</strong><div className="muted">{c.detail}</div></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="acc-export-title">
        <h2 id="acc-export-title">Export package</h2>
        <p className="muted">Standard CSV files, UTF-8, one row per record, amounts in EUR with a dot as decimal separator. Synthetic demo data only.</p>
        <div role="status" className="notice">{notice}</div>
        <ul className="export-list">
          {files.map((f) => (
            <li key={f.name}>
              <div><strong>{f.label}</strong><div className="muted">{f.name} · {f.rows} {f.rows === 1 ? 'row' : 'rows'}</div></div>
              <button type="button" className="secondary" aria-label={`Download ${f.label.toLowerCase()} CSV`} onClick={() => onDownload(f)}>Download CSV</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="acc-int-title">
        <h2 id="acc-int-title">Accounting platforms</h2>
        <p className="muted">Concept placeholders: these integrations do not exist in this demo and nothing is sent to any platform.</p>
        <div className="int-grid">
          {integrations.map((i) => (
            <article className="int-card" key={i.id} aria-label={`${i.name} integration`}>
              <div className="int-head"><h3>{i.name}</h3><span className="badge badge-pay-na">Concept</span></div>
              <div className="muted">{i.summary}</div>
              <div><span className="badge badge-pay-unpaid"><span aria-hidden="true">–</span> Not connected</span></div>
              <button type="button" className="secondary" disabled aria-label={`Connect ${i.name} (not available)`}>Connect</button>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
