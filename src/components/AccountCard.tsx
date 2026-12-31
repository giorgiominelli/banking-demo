import { useState } from 'react'
import { company } from '../data/seed'
import { eur, pctText } from '../lib'
import { copyText } from '../clipboard'

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {off ? (<><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></>) : (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>)}
    </svg>
  )
}

function CopyIcon({ done }: { done: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {done ? (<polyline points="20 6 9 17 4 12" />) : (<><path d="M9 9h11a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2z" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>)}
    </svg>
  )
}

type Props = { balance: number; change: number; pct: number }

export default function AccountCard({ balance, change, pct }: Props) {
  const [hidden, setHidden] = useState(false)
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle')

  const copy = async () => {
    const ok = await copyText(company.iban)
    setCopied(ok ? 'ok' : 'fail')
    setTimeout(() => setCopied('idle'), 2500)
  }

  return (
    <section className="account-card" aria-label="Balance">
      <span className="shape shape-1" aria-hidden="true" />
      <span className="shape shape-2" aria-hidden="true" />
      <span className="shape shape-3" aria-hidden="true" />
      <div className="account-top">
        <span className="account-brand">Banking Demo</span>
        <span className="account-sub">{company.accountLabel} · {company.name}</span>
      </div>
      <div className="account-label">Available balance</div>
      <div className="account-balance-row">
        <div className="account-balance" data-testid="balance">{hidden ? '€ ••••••' : eur(balance)}</div>
        <button type="button" className="icon-btn" aria-pressed={hidden} aria-label={hidden ? 'Show balance' : 'Hide balance'} onClick={() => setHidden((h) => !h)}>
          <EyeIcon off={hidden} />
        </button>
      </div>
      <div className="chip chip-light" data-testid="balance-change">
        <span aria-hidden="true">{change >= 0 ? '▲' : '▼'}</span>{' '}
        {hidden ? '••••' : `${eur(Math.abs(change))} (${pctText(Math.abs(pct))})`} in December
      </div>
      <div className="account-iban">
        <span className="account-label">IBAN</span>
        <div className="iban-row">
          <div className="iban-value">{company.iban}</div>
          <button type="button" className={copied === 'ok' ? 'copy-btn copied' : 'copy-btn'} aria-label="Copy IBAN" title={copied === 'ok' ? 'Copied' : 'Copy IBAN'} onClick={copy}>
            <CopyIcon done={copied === 'ok'} />
          </button>
        </div>
      </div>
      <div role="status" className="account-status">{copied === 'ok' ? 'IBAN copied to the clipboard.' : copied === 'fail' ? 'Could not copy: select the IBAN and copy it manually.' : ''}</div>
    </section>
  )
}
