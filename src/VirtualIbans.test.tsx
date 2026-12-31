import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { ibanError } from './payments'

function openVirtualIbans() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Virtual IBANs' }))
}
const bodyRows = () => within(screen.getByRole('table', { name: 'Virtual IBANs' })).getAllByRole('row').slice(1)
const rowOf = (name: string) => bodyRows().find((r) => within(r).queryByRole('button', { name }))!

describe('Virtual IBANs view', () => {
  it('lists virtual IBANs with collected amount, payments and reconciliation status', () => {
    openVirtualIbans()
    expect(screen.getByRole('heading', { name: 'Virtual IBANs' })).toBeInTheDocument()
    expect(screen.getByTestId('vib-collected')).toHaveTextContent('€ 23.580,00')
    expect(screen.getByTestId('vib-payments')).toHaveTextContent('7')
    expect(screen.getByTestId('vib-rate')).toHaveTextContent('57%')
    expect(bodyRows()).toHaveLength(7)

    const rossi = rowOf('Rossi Forniture')
    expect(rossi).toHaveTextContent('Customer: Rossi Forniture S.n.c.')
    expect(rossi).toHaveTextContent('IT64 Y999 9900 0009 0000 0000 001')
    expect(rossi).toHaveTextContent('€ 6.600,00')
    expect(rossi).toHaveTextContent('1 to review')
    expect(rossi).toHaveTextContent('1 of 2 matched')
    expect(rowOf('Bianchi Servizi')).toHaveTextContent('All reconciled')
    const events = rowOf('Event tickets 2027')
    expect(events).toHaveTextContent('Purpose')
    expect(events).toHaveTextContent('€ 0,00')
    expect(events).toHaveTextContent('No payments yet')
  })

  it('opens a detail panel listing the payments received and jumps to the movement', () => {
    openVirtualIbans()
    fireEvent.click(screen.getByRole('button', { name: 'Rossi Forniture' }))
    const panel = screen.getByRole('complementary', { name: 'Virtual IBAN details' })
    expect(within(panel).getByRole('heading', { name: 'Rossi Forniture' })).toBeInTheDocument()
    expect(within(panel).getByText('Invoice 2026/114')).toBeInTheDocument()
    expect(within(panel).getByText('Invoice 2026/107')).toBeInTheDocument()
    fireEvent.click(within(panel).getAllByRole('button', { name: 'Show in Transactions' })[1])
    expect(screen.getByRole('heading', { name: 'Transactions' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('Invoice 2026/107')
  })

  it('says so when no payment has been received', () => {
    openVirtualIbans()
    fireEvent.click(screen.getByRole('button', { name: 'Event tickets 2027' }))
    expect(within(screen.getByRole('complementary', { name: 'Virtual IBAN details' })).getByText('No payments received yet.')).toHaveClass('empty-title')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('complementary', { name: 'Virtual IBAN details' })).not.toBeInTheDocument()
  })

  it('reflects reconciliation done in Transactions', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Transactions' }))
    fireEvent.click(screen.getByRole('button', { name: /Accept match for Bonifico – unclear reference/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Virtual IBANs' }))
    expect(rowOf('Gialli Impianti')).toHaveTextContent('All reconciled')
    expect(screen.getByTestId('vib-rate')).toHaveTextContent('71%')
  })

  it('validates the new virtual IBAN form', () => {
    openVirtualIbans()
    fireEvent.click(screen.getByRole('button', { name: 'Create virtual IBAN' }))
    expect(screen.getByText('Name must be 2 to 40 characters.')).toBeInTheDocument()
    expect(screen.getByText('Customer name is required.')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Purpose'))
    expect(screen.queryByLabelText('Customer name')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'event tickets 2027' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create virtual IBAN' }))
    expect(screen.getByText('A virtual IBAN named "event tickets 2027" already exists.')).toBeInTheDocument()
    expect(bodyRows()).toHaveLength(7)
  })

  it('creates a new virtual IBAN (mock) and keeps it across views', () => {
    openVirtualIbans()
    fireEvent.click(screen.getByLabelText('Purpose'))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Spring promotion' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create virtual IBAN' }))

    expect(screen.getByRole('status')).toHaveTextContent('Virtual IBAN created: IT')
    expect(bodyRows()).toHaveLength(8)
    const row = rowOf('Spring promotion')
    expect(row).toHaveTextContent('Purpose')
    expect(row).toHaveTextContent('No payments yet')
    expect(row).toHaveTextContent('2027-01-04')
    const iban = row.querySelector('.iban-cell')!.textContent!
    expect(ibanError(iban)).toBeNull()
    // the new one is opened in the detail panel
    expect(screen.getByRole('complementary', { name: 'Virtual IBAN details' })).toHaveTextContent('Spring promotion')
    expect(screen.getByLabelText('Name')).toHaveValue('')

    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    fireEvent.click(screen.getByRole('button', { name: 'Virtual IBANs' }))
    expect(bodyRows()).toHaveLength(8)
  })

  it('creates a customer virtual IBAN', () => {
    openVirtualIbans()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Marino' } })
    fireEvent.change(screen.getByLabelText('Customer name'), { target: { value: 'Marino S.p.A.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create virtual IBAN' }))
    expect(rowOf('Marino')).toHaveTextContent('Customer: Marino S.p.A.')
  })
})
