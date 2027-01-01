import { useEffect, useRef, useState } from 'react'

// Product-thinking preview, not a switching service: everything here is a local, mocked simulation.
// Three steps: 1 Connect (mock AIS, no credentials), 2 Scan, 3 Checklist. Mirrored in demo.html (assistantPanel).
export type PaItem = { id: string; text: string; reason?: string }
export type PaGroup = { id: 'ready' | 'confirm' | 'keep' | 'blocked'; title: string; items: PaItem[] }

export const PA_GROUPS: PaGroup[] = [
  { id: 'ready', title: 'Ready to move', items: [
    { id: 'r1', text: 'Update the IBAN on new SDI invoices' },
    { id: 'r2', text: 'Invite the commercialista and connect accounting' },
    { id: 'r3', text: 'Move subscriptions and supplier beneficiaries' },
  ] },
  { id: 'confirm', title: 'Needs counterparty confirmation', items: [
    { id: 'c1', text: 'Send a verified IBAN-change notice to recurring customers' },
    { id: 'c2', text: 'Move POS settlements' },
    { id: 'c3', text: 'Update the payroll debit account' },
    { id: 'c4', text: 'Notify SDD Core creditors of the new IBAN' },
  ] },
  { id: 'keep', title: 'Keep the old account for now', items: [
    { id: 'k1', text: '2 issued SDI invoices still carry the old IBAN', reason: 'Customers may still pay the old IBAN.' },
    { id: 'k2', text: '1 future F24 was already sent from the old account', reason: 'The debit is already scheduled there.' },
  ] },
  { id: 'blocked', title: 'Blocked for now', items: [
    { id: 'b1', text: 'SDD B2B mandate cannot be received yet', reason: 'Not supported in this demo yet.' },
    { id: 'b2', text: 'RiBa collections are not supported yet', reason: 'Not supported in this demo yet.' },
  ] },
]
export const PA_ACTIONABLE = PA_GROUPS.filter((g) => g.id === 'ready' || g.id === 'confirm').flatMap((g) => g.items).length
export const PA_START = 46
export const PA_CAP = 82
export const PA_FOUND = 37
export const PA_BANK = { name: 'Banca Fittizia S.p.A. — business account', iban: 'IT00 Y000 **** **** **** 123' }
export const PA_STEPS = ['Connect', 'Scan', 'Checklist'] as const
export const PA_SCAN_LINES = [
  'Reading 12 months of movements',
  'Detecting recurring customers, POS settlements and direct debits',
  'Checking SDI invoices, future F24 and accountant dependencies',
]
export const PA_SCAN_MS = 1400
export const PA_DONE_MESSAGE = 'Almost ready: keep the old account open for the blocked dependencies.'

// Starts at 46% and reaches the 82% cap when every actionable item is done; the blockers keep it below 100%.
export function paScore(done: number): number {
  const d = Math.min(Math.max(done, 0), PA_ACTIONABLE)
  return d === PA_ACTIONABLE ? PA_CAP : PA_START + Math.round(((PA_CAP - PA_START) * d) / PA_ACTIONABLE)
}

export default function PrimaryAccountChecklist({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<'connect' | 'scan' | 'checklist'>('connect')
  const [consent, setConsent] = useState(false)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => { headingRef.current?.focus() }, [phase])
  useEffect(() => {
    if (phase !== 'scan') return
    const t = setTimeout(() => setPhase('checklist'), PA_SCAN_MS)
    return () => clearTimeout(t)
  }, [phase])

  const toggle = (id: string) => setChecked((cur) => {
    const next = new Set(cur)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })
  const done = checked.size
  const score = paScore(done)
  const allDone = done === PA_ACTIONABLE
  const step = phase === 'connect' ? 0 : phase === 'scan' ? 1 : 2
  const title = phase === 'connect' ? 'Connect your old account' : phase === 'scan' ? 'Scanning the old account' : 'Switching checklist'
  const reset = () => { setChecked(new Set()); setConsent(false); setPhase('connect') }

  return (
    <section className="assistant-panel pa-panel" aria-labelledby="pa-title">
      <div className="pa-head">
        <h2 id="pa-title" ref={headingRef} tabIndex={-1}>{title}</h2>
        <button type="button" className="secondary" onClick={onBack}>Back</button>
      </div>

      <ol className="pa-steps" aria-label="Account switch steps">
        {PA_STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined} className={i === step ? 'current' : undefined}>{i + 1} {s}</li>
        ))}
      </ol>

      {phase === 'connect' ? (
        <div className="pa-connect">
          <p className="muted">In the real product, AIS gives read-only access to balances and movements after the owner consents at their bank. In this demo the connection is simulated and no credentials are requested.</p>
          <div className="pa-bank" role="group" aria-label="Bank">
            <strong>{PA_BANK.name}</strong>
            <span className="muted">{PA_BANK.iban}</span>
          </div>
          <label className="pa-consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I consent to a read-only mock AIS connection for this demo.</span>
          </label>
          <div className="form-actions">
            <button type="button" className="action" disabled={!consent} onClick={() => setPhase('scan')}>Connect with AIS (mock)</button>
            <button type="button" className="secondary" onClick={() => setPhase('scan')}>Upload statement or CBI file instead (mock)</button>
          </div>
        </div>
      ) : phase === 'scan' ? (
        <div className="pa-scan">
          <ul className="pa-scan-lines">
            {PA_SCAN_LINES.map((l) => <li key={l}>{l}</li>)}
          </ul>
          <p role="status" className="muted">Scanning the old account (mock). No bank is contacted and no real data is read.</p>
        </div>
      ) : (
        <>
          <div className="pa-result">
            <p className="pa-found"><strong>{PA_FOUND} dependencies found</strong></p>
            <p className="muted">Grouped below into {PA_GROUPS.reduce((n, g) => n + g.items.length, 0)} actions. Ticking an item only simulates it: nothing is sent to any bank, customer or creditor (mock).</p>
            <div className="pa-score">
              <span id="pa-score-label">Safe-to-close score: <strong data-testid="pa-score">{score}%</strong></span>
              <div className="progress" role="progressbar" aria-labelledby="pa-score-label" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-valuetext={`${score}% safe to close`}>
                <div className="progress-fill" style={{ width: `${score}%` }} />
              </div>
            </div>
            <p role="status" className="pa-message">
              {allDone ? PA_DONE_MESSAGE : `${done} of ${PA_ACTIONABLE} actions done (simulated). The score stays capped at ${PA_CAP}% while blockers remain.`}
            </p>
          </div>

          {PA_GROUPS.map((g) => (
            <section key={g.id} className="pa-group" aria-labelledby={`pa-g-${g.id}`}>
              <h3 id={`pa-g-${g.id}`}>{g.title}</h3>
              <ul>
                {g.items.map((it) => (
                  <li key={it.id} className="pa-item">
                    {g.id === 'ready' || g.id === 'confirm' ? (
                      <>
                        <label>
                          <input type="checkbox" checked={checked.has(it.id)} onChange={() => toggle(it.id)} />
                          <span>{it.text}</span>
                        </label>
                        {checked.has(it.id) && <span className="badge badge-reconciled">✓ Done (mock)</span>}
                      </>
                    ) : (
                      <>
                        <span className="pa-text">{it.text}<span className="muted pa-reason"> {it.reason}</span></span>
                        {g.id === 'keep'
                          ? <span className="badge badge-to_reconcile">● Keep old account</span>
                          : <span className="badge badge-overdue">✕ Blocked</span>}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div className="form-actions"><button type="button" className="link" onClick={reset}>Reset</button></div>
        </>
      )}
    </section>
  )
}
