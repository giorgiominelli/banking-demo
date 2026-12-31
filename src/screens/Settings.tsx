import { useState } from 'react'
import {
  CHANNELS, CHANNEL_LABEL, PERMISSIONS, PERMISSION_LABEL, ROLES, ROLE_PERMISSIONS, TODAY,
  companyProfile, connectedAccounts, defaultNotifications, kybItems, notificationEvents, users as seedUsers,
  type Channel, type Role,
} from '../data/seed'
import {
  CONSENT_LABEL, REFRESH_LABEL, assignableRoles, canChangeRole, changeRole, consentState, kybOverall, reconnect, refreshState, togglePref,
  type ConsentState, type RefreshState,
} from '../settings'

const CONSENT_BADGE: Record<ConsentState, [string, string]> = { connected: ['badge-reconciled', '✓'], expiring: ['badge-to_reconcile', '!'], expired: ['badge-exception', '✕'] }
const REFRESH_BADGE: Record<RefreshState, [string, string]> = { ok: ['badge-reconciled', '✓'], due_soon: ['badge-to_reconcile', '!'], overdue: ['badge-exception', '✕'], requested: ['badge-pay-na', '↻'] }

const dayWord = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

export default function Settings() {
  const [notice, setNotice] = useState('')
  const [users, setUsers] = useState(seedUsers)
  const [accounts, setAccounts] = useState(connectedAccounts)
  const [prefs, setPrefs] = useState(defaultNotifications)
  const [requested, setRequested] = useState<Record<string, string>>({})
  const overall = kybOverall(kybItems, requested)

  return (
    <div className="settings">
      <h1>Settings</h1>
      <div role="status" className="notice">{notice}</div>

      <section className="card" aria-labelledby="set-company-title">
        <h2 id="set-company-title">Company profile</h2>
        <p className="muted">Synthetic data: the company, people and identifiers below are fictional.</p>
        <dl className="kv">
          <div><dt>Legal name</dt><dd>{companyProfile.legalName}</dd></div>
          <div><dt>Legal form</dt><dd>{companyProfile.legalForm}</dd></div>
          <div><dt>Partita IVA</dt><dd>{companyProfile.partitaIva}</dd></div>
          <div><dt>Codice fiscale</dt><dd>{companyProfile.codiceFiscale}</dd></div>
          <div><dt>Registered office</dt><dd>{companyProfile.registeredOffice}</dd></div>
          <div><dt>PEC</dt><dd>{companyProfile.pec}</dd></div>
          <div><dt>Codice destinatario (SDI)</dt><dd>{companyProfile.codiceDestinatario}</dd></div>
          <div><dt>Legal representative</dt><dd>{companyProfile.legalRepresentative}</dd></div>
          <div><dt>Incorporated</dt><dd>{companyProfile.incorporated}</dd></div>
        </dl>
      </section>

      <section className="card" aria-labelledby="set-users-title">
        <h2 id="set-users-title">Users and roles</h2>
        <table className="tx" aria-label="Users">
          <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Last sign-in</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}<div className="muted">{u.email}</div></td>
                <td>
                  {canChangeRole(u) ? (
                    <select aria-label={`Role for ${u.name}`} value={u.role} onChange={(e) => {
                      const role = e.target.value as Role
                      setUsers((cur) => changeRole(cur, u.id, role))
                      setNotice(`Role for ${u.name} changed to ${role} (demo: no permissions are actually applied).`)
                    }}>
                      {assignableRoles(ROLES).map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  ) : (<>{u.role}<div className="muted">Fixed: there is always one Owner</div></>)}
                </td>
                <td>
                  <span className={`badge ${u.status === 'active' ? 'badge-reconciled' : 'badge-pay-na'}`}>
                    <span aria-hidden="true">{u.status === 'active' ? '✓' : '✉'}</span> {u.status === 'active' ? 'Active' : 'Invited'}
                  </span>
                </td>
                <td>{u.lastSignIn ?? 'Never'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>What each role can do</h3>
        <table className="tx" aria-label="Role permissions">
          <thead><tr><th>Role</th>{PERMISSIONS.map((p) => <th key={p}>{PERMISSION_LABEL[p]}</th>)}</tr></thead>
          <tbody>
            {ROLES.map((r) => (
              <tr key={r}>
                <td>{r}</td>
                {PERMISSIONS.map((p) => (<td key={p}>{ROLE_PERMISSIONS[r].includes(p) ? '✓ Yes' : '– No'}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card" aria-labelledby="set-accounts-title">
        <h2 id="set-accounts-title">Connected accounts</h2>
        <table className="tx" aria-label="Connected accounts">
          <thead><tr><th>Account</th><th>IBAN</th><th>Connection</th><th>Last sync</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {accounts.map((a) => {
              const c = consentState(a)
              const [cls, icon] = CONSENT_BADGE[c.state]
              return (
                <tr key={a.id}>
                  <td>{a.name}<div className="muted">{a.bank}</div></td>
                  <td className="iban-cell">{a.iban}</td>
                  <td>{a.connection === 'primary' ? 'Primary account' : 'Open banking'}</td>
                  <td>{a.lastSync}</td>
                  <td>
                    <span className={`badge ${cls}`}><span aria-hidden="true">{icon}</span> {CONSENT_LABEL[c.state]}</span>
                    {a.consentExpires && (
                      <div className="muted">{c.state === 'expired' ? `Expired ${dayWord(c.days ?? 0)} ago` : `Valid until ${a.consentExpires}`}</div>
                    )}
                  </td>
                  <td>
                    {c.state !== 'connected' && (
                      <button type="button" className="secondary" aria-label={`Reconnect ${a.name}`} onClick={() => {
                        setAccounts((cur) => reconnect(cur, a.id))
                        setNotice(`${a.name} reconnected (demo: no bank was contacted).`)
                      }}>Reconnect</button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section className="card" aria-labelledby="set-notif-title">
        <h2 id="set-notif-title">Notifications</h2>
        <table className="tx" aria-label="Notification preferences">
          <thead><tr><th>Event</th>{CHANNELS.map((c) => <th key={c}>{CHANNEL_LABEL[c]}</th>)}</tr></thead>
          <tbody>
            {notificationEvents.map((ev) => (
              <tr key={ev.id}>
                <td>{ev.label}</td>
                {CHANNELS.map((ch: Channel) => (
                  <td key={ch}>
                    <input type="checkbox" aria-label={`${CHANNEL_LABEL[ch]}: ${ev.label}`} checked={prefs[ev.id][ch]} onChange={() => {
                      setPrefs((p) => togglePref(p, ev.id, ch))
                      setNotice(`Notification preference saved (demo): ${CHANNEL_LABEL[ch]}, ${ev.label}.`)
                    }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card" aria-labelledby="set-kyb-title">
        <h2 id="set-kyb-title">AML / KYB data refresh</h2>
        <p>
          <span className={`badge ${REFRESH_BADGE[overall.state][0]}`} data-testid="kyb-overall">
            <span aria-hidden="true">{REFRESH_BADGE[overall.state][1]}</span> {overall.label}
          </span>
        </p>
        <table className="tx" aria-label="AML and KYB data refresh">
          <thead><tr><th>Data</th><th>Last refresh</th><th>Next due</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {kybItems.map((i) => {
              const r = refreshState(i, requested)
              const [cls, icon] = REFRESH_BADGE[r.state]
              return (
                <tr key={i.id} className={r.state === 'overdue' ? 'overdue' : undefined}>
                  <td>{i.label}</td>
                  <td>{i.lastRefresh}</td>
                  <td>{i.nextDue}</td>
                  <td>
                    <span className={`badge ${cls}`}><span aria-hidden="true">{icon}</span> {REFRESH_LABEL[r.state]}</span>
                    <div className="muted">
                      {r.state === 'requested' ? `Requested ${requested[i.id]}` : r.state === 'overdue' ? `Overdue · ${dayWord(r.days)}` : `Due in ${dayWord(r.days)}`}
                    </div>
                  </td>
                  <td>
                    {(r.state === 'overdue' || r.state === 'due_soon') && (
                      <button type="button" className="secondary" aria-label={`Request refresh for ${i.label}`} onClick={() => {
                        setRequested((cur) => ({ ...cur, [i.id]: TODAY }))
                        setNotice(`Refresh requested for ${i.label} (demo: nothing is sent).`)
                      }}>Request refresh</button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="muted">Illustrative demo status only: it does not describe a real compliance process or its deadlines. Check the actual AML/KYB requirements with Compliance.</p>
      </section>
    </div>
  )
}
