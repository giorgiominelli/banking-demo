import { connectedAccounts, kybItems, users } from './data/seed'
import { canChangeRole, changeRole, consentState, kybOverall, reconnect, refreshState, togglePref } from './settings'
import { defaultNotifications } from './data/seed'

describe('users and roles', () => {
  it('changes the role of a user', () => {
    expect(changeRole(users, 'u4', 'Approver').find((u) => u.id === 'u4')?.role).toBe('Approver')
  })
  it('never changes the Owner, and never makes someone else Owner', () => {
    expect(canChangeRole(users[0])).toBe(false)
    expect(changeRole(users, 'u1', 'Viewer')[0].role).toBe('Owner')
    expect(changeRole(users, 'u4', 'Owner').find((u) => u.id === 'u4')?.role).toBe('Viewer')
    expect(changeRole(users, 'u4', 'Approver').filter((u) => u.role === 'Owner')).toHaveLength(1)
  })
})

describe('connected accounts', () => {
  const byId = (id: string) => connectedAccounts.find((a) => a.id === id)!
  it('derives the consent state from the expiry date', () => {
    expect(consentState(byId('a1'))).toEqual({ state: 'connected' })
    expect(consentState(byId('a2'))).toEqual({ state: 'connected', days: 80 })
    expect(consentState(byId('a3'))).toEqual({ state: 'expiring', days: 11 })
    expect(consentState(byId('a4'))).toEqual({ state: 'expired', days: 15 })
  })
  it('reconnect renews the consent for 90 days and syncs today', () => {
    const a = reconnect(connectedAccounts, 'a4').find((x) => x.id === 'a4')!
    expect(a).toMatchObject({ consentExpires: '2027-04-04', lastSync: '2027-01-04' })
    expect(consentState(a).state).toBe('connected')
  })
  it('reconnect leaves the primary account alone', () => {
    expect(reconnect(connectedAccounts, 'a1')).toEqual(connectedAccounts)
  })
})

describe('notifications', () => {
  it('toggles one channel of one event only', () => {
    const p = togglePref(defaultNotifications, 'payment_received', 'email')
    expect(p.payment_received).toEqual({ email: true, app: true })
    expect(p.deadline).toEqual(defaultNotifications.deadline)
    expect(defaultNotifications.payment_received.email).toBe(false)
  })
})

describe('AML / KYB refresh', () => {
  it('derives each status from the due date', () => {
    expect(kybItems.map((i) => refreshState(i, {}))).toEqual([
      { state: 'ok', days: 253 }, { state: 'ok', days: 253 }, { state: 'due_soon', days: 37 }, { state: 'overdue', days: 15 },
    ])
  })
  it('summarises the worst status', () => {
    expect(kybOverall(kybItems, {})).toEqual({ state: 'overdue', label: 'Action needed' })
    expect(kybOverall(kybItems, { k4: '2027-01-04' })).toEqual({ state: 'due_soon', label: 'Review soon' })
    expect(kybOverall(kybItems.slice(0, 2), {})).toEqual({ state: 'ok', label: 'Up to date' })
  })
  it('a requested refresh shows as requested', () => {
    expect(refreshState(kybItems[3], { k4: '2027-01-04' }).state).toBe('requested')
  })
})
