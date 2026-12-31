import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function openExpenses() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Expenses' }))
}
const bodyRows = (name: string) => within(screen.getByRole('table', { name })).getAllByRole('row').slice(1)
const chart = () => screen.getByRole('img', { name: 'Upcoming outflows by week, next 8 weeks' }).closest('.chart') as HTMLElement

describe('Expenses view', () => {
  it('shows payable totals', () => {
    openExpenses()
    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument()
    expect(screen.getByTestId('overdue-amount')).toHaveTextContent('€ 3.150,47')
    expect(screen.getByTestId('next-weeks')).toHaveTextContent('€ 16.614,00')
    expect(screen.getByTestId('tax-amount')).toHaveTextContent('€ 1.920,00')
  })

  it('groups supplier invoices, recurring costs and F24 deadlines by status', () => {
    openExpenses()
    expect(screen.getByRole('heading', { name: /^Overdue \(3\)/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Due soon \(6\)/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Scheduled \(7\)/ })).toBeInTheDocument()
    expect(bodyRows('Overdue payables')).toHaveLength(3)
    expect(bodyRows('Due soon payables')).toHaveLength(6)
    expect(bodyRows('Scheduled payables')).toHaveLength(7)
    const late = within(screen.getByRole('table', { name: 'Overdue payables' })).getByRole('row', { name: /FP-2026\/1187/ })
    expect(late).toHaveTextContent('Overdue · 5 days')
    expect(late).toHaveTextContent('Supplier invoice')
    const payroll = within(screen.getByRole('table', { name: 'Due soon payables' })).getByRole('row', { name: /Payroll/ })
    expect(payroll).toHaveTextContent('Recurring cost')
    const f24 = within(screen.getByRole('table', { name: 'Due soon payables' })).getByRole('row', { name: /F24 – withholdings, December/ })
    expect(f24).toHaveTextContent('F24 tax')
    expect(f24).toHaveTextContent('Codici tributo 1001, 1040')
  })

  it('charts upcoming outflows for 8 weeks, including F24 deadlines', () => {
    openExpenses()
    const rows = within(within(chart()).getByRole('table', { hidden: true })).getAllByRole('row', { hidden: true }).slice(1)
    expect(rows).toHaveLength(8)
    expect(rows[0]).toHaveTextContent('€ 2.234,50')
    expect(rows[1]).toHaveTextContent('€ 6.549,60')
    expect(rows[6]).toHaveTextContent('€ 4.560,00')
    expect(rows[7]).toHaveTextContent('€ 0,00')
    fireEvent.mouseEnter(screen.getByRole('img', { name: 'Upcoming outflows by week, next 8 weeks' }).querySelectorAll('rect')[1])
    const tip = chart().querySelector('.tooltip')!
    expect(tip).toHaveTextContent('€ 6.549,60')
    expect(tip).toHaveTextContent('F24 – withholdings, December: € 960,00')
    expect(screen.getByText(/2 items \(€ 2.990,40\) fall due after this window/)).toBeInTheDocument()
  })

  it('breaks expenses down by category', () => {
    openExpenses()
    const items = within(screen.getByRole('list', { name: 'Expenses by category' })).getAllByRole('listitem')
    expect(items).toHaveLength(11)
    expect(items[0]).toHaveTextContent('Payroll')
    expect(items[0]).toHaveTextContent('€ 5.400,00 · 27%')
    expect(items[4]).toHaveTextContent('Taxes')
    expect(items[10]).toHaveTextContent('Bank fees')
    expect(items[10]).toHaveTextContent('<1%')
  })

  it('schedules a payment: an overdue item moves to Scheduled for tomorrow', () => {
    openExpenses()
    fireEvent.click(screen.getByRole('button', { name: 'Schedule payment for Nuvola Demo Ltd – NV-2026/553' }))
    expect(screen.getByRole('status')).toHaveTextContent('Payment to Nuvola Demo Ltd – NV-2026/553 scheduled for 2027-01-05 (demo: no payment is made).')
    expect(screen.getByRole('heading', { name: /^Overdue \(2\)/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Scheduled \(8\)/ })).toBeInTheDocument()
    expect(screen.getByTestId('overdue-amount')).toHaveTextContent('€ 2.900,57')
    const row = within(screen.getByRole('table', { name: 'Scheduled payables' })).getByRole('row', { name: /NV-2026\/553/ })
    expect(row).toHaveTextContent('Scheduled for 2027-01-05')
    expect(within(chart()).getAllByRole('row', { hidden: true })[1]).toHaveTextContent('€ 2.484,40') // week 1 now includes it
  })

  it('schedules a due-soon item on its due date and remembers it across views', () => {
    openExpenses()
    fireEvent.click(screen.getByRole('button', { name: 'Schedule payment for Payroll' }))
    expect(screen.getByRole('heading', { name: /^Due soon \(5\)/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    fireEvent.click(screen.getByRole('button', { name: 'Expenses' }))
    const row = within(screen.getByRole('table', { name: 'Scheduled payables' })).getByRole('row', { name: /Payroll/ })
    expect(row).toHaveTextContent('Scheduled for 2027-01-12')
    expect(screen.queryByRole('button', { name: 'Schedule payment for Payroll' })).not.toBeInTheDocument()
  })

  it('reflects reconciliation done in Transactions', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Transactions' }))
    fireEvent.click(screen.getByRole('button', { name: /Accept match for SDD debit – energy/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Expenses' }))
    expect(screen.getByRole('heading', { name: /^Overdue \(2\)/ })).toBeInTheDocument()
    expect(screen.getByTestId('overdue-amount')).toHaveTextContent('€ 2.729,90')
  })
})
