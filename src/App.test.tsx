import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

describe('App smoke test', () => {
  it('renders the brand, sidebar and Home screen', () => {
    render(<App />)
    expect(document.querySelector('.sidebar .brand')).toHaveTextContent('Banking Demo')
    expect(screen.queryByText(/ContoChiaro/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Invoices' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument()
    expect(screen.getByText('Recent transactions')).toBeInTheDocument()
  })

  describe('sidebar navigation', () => {
    it('lists every section in the grouped order, with Settings in a secondary area at the bottom', () => {
      render(<App />)
      const nav = screen.getByRole('navigation', { name: 'Main' })
      expect(within(nav).getAllByRole('button').map((b) => b.textContent)).toEqual([
        'Home', 'Transactions', 'Payments', 'Cards', 'Virtual IBANs', 'Invoices', 'Income', 'Expenses', 'Cash flow', 'Accountant', 'Settings',
      ])
      const banking = within(nav).getByRole('list', { name: 'Banking' })
      expect(within(banking).getAllByRole('button').map((b) => b.textContent)).toEqual(['Transactions', 'Payments', 'Cards', 'Virtual IBANs'])
      const business = within(nav).getByRole('list', { name: 'Business' })
      expect(within(business).getAllByRole('button').map((b) => b.textContent)).toEqual(['Invoices', 'Income', 'Expenses'])
      const secondary = nav.querySelector('.nav-secondary') as HTMLElement
      expect(within(secondary).getAllByRole('button').map((b) => b.textContent)).toEqual(['Settings'])
    })

    it('uses group headings as plain labels, not as controls, so every item is one click away', () => {
      render(<App />)
      expect(screen.queryByRole('button', { name: /^(Banking|Business)$/ })).not.toBeInTheDocument()
      expect(document.querySelectorAll('.nav-heading')).toHaveLength(2)
      fireEvent.click(screen.getByRole('button', { name: 'Expenses' }))
      expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Expenses' })).toHaveAttribute('aria-current', 'page')
      expect(screen.getByRole('button', { name: 'Home' })).not.toHaveAttribute('aria-current')
      fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
      expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
    })
  })

  it('has no duplicated quick actions: the assistant suggestions cover them', () => {
    render(<App />)
    expect(screen.queryByRole('button', { name: 'Fill F24' })).not.toBeInTheDocument()
    expect(document.querySelector('.actions')).toBeNull()
    expect(screen.getByRole('button', { name: 'Fill an F24' })).toBeInTheDocument()
  })

  it('says discreetly that this is a concept demo with synthetic data', () => {
    render(<App />)
    expect(screen.getByText('Concept demo. All data is synthetic: no real accounts, payments or customers.')).toBeInTheDocument()
  })

  it('offers a skip link to the main content', () => {
    render(<App />)
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveAttribute('href', '#main')
    const main = document.getElementById('main')!
    expect(main.tagName).toBe('MAIN')
    expect(main).toHaveAttribute('tabindex', '-1')
  })
})
