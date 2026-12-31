import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function openCashflow() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Cash flow' }))
}
const bodyRows = () => within(screen.getByRole('table', { name: 'Weekly cash flow' })).getAllByRole('row')

describe('Cash flow view', () => {
  it('summarises the expected scenario by default', () => {
    openCashflow()
    expect(screen.getByRole('heading', { name: 'Cash flow' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Expected' })).toBeChecked()
    expect(screen.getByTestId('cf-balance')).toHaveTextContent('€ 43.437,95')
    expect(screen.getByTestId('cf-low')).toHaveTextContent('€ 43.059,78')
    expect(screen.getByTestId('cf-closing')).toHaveTextContent('€ 43.059,78')
    expect(screen.getByRole('heading', { name: /13-week liquidity forecast – expected scenario/ })).toBeInTheDocument()
  })

  it('lists weekly in / out / net with a total row', () => {
    openCashflow()
    const rows = bodyRows() // header + 13 weeks + total
    expect(rows).toHaveLength(15)
    expect(rows[2]).toHaveTextContent('Week 2')
    expect(rows[2]).toHaveTextContent('€ 9.450,00')
    expect(rows[2]).toHaveTextContent('€ 6.549,60')
    expect(rows[2]).toHaveTextContent('+€ 2.900,40')
    expect(rows[2]).toHaveTextContent('€ 47.163,38')
    expect(rows[14]).toHaveTextContent('Total')
    expect(rows[14]).toHaveTextContent('€ 38.160,00')
    expect(rows[14]).toHaveTextContent('€ 38.538,17')
  })

  it('charts the projected balance with a table view', () => {
    openCashflow()
    const chart = screen.getByRole('img', { name: /Projected balance, expected scenario, next 13 weeks, from € 43.437,95 to € 43.059,78/ }).closest('.chart') as HTMLElement
    const rows = within(within(chart).getByRole('table', { hidden: true })).getAllByRole('row', { hidden: true }).slice(1)
    expect(rows).toHaveLength(14) // today + 13 weeks
    expect(rows[0]).toHaveTextContent('Today')
    expect(rows[1]).toHaveTextContent('€ 44.262,98')
  })

  it('labels the chart axes in Italian euros and keeps the low label inside the plot', () => {
    openCashflow()
    const svg = screen.getByRole('img', { name: /Projected balance, expected scenario/ })
    const labels = Array.from(svg.querySelectorAll('text')).map((t) => t.textContent)
    expect(labels).toEqual(expect.arrayContaining(['€ 40.000', '€ 45.000', '€ 50.000', '€ 55.000']))
    expect(labels.some((l) => /\dk$/.test(l ?? ''))).toBe(false)
    // the lowest point is the last week: the label is right-aligned so it is not cut off
    const low = Array.from(svg.querySelectorAll('text')).find((t) => t.textContent === 'Low € 43.059,78')!
    expect(low).toHaveClass('bar-label', 'end')
  })

  it('switches to the prudent scenario', () => {
    openCashflow()
    fireEvent.click(screen.getByRole('radio', { name: 'Prudent' }))
    expect(screen.getByRole('radio', { name: 'Prudent' })).toBeChecked()
    expect(screen.getByTestId('cf-low')).toHaveTextContent('€ 29.324,28')
    expect(screen.getByTestId('cf-low').parentElement).toHaveTextContent('end of week 11')
    expect(screen.getByTestId('cf-closing')).toHaveTextContent('€ 39.009,78')
    expect(screen.getByTestId('cf-assumptions')).toHaveTextContent('Not counted: 2 overdue receivables (€ 4.050,00)')
    expect(bodyRows()[14]).toHaveTextContent('€ 34.110,00')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
