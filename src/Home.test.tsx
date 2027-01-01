import { act, fireEvent, render, screen } from '@testing-library/react'
import App from './App'

const note = () => document.querySelector('.assistant-note')

describe('Home top area', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the account card with balance, change and IBAN', () => {
    render(<App />)
    const card = screen.getByRole('region', { name: 'Balance' })
    expect(card).toHaveTextContent('Officina Verde S.r.l.')
    expect(card).not.toHaveTextContent('Banking Demo')
    expect(card).not.toHaveTextContent('Main account')
    expect(card).toHaveTextContent('Available balance')
    expect(screen.getByTestId('balance')).toHaveTextContent('€ 43.437,95')
    expect(screen.getByTestId('balance-change')).toHaveTextContent('▲ € 12.187,95 (39,0%) in December')
    expect(card).toHaveTextContent('IT00 X000 0000 0000 0000 0000 000')
  })

  it('shows the balance chart with Italian axis labels, 1 Dec to 4 Jan', () => {
    render(<App />)
    const chart = screen.getByRole('img', { name: 'Daily balance, 1 Dec to 4 Jan, from € 31.235,50 to € 43.437,95' })
    const labels = Array.from(chart.querySelectorAll('text')).map((t) => t.textContent)
    expect(labels).toEqual(expect.arrayContaining(['€ 30.000', '€ 35.000', '€ 40.000', '€ 45.000', '1 Dec', '4 Jan']))
    expect(labels.some((l) => /\dk$/.test(l ?? ''))).toBe(false)
  })

  it('summarises December, the month the account card refers to', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'December summary' })).toBeInTheDocument()
    expect(screen.getByText('€ 23.580,00')).toBeInTheDocument()
    expect(screen.getByText('€ 11.392,05')).toBeInTheDocument()
    expect(screen.getByText('€ 12.187,95')).toBeInTheDocument()
  })

  it('hides and shows the balance', () => {
    render(<App />)
    const toggle = screen.getByRole('button', { name: 'Hide balance' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(toggle)
    expect(screen.getByTestId('balance')).toHaveTextContent('€ ••••••')
    expect(screen.getByTestId('balance')).not.toHaveTextContent('43.437')
    expect(screen.getByTestId('balance-change')).not.toHaveTextContent('12.187')
    fireEvent.click(screen.getByRole('button', { name: 'Show balance' }))
    expect(screen.getByTestId('balance')).toHaveTextContent('€ 43.437,95')
  })

  it('shows a discreet copy icon next to the IBAN, not a text button', () => {
    render(<App />)
    const btn = screen.getByRole('button', { name: 'Copy IBAN' })
    expect(btn).toHaveClass('copy-btn')
    expect(btn).toHaveAttribute('title', 'Copy IBAN')
    expect(btn).toHaveTextContent('')
    expect(btn.querySelectorAll('svg path')).toHaveLength(2) // two overlapping sheets
    expect(btn.closest('.iban-row')).toHaveTextContent('IT00 X000 0000 0000 0000 0000 000')
  })

  it('copies the IBAN to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<App />)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy IBAN' })) })
    expect(writeText).toHaveBeenCalledWith('IT00 X000 0000 0000 0000 0000 000')
    expect(screen.getByText('IBAN copied to the clipboard.')).toBeInTheDocument()
    const copyBtn = screen.getByRole('button', { name: 'Copy IBAN' })
    expect(copyBtn).toHaveClass('copied')
    expect(copyBtn).toHaveAttribute('title', 'Copied')
    expect(copyBtn.querySelector('polyline')).not.toBeNull() // the icon is a check for a moment
  })

  it('says so when the IBAN cannot be copied', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    render(<App />)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy IBAN' })) })
    expect(screen.getByText(/Could not copy/)).toBeInTheDocument()
  })

  it('shows the assistant panel with the three suggestions', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /What do you want to do today\?/ })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Write or dictate something')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
    const chips = screen.getByRole('group', { name: 'Suggestions' })
    expect(Array.from(chips.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Make a transfer', 'Fill an F24', 'Pay a PagoPA notice'])
  })

  it('a suggestion shows a reply and opens the matching section', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Fill an F24' }))
    expect(screen.getByRole('heading', { name: 'Payments' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'F24' })).toHaveAttribute('aria-selected', 'true')
    expect(note()).toHaveTextContent('Let’s fill your F24.')
  })

  it('opens the right tab for transfer and PagoPA; a typed request for a new card opens Cards', () => {
    const { unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Pay a PagoPA notice' }))
    expect(screen.getByRole('tab', { name: 'PagoPA' })).toHaveAttribute('aria-selected', 'true')
    unmount()
    const second = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Make a transfer' }))
    expect(screen.getByRole('tab', { name: 'Bank transfer' })).toHaveAttribute('aria-selected', 'true')
    second.unmount()
    render(<App />)
    expect(screen.queryByRole('button', { name: 'Request a new card' })).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Message to the assistant'), { target: { value: 'I need a new card' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getByRole('heading', { name: 'Cards' })).toBeInTheDocument()
  })

  it('sending a message works like a suggestion and clears the input', () => {
    render(<App />)
    const input = screen.getByLabelText('Message to the assistant')
    fireEvent.change(input, { target: { value: 'please show my invoices' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getByRole('heading', { name: 'Invoices' })).toBeInTheDocument()
    expect(note()).toHaveTextContent('I opened Invoices')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss assistant message' }))
    expect(note()).toBeNull()
  })

  it('stays on Home when the message is not understood', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Message to the assistant'), { target: { value: 'what is the weather' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument()
    expect(note()).toHaveTextContent('didn’t understand')
    expect(screen.getByLabelText('Message to the assistant')).toHaveValue('')
  })
})
