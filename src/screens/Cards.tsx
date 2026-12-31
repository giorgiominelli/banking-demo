import { useMemo, useState } from 'react'
import { users, type BankCard, type CardKind } from '../data/seed'
import { eur } from '../lib'
import {
  EMPTY_CARD_FORM, KIND_LABEL, STATUS_ICON, STATUS_LABEL, USAGE_LABEL, cardTitle, createCard, maskedNumber, totals, usage, validateLimit, validateNewCard, type NewCardForm,
} from '../cards'

type Props = { cards: BankCard[]; onToggleFreeze: (id: string) => void; onEditLimit: (id: string, limit: string) => void; onRequest: (c: BankCard) => void }

// Active team members can hold a card; the accountant and pending invitations cannot.
const HOLDERS = users.filter((u) => u.status === 'active' && u.role !== 'Accountant').map((u) => u.name)

export default function Cards({ cards, onToggleFreeze, onEditLimit, onRequest }: Props) {
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [limitDraft, setLimitDraft] = useState('')
  const [limitError, setLimitError] = useState<string | undefined>()
  const [form, setForm] = useState<NewCardForm>(EMPTY_CARD_FORM)
  const [errors, setErrors] = useState<ReturnType<typeof validateNewCard>>({})
  const t = useMemo(() => totals(cards), [cards])

  const startEdit = (c: BankCard) => { setEditing(c.id); setLimitDraft(String(c.limit)); setLimitError(undefined) }
  const saveLimit = (c: BankCard) => {
    const err = validateLimit(limitDraft, c.spent)
    if (err) { setLimitError(err); return }
    onEditLimit(c.id, limitDraft)
    setEditing(null)
    setNotice(`Monthly limit for ${cardTitle(c)} set to ${eur(Number(limitDraft.trim()))} (demo).`)
  }
  const freeze = (c: BankCard) => {
    onToggleFreeze(c.id)
    setNotice(c.status === 'frozen' ? `${cardTitle(c)} unfrozen: payments are allowed again (demo).` : `${cardTitle(c)} frozen: payments are blocked (demo).`)
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validateNewCard(form, HOLDERS)
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    const card = createCard(form, cards)
    onRequest(card)
    setNotice(card.kind === 'virtual'
      ? `Virtual card issued for ${card.holder}: ${maskedNumber(card)} (demo: not a real card).`
      : `Physical card requested for ${card.holder} (demo: no card will be sent).`)
    setForm(EMPTY_CARD_FORM)
  }
  const set = <K extends keyof NewCardForm>(k: K, v: NewCardForm[K]) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <div className="cards">
      <h1>Cards</h1>

      <section className="tiles" aria-label="Cards summary">
        <div className="tile"><div className="muted">Active cards</div><div className="tile-value" data-testid="cards-active">{t.active}</div><div className="muted">{t.frozen} frozen · {t.requested} requested</div></div>
        <div className="tile"><div className="muted">Spent this month</div><div className="tile-value" data-testid="cards-spent">{eur(t.spent)}</div><div className="muted">of {eur(t.limits)} in limits ({t.pct}%)</div></div>
        <div className="tile"><div className="muted">Cards</div><div className="tile-value" data-testid="cards-total">{cards.length}</div><div className="muted">{cards.filter((c) => c.kind === 'physical').length} physical · {cards.filter((c) => c.kind === 'virtual').length} virtual</div></div>
      </section>

      <div role="status" className="notice">{notice}</div>

      <section aria-label="Team cards" className="card-grid">
        {cards.map((c) => {
          const u = usage(c)
          const title = cardTitle(c)
          return (
            <article key={c.id} className={`bank-card${c.status === 'frozen' ? ' is-frozen' : ''}`} aria-label={`Card: ${title}${c.last4 ? ` ending ${c.last4}` : ''}`}>
              <div className="bank-card-head">
                <span className="badge badge-pay-na">{KIND_LABEL[c.kind]}</span>
                <span className={`badge ${c.status === 'active' ? 'badge-reconciled' : c.status === 'frozen' ? 'badge-exception' : 'badge-to_reconcile'}`}>
                  <span aria-hidden="true">{STATUS_ICON[c.status]}</span> {STATUS_LABEL[c.status]}
                </span>
              </div>
              <h2 className="bank-card-title">{title}</h2>
              <div className="muted">Holder: {c.holder}</div>
              <div className="pan">{maskedNumber(c)}</div>
              {c.expiry && <div className="muted">Expires {c.expiry}</div>}
              <div className="spend">
                <div className="spend-row"><span>{eur(c.spent)} of {eur(c.limit)}</span><span>{u.pct}%</span></div>
                <div className={`progress ${u.level}`} role="progressbar" aria-label={`Spend this month for ${title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={u.pct}>
                  <div className="progress-fill" style={{ width: `${u.barPct}%` }} />
                </div>
                <div className="muted">{u.level === 'ok' ? `${eur(u.remaining)} left this month` : <strong className="limit-flag"><span aria-hidden="true">!</span> {USAGE_LABEL[u.level]}</strong>}</div>
              </div>
              {editing === c.id ? (
                <div className="limit-edit">
                  <label htmlFor={`limit-${c.id}`}>Monthly limit for {title} (€)</label>
                  <input id={`limit-${c.id}`} inputMode="numeric" value={limitDraft} aria-invalid={limitError ? true : undefined} aria-describedby={limitError ? `limit-${c.id}-error` : undefined} onChange={(e) => setLimitDraft(e.target.value)} />
                  {limitError && <div className="error" id={`limit-${c.id}-error`} role="alert">{limitError}</div>}
                  <div className="form-actions">
                    <button type="button" className="action" onClick={() => saveLimit(c)}>Save limit</button>
                    <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="form-actions">
                  <button type="button" className="secondary" disabled={c.status === 'requested'} aria-label={`${c.status === 'frozen' ? 'Unfreeze' : 'Freeze'} ${title}`} onClick={() => freeze(c)}>{c.status === 'frozen' ? 'Unfreeze' : 'Freeze'}</button>
                  <button type="button" className="secondary" aria-label={`Edit limit for ${title}`} onClick={() => startEdit(c)}>Edit limit</button>
                </div>
              )}
            </article>
          )
        })}
      </section>

      <section className="card" aria-labelledby="card-new-title">
        <h2 id="card-new-title">Request a new card</h2>
        <form className="flow-form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="card-holder">Card holder</label>
            <select id="card-holder" value={form.holder} aria-invalid={errors.holder ? true : undefined} onChange={(e) => set('holder', e.target.value)}>
              <option value="">Choose…</option>
              {HOLDERS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
            {errors.holder && <div className="error" role="alert">{errors.holder}</div>}
          </div>
          <fieldset className="radios">
            <legend>Type</legend>
            {(['physical', 'virtual'] as CardKind[]).map((k) => (
              <label key={k}><input type="radio" name="card-kind" checked={form.kind === k} onChange={() => set('kind', k)} /> {KIND_LABEL[k]}</label>
            ))}
          </fieldset>
          <div className="field">
            <label htmlFor="card-label">Card name (optional)</label>
            <input id="card-label" value={form.label} aria-invalid={errors.label ? true : undefined} onChange={(e) => set('label', e.target.value)} />
            {errors.label && <div className="error" role="alert">{errors.label}</div>}
          </div>
          <div className="field">
            <label htmlFor="card-limit">Monthly limit (€)</label>
            <input id="card-limit" inputMode="numeric" value={form.limit} aria-invalid={errors.limit ? true : undefined} onChange={(e) => set('limit', e.target.value)} />
            {errors.limit && <div className="error" role="alert">{errors.limit}</div>}
          </div>
          <p className="muted">Virtual cards are issued at once. Physical cards stay “Requested” until delivered. Demo only: no real card is created.</p>
          <div className="form-actions"><button type="submit" className="action">Request card</button></div>
        </form>
      </section>
    </div>
  )
}
