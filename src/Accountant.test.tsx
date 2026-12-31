import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function openAccountant() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Accountant' }))
}

describe('Accountant view', () => {
  it('shows the read-only shared view', () => {
    openAccountant()
    expect(screen.getByRole('heading', { name: 'Accountant' })).toBeInTheDocument()
    const shared = screen.getByRole('region', { name: /Shared view for the commercialista/ })
    expect(shared).toHaveTextContent('Studio Fittizio Associati')
    expect(shared).toHaveTextContent('Read-only')
    expect(shared).toHaveTextContent('Last viewed2026-12-28')
    expect(screen.getByTestId('acc-movements')).toHaveTextContent('17')
    expect(screen.getByTestId('acc-invoices')).toHaveTextContent('25')
    expect(screen.getByTestId('acc-f24')).toHaveTextContent('1')
  })

  it('tells what is not ready yet', () => {
    openAccountant()
    const list = screen.getByRole('region', { name: 'Ready for the accountant?' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(list).toHaveTextContent('7 movements still open (3 exceptions)')
    expect(list).toHaveTextContent('2026/117')
  })

  it('follows reconciliation done in Transactions', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Transactions' }))
    fireEvent.click(screen.getAllByRole('button', { name: /^Accept match for/ })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Accountant' }))
    expect(screen.getByRole('region', { name: 'Ready for the accountant?' })).toHaveTextContent('6 movements still open')
  })

  describe('export package', () => {
    const downloads: string[] = []
    beforeEach(() => {
      downloads.length = 0
      URL.createObjectURL = vi.fn(() => 'blob:demo')
      URL.revokeObjectURL = vi.fn()
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { downloads.push(this.download) })
    })
    afterEach(() => vi.restoreAllMocks())

    it('downloads movements, invoices and F24 receipts as CSV', () => {
      openAccountant()
      fireEvent.click(screen.getByRole('button', { name: 'Download movements CSV' }))
      expect(screen.getByRole('status')).toHaveTextContent('Downloaded movements-2027-01-04.csv (17 rows, synthetic demo data).')
      fireEvent.click(screen.getByRole('button', { name: 'Download invoices CSV' }))
      fireEvent.click(screen.getByRole('button', { name: 'Download f24 receipts CSV' }))
      expect(downloads).toEqual(['movements-2027-01-04.csv', 'invoices-2027-01-04.csv', 'f24-receipts-2027-01-04.csv'])
      expect(screen.getByRole('status')).toHaveTextContent('f24-receipts-2027-01-04.csv (1 row,')
    })
  })

  it('shows accounting platforms as concept placeholders', () => {
    openAccountant()
    for (const name of ['TeamSystem', 'Zucchetti', 'Sistemi']) {
      const card = screen.getByRole('article', { name: `${name} integration` })
      expect(card).toHaveTextContent('Concept')
      expect(card).toHaveTextContent('Not connected')
      expect(within(card).getByRole('button', { name: `Connect ${name} (not available)` })).toBeDisabled()
    }
  })
})
