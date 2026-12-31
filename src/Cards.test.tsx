import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function openCards() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Cards' }))
}
const card = (name: RegExp | string) => screen.getByRole('article', { name })

describe('Cards view', () => {
  it('shows totals and one tile per card', () => {
    openCards()
    expect(screen.getByRole('heading', { name: 'Cards' })).toBeInTheDocument()
    expect(screen.getByTestId('cards-active')).toHaveTextContent('4')
    expect(screen.getByTestId('cards-spent')).toHaveTextContent('€ 4.942,90')
    expect(screen.getByTestId('cards-total')).toHaveTextContent('5')
    expect(within(screen.getByRole('region', { name: 'Team cards' })).getAllByRole('article')).toHaveLength(5)
  })

  it('shows holder, masked number, limit, spend and status', () => {
    openCards()
    const c = card('Card: Marco Esempio ending 4821')
    expect(c).toHaveTextContent('Physical')
    expect(c).toHaveTextContent('Active')
    expect(c).toHaveTextContent('•••• •••• •••• 4821')
    expect(c).toHaveTextContent('€ 1.240,50 of € 3.000,00')
    expect(c).toHaveTextContent('41%')
    const bar = within(c).getByRole('progressbar', { name: 'Spend this month for Marco Esempio' })
    expect(bar).toHaveAttribute('aria-valuenow', '41')
    expect(card('Card: Travel and subscriptions ending 1159')).toHaveTextContent('Virtual')
  })

  it('flags cards near or at their limit with text', () => {
    openCards()
    expect(card('Card: Giulia Finto ending 7306')).toHaveTextContent('Near limit')
    expect(card('Card: Online advertising ending 3377')).toHaveTextContent('Limit reached')
  })

  it('freezes and unfreezes a card', () => {
    openCards()
    fireEvent.click(screen.getByRole('button', { name: 'Freeze Marco Esempio' }))
    expect(card('Card: Marco Esempio ending 4821')).toHaveTextContent('Frozen')
    expect(screen.getByTestId('cards-active')).toHaveTextContent('3')
    expect(screen.getByRole('status')).toHaveTextContent('Marco Esempio frozen: payments are blocked (demo).')
    fireEvent.click(screen.getByRole('button', { name: 'Unfreeze Marco Esempio' }))
    expect(card('Card: Marco Esempio ending 4821')).toHaveTextContent('Active')
    expect(screen.getByRole('status')).toHaveTextContent('unfrozen')
  })

  it('edits the limit with validation', () => {
    openCards()
    fireEvent.click(screen.getByRole('button', { name: 'Edit limit for Marco Esempio' }))
    const input = screen.getByLabelText('Monthly limit for Marco Esempio (€)')
    fireEvent.change(input, { target: { value: '1000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save limit' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Limit cannot be lower than what is already spent this month (€ 1.240,50).')
    fireEvent.change(input, { target: { value: '4000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save limit' }))
    const c = card('Card: Marco Esempio ending 4821')
    expect(c).toHaveTextContent('€ 1.240,50 of € 4.000,00')
    expect(c).toHaveTextContent('31%')
    expect(screen.getByRole('status')).toHaveTextContent('Monthly limit for Marco Esempio set to € 4.000,00 (demo).')
  })

  it('validates the new card form', () => {
    openCards()
    fireEvent.click(screen.getByRole('button', { name: 'Request card' }))
    expect(screen.getByText('Choose a card holder.')).toBeInTheDocument()
    expect(screen.getByText('Enter the monthly limit in whole euros, for example 1500.')).toBeInTheDocument()
  })

  it('issues a virtual card at once and requests a physical one', () => {
    openCards()
    fireEvent.change(screen.getByLabelText('Card holder'), { target: { value: 'Marco Esempio' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Virtual' }))
    fireEvent.change(screen.getByLabelText('Card name (optional)'), { target: { value: 'Ads' } })
    fireEvent.change(screen.getByLabelText('Monthly limit (€)'), { target: { value: '800' } })
    fireEvent.click(screen.getByRole('button', { name: 'Request card' }))
    expect(screen.getByRole('status')).toHaveTextContent('Virtual card issued for Marco Esempio: •••• •••• •••• 4666 (demo: not a real card).')
    expect(card('Card: Ads ending 4666')).toHaveTextContent('Active')
    expect(card('Card: Ads ending 4666')).toHaveTextContent('Expires 01/30')
    expect(screen.getByTestId('cards-total')).toHaveTextContent('6')

    fireEvent.change(screen.getByLabelText('Card holder'), { target: { value: 'Paolo Demo' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Physical' }))
    fireEvent.change(screen.getByLabelText('Monthly limit (€)'), { target: { value: '500' } })
    fireEvent.click(screen.getByRole('button', { name: 'Request card' }))
    expect(screen.getByRole('status')).toHaveTextContent('Physical card requested for Paolo Demo (demo: no card will be sent).')
    const req = screen.getByRole('article', { name: 'Card: Paolo Demo' })
    expect(req).toHaveTextContent('Requested')
    expect(req).toHaveTextContent('Number assigned on delivery')
    expect(within(req).getByRole('button', { name: 'Freeze Paolo Demo' })).toBeDisabled()
  })

  it('keeps changes when navigating away and back', () => {
    openCards()
    fireEvent.click(screen.getByRole('button', { name: 'Freeze Marco Esempio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cards' }))
    expect(card('Card: Marco Esempio ending 4821')).toHaveTextContent('Frozen')
  })
})
