import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function openIncome() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Income' }))
}
const bodyRows = (name: string) => within(screen.getByRole('table', { name })).getAllByRole('row').slice(1)

describe('Income view', () => {
  it('shows receivable totals', () => {
    openIncome()
    expect(screen.getByRole('heading', { name: 'Income' })).toBeInTheDocument()
    expect(screen.getByTestId('to-collect')).toHaveTextContent('€ 38.160,00')
    expect(screen.getByTestId('overdue-amount')).toHaveTextContent('€ 4.050,00')
    expect(screen.getByTestId('next-weeks')).toHaveTextContent('€ 24.510,00')
  })

  it('groups invoices by overdue, due soon and scheduled', () => {
    openIncome()
    expect(screen.getByRole('heading', { name: /^Overdue \(2\)/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Due soon \(4\)/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Scheduled \(5\)/ })).toBeInTheDocument()
    expect(bodyRows('Overdue receivables')).toHaveLength(2)
    expect(bodyRows('Due soon receivables')).toHaveLength(4)
    expect(bodyRows('Scheduled receivables')).toHaveLength(5)
    const row = within(screen.getByRole('table', { name: 'Overdue receivables' })).getByRole('row', { name: /2026\/107/ })
    expect(row).toHaveTextContent('Overdue · 20 days')
    expect(screen.queryByText('2026/117')).not.toBeInTheDocument() // rejected by SDI: not receivable
  })

  it('charts the expected inflow for the next 8 weeks', () => {
    openIncome()
    const svg = screen.getByRole('img', { name: 'Expected inflow by week, next 8 weeks' })
    const table = within(svg.closest('.chart') as HTMLElement).getByRole('table', { hidden: true })
    const rows = within(table).getAllByRole('row', { hidden: true }).slice(1)
    expect(rows).toHaveLength(8)
    expect(rows[0]).toHaveTextContent('€ 6.210,00')
    expect(rows[1]).toHaveTextContent('€ 5.400,00')
    expect(rows[5]).toHaveTextContent('€ 0,00')
    expect(rows[6]).toHaveTextContent('€ 0,00')
    fireEvent.mouseEnter(svg.querySelectorAll('rect')[1])
    const tip = (svg.closest('.chart') as HTMLElement).querySelector('.tooltip')!
    expect(tip).toHaveTextContent('€ 5.400,00')
    expect(tip).toHaveTextContent('Bianchi Servizi S.p.A. (2026/115): € 5.400,00')
    expect(screen.getByText(/1 invoice \(€ 9.600,00\) falls due after this window/)).toBeInTheDocument()
  })

  it('totals by customer', () => {
    openIncome()
    const rows = bodyRows('Customer totals')
    expect(rows[0]).toHaveTextContent('Bianchi Servizi S.p.A.')
    expect(rows[0]).toHaveTextContent('€ 15.000,00')
    const rossi = rows.find((r) => /Rossi Forniture/.test(r.textContent ?? ''))!
    expect(rossi).toHaveTextContent('€ 3.680,00')
    expect(rossi).toHaveTextContent('€ 2.400,00')
  })

  it('sends a mock reminder and remembers it', () => {
    openIncome()
    fireEvent.click(screen.getByRole('button', { name: 'Send reminder for 2026/107' }))
    expect(screen.getByRole('status')).toHaveTextContent('Reminder sent to Rossi Forniture S.n.c. for invoice 2026/107')
    expect(screen.queryByRole('button', { name: 'Send reminder for 2026/107' })).not.toBeInTheDocument()
    const row = within(screen.getByRole('table', { name: 'Overdue receivables' })).getByRole('row', { name: /2026\/107/ })
    expect(row).toHaveTextContent('Reminder sent 2027-01-04')
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    fireEvent.click(screen.getByRole('button', { name: 'Income' }))
    expect(screen.getByText('Reminder sent 2027-01-04')).toBeInTheDocument()
    // scheduled invoices are not due yet: no reminder action
    expect(within(screen.getByRole('table', { name: 'Scheduled receivables' })).queryAllByRole('button')).toHaveLength(0)
  })

  it('reflects reconciliation done in Transactions', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Transactions' }))
    fireEvent.click(screen.getByRole('button', { name: /Accept match for Bonifico – unclear reference/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Income' }))
    expect(screen.getByTestId('to-collect')).toHaveTextContent('€ 36.330,00')
    expect(screen.getByRole('heading', { name: /^Due soon \(3\)/ })).toBeInTheDocument()
  })
})
