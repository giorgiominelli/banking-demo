import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function openInvoices() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Invoices' }))
  return screen.getByRole('table', { name: 'Invoices' })
}
const bodyRows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1)

describe('Invoices view', () => {
  it('lists issued and received invoices with SDI and payment status', () => {
    const table = openInvoices()
    expect(screen.getByRole('heading', { name: 'Invoices' })).toBeInTheDocument()
    expect(bodyRows(table)).toHaveLength(25)
    expect(within(table).getAllByText('Delivered').length).toBeGreaterThan(0)
    expect(within(table).getAllByText('Sent')).toHaveLength(1)
    expect(within(table).getByText('Rejected')).toBeInTheDocument()
    expect(within(table).getAllByText('Paid')).toHaveLength(6)
    expect(screen.getByTestId('overdue-count')).toHaveTextContent('5')
  })

  it('highlights overdue invoices', () => {
    const table = openInvoices()
    const row = within(table).getByRole('row', { name: /2026\/107/ })
    expect(row).toHaveClass('overdue')
    expect(within(row).getByText('Overdue · 20 days')).toBeInTheDocument()
    expect(within(table).getByRole('row', { name: /2026\/114/ })).not.toHaveClass('overdue')
    expect(within(table).getByRole('row', { name: /2026\/117/ })).not.toHaveClass('overdue')
  })

  it('filters by direction, SDI status, payment and search', () => {
    const table = openInvoices()
    fireEvent.change(screen.getByLabelText('Direction'), { target: { value: 'received' } })
    expect(bodyRows(table)).toHaveLength(9)
    fireEvent.change(screen.getByLabelText('Direction'), { target: { value: 'all' } })
    fireEvent.change(screen.getByLabelText('SDI status'), { target: { value: 'rejected' } })
    expect(bodyRows(table)).toHaveLength(1)
    fireEvent.change(screen.getByLabelText('SDI status'), { target: { value: 'all' } })
    fireEvent.change(screen.getByLabelText('Payment'), { target: { value: 'overdue' } })
    expect(bodyRows(table)).toHaveLength(5)
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'verdi' } })
    expect(bodyRows(screen.getByRole('table', { name: 'Invoices' }))).toHaveLength(2)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzz' } })
    expect(screen.getByText('No invoices match the current filters.')).toHaveClass('empty-title')
    expect(screen.getByText('Try a different search, or clear the filters.')).toBeInTheDocument()
  })

  it('opens a detail panel with VAT split, SDI data and the linked bank movement', () => {
    openInvoices()
    fireEvent.click(screen.getByRole('button', { name: '2026/114' }))
    const panel = screen.getByRole('complementary', { name: 'Invoice details' })
    expect(within(panel).getByRole('heading', { name: 'Invoice 2026/114' })).toBeInTheDocument()
    expect(within(panel).getByText('9100000114')).toBeInTheDocument()
    expect(within(panel).getByText('€ 3.442,62')).toBeInTheDocument() // net
    expect(within(panel).getByText('€ 757,38')).toBeInTheDocument() // VAT 22%
    expect(within(panel).getByText('Invoice 2026/114', { selector: 'strong' })).toBeInTheDocument() // linked movement (the heading is an h2)
    fireEvent.click(within(panel).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('complementary', { name: 'Invoice details' })).not.toBeInTheDocument()
  })

  it('"Show in Transactions" jumps to the matching movement', () => {
    openInvoices()
    fireEvent.click(screen.getByRole('button', { name: '2026/114' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show in Transactions' }))
    expect(screen.getByRole('heading', { name: 'Transactions' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('Invoice 2026/114')
    const table = screen.getByRole('table', { name: 'Transactions' })
    expect(bodyRows(table)).toHaveLength(1)
    expect(within(table).getByText('SDI 2026/114')).toBeInTheDocument()
  })

  it('explains rejected invoices', () => {
    openInvoices()
    fireEvent.click(screen.getByRole('button', { name: '2026/117' }))
    const panel = screen.getByRole('complementary', { name: 'Invoice details' })
    expect(within(panel).getByRole('note')).toHaveTextContent('Rejected by SDI')
    expect(within(panel).getByText(/not payable until corrected/)).toBeInTheDocument()
  })

  it('reflects reconciliation done in Transactions', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Transactions' }))
    fireEvent.click(screen.getByRole('button', { name: /Accept match for Bonifico – unclear reference/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Invoices' }))
    const row = within(screen.getByRole('table', { name: 'Invoices' })).getByRole('row', { name: /2026\/116/ })
    expect(within(row).getByText('Paid')).toBeInTheDocument()
    expect(screen.getByTestId('overdue-count')).toHaveTextContent('5')
  })
})
