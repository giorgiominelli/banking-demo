import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function openTransactions() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Transactions' }))
  return screen.getByRole('table', { name: 'Transactions' })
}
const bodyRows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1)

describe('Transactions view', () => {
  it('shows all movements with reconciliation status and the exceptions panel', () => {
    const table = openTransactions()
    expect(screen.getByRole('heading', { name: 'Transactions' })).toBeInTheDocument()
    expect(bodyRows(table)).toHaveLength(17)
    expect(screen.getByRole('heading', { name: 'Exceptions (3)' })).toBeInTheDocument()
    expect(screen.getAllByText(/SDI invoice/, { selector: '.suggestion' }).length).toBeGreaterThan(0)
    expect(within(table).getAllByText('Reconciled').length).toBeGreaterThan(0)
    expect(within(table).getAllByText('To reconcile').length).toBeGreaterThan(0)
  })

  it('searches by counterparty', () => {
    const table = openTransactions()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'rossi' } })
    expect(bodyRows(table)).toHaveLength(2)
    expect(screen.getByText('Showing 2 of 17 movements')).toBeInTheDocument()
  })

  it('filters by status and category, and clears filters', () => {
    const table = openTransactions()
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'exception' } })
    expect(bodyRows(table)).toHaveLength(3)
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Utilities' } })
    expect(bodyRows(table)).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(bodyRows(screen.getByRole('table', { name: 'Transactions' }))).toHaveLength(17)
  })

  it('shows an empty state when nothing matches', () => {
    openTransactions()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzz-no-match' } })
    expect(screen.getByText('No transactions match the current filters.')).toHaveClass('empty-title')
    expect(screen.getByText('Try a different search, or clear the filters.')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Transactions' })).not.toBeInTheDocument()
  })

  it('accepting a suggested match reconciles the movement', () => {
    const table = openTransactions()
    fireEvent.click(screen.getByRole('button', { name: /Accept match for Bonifico – unclear reference/ }))
    expect(screen.getByRole('heading', { name: 'Exceptions (2)' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Match accepted')
    const row = within(table).getByRole('row', { name: /unclear reference/ })
    expect(within(row).getByText('Reconciled')).toBeInTheDocument()
    expect(within(row).getByText('SDI 2026/116')).toBeInTheDocument()
  })

  it('rejecting a suggested match moves the movement to "to reconcile"', () => {
    const table = openTransactions()
    fireEvent.click(screen.getByRole('button', { name: /Reject match for SDD debit – energy/ }))
    expect(screen.getByRole('heading', { name: 'Exceptions (2)' })).toBeInTheDocument()
    const row = within(table).getByRole('row', { name: /SDD debit/ })
    expect(within(row).getByText('To reconcile')).toBeInTheDocument()
  })

  it('keeps the status changes when going back to Home', () => {
    openTransactions()
    fireEvent.click(screen.getByRole('button', { name: /Accept match for Bonifico – unclear reference/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Transactions' }))
    expect(screen.getByRole('heading', { name: 'Exceptions (2)' })).toBeInTheDocument()
  })
})
