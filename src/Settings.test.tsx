import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function openSettings() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
}
const bodyRows = (name: string) => within(screen.getByRole('table', { name })).getAllByRole('row').slice(1)

describe('Settings view', () => {
  it('shows the synthetic company profile', () => {
    openSettings()
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    const p = screen.getByRole('region', { name: 'Company profile' })
    expect(p).toHaveTextContent('Officina Verde S.r.l.')
    expect(p).toHaveTextContent('Partita IVAIT00000000000')
    expect(p).toHaveTextContent('Registered officeVia delle Industrie 12, 06132 Perugia (PG)')
    expect(p).toHaveTextContent('PECofficinaverde@pec.example.it')
    expect(p).toHaveTextContent('Legal representativeGiorgio Minelli')
    expect(p).toHaveTextContent('Codice destinatario (SDI)0000000')
    expect(p).toHaveTextContent('Synthetic data')
  })

  it('lists users and what each role can do', () => {
    openSettings()
    const users = bodyRows('Users')
    expect(users).toHaveLength(5)
    expect(users[0]).toHaveTextContent('Marco Esempio')
    expect(users[0]).toHaveTextContent('Fixed: there is always one Owner')
    expect(within(users[0]).queryByRole('combobox')).not.toBeInTheDocument()
    expect(users[3]).toHaveTextContent('Invited')
    expect(users[3]).toHaveTextContent('Never')
    const roles = bodyRows('Role permissions')
    expect(roles).toHaveLength(5)
    expect(roles[4]).toHaveTextContent('Accountant✓ Yes– No– No– No✓ Yes')
  })

  it('changes a role (mock) and never offers Owner', () => {
    openSettings()
    const sel = screen.getByRole('combobox', { name: 'Role for Paolo Demo' })
    expect(within(sel).getAllByRole('option').map((o) => o.textContent)).toEqual(['Admin', 'Approver', 'Viewer', 'Accountant'])
    fireEvent.change(sel, { target: { value: 'Viewer' } })
    expect(sel).toHaveValue('Viewer')
    expect(screen.getByRole('status')).toHaveTextContent('Role for Paolo Demo changed to Viewer (demo: no permissions are actually applied).')
  })

  it('shows consent state per account and reconnects (mock)', () => {
    openSettings()
    const rows = bodyRows('Connected accounts')
    expect(rows).toHaveLength(4)
    expect(rows[0]).toHaveTextContent('Primary account')
    expect(rows[1]).toHaveTextContent('Connected')
    expect(rows[1]).toHaveTextContent('Valid until 2027-03-25')
    expect(rows[2]).toHaveTextContent('Consent expiring')
    expect(rows[3]).toHaveTextContent('Consent expired')
    expect(rows[3]).toHaveTextContent('Expired 15 days ago')
    fireEvent.click(screen.getByRole('button', { name: 'Reconnect Former current account' }))
    expect(bodyRows('Connected accounts')[3]).toHaveTextContent('Valid until 2027-04-04')
    expect(screen.queryByRole('button', { name: 'Reconnect Former current account' })).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Former current account reconnected (demo: no bank was contacted).')
  })

  it('toggles notification preferences', () => {
    openSettings()
    const box = screen.getByRole('checkbox', { name: 'Email: Payment received' })
    expect(box).not.toBeChecked()
    fireEvent.click(box)
    expect(box).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'In-app: Payment received' })).toBeChecked()
    expect(screen.getByRole('status')).toHaveTextContent('Notification preference saved (demo): Email, Payment received.')
  })

  it('shows the AML / KYB refresh status and requests a refresh (mock)', () => {
    openSettings()
    expect(screen.getByTestId('kyb-overall')).toHaveTextContent('Action needed')
    const rows = bodyRows('AML and KYB data refresh')
    expect(rows).toHaveLength(4)
    expect(rows[0]).toHaveTextContent('Up to date')
    expect(rows[2]).toHaveTextContent('Due soon')
    expect(rows[2]).toHaveTextContent('Due in 37 days')
    expect(rows[3]).toHaveTextContent('Overdue · 15 days')
    expect(within(rows[0]).queryByRole('button')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Request refresh for AML questionnaire' }))
    expect(bodyRows('AML and KYB data refresh')[3]).toHaveTextContent('Refresh requested')
    expect(bodyRows('AML and KYB data refresh')[3]).toHaveTextContent('Requested 2027-01-04')
    expect(screen.getByTestId('kyb-overall')).toHaveTextContent('Review soon')
    expect(screen.getByRole('status')).toHaveTextContent('Refresh requested for AML questionnaire (demo: nothing is sent).')
    expect(screen.getByRole('region', { name: 'AML / KYB data refresh' })).toHaveTextContent('Illustrative demo status only')
  })
})
