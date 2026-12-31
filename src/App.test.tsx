import { render, screen } from '@testing-library/react'
import App from './App'

describe('App smoke test', () => {
  it('renders the brand, sidebar and Home screen', () => {
    render(<App />)
    expect(document.querySelector('.sidebar .brand')).toHaveTextContent('Banking Demo')
    expect(screen.queryByText(/ContoChiaro/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Invoices (SDI)' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument()
    expect(screen.getByText('Recent transactions')).toBeInTheDocument()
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
