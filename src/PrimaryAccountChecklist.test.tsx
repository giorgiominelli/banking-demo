import { act, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { PA_ACTIONABLE, PA_DONE_MESSAGE, PA_GROUPS, PA_SCAN_MS, paScore } from './components/PrimaryAccountChecklist'

describe('primary-account switch preview (mock AIS, scan, checklist)', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  const start = () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Start account switch' }))
  }
  const connect = () => {
    fireEvent.click(screen.getByRole('checkbox', { name: 'I consent to a read-only mock AIS connection for this demo.' }))
    fireEvent.click(screen.getByRole('button', { name: 'Connect with AIS (mock)' }))
  }
  const toChecklist = () => {
    start(); connect()
    act(() => { vi.advanceTimersByTime(PA_SCAN_MS + 100) })
  }

  it('shows the new entry card below the suggestions without touching the assistant', () => {
    render(<App />)
    expect(screen.getByText('Primary account')).toBeInTheDocument()
    expect(screen.getByText('Make this your primary account')).toBeInTheDocument()
    expect(screen.getByText('Connect your old account and see what still ties payroll, taxes, collections and direct debits to the old bank.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'View switching checklist' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'Suggestions' })).getAllByRole('button')).toHaveLength(3)
    expect(screen.getByLabelText('Message to the assistant')).toBeInTheDocument()
  })

  it('Start account switch opens step 1 (connect), not the checklist, and the account card is untouched', () => {
    start()
    expect(screen.getByRole('heading', { name: 'Connect your old account' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent).filter((t) => /^\d /.test(t ?? ''))).toEqual(['1 Connect', '2 Scan', '3 Checklist'])
    expect(screen.getByText('1 Connect')).toHaveAttribute('aria-current', 'step')
    expect(screen.queryByRole('heading', { name: 'Switching checklist' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Message to the assistant')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Balance' })).toBeInTheDocument()
    expect(screen.getByText(/AIS gives read-only access to balances and movements/)).toBeInTheDocument()
    expect(screen.getByText('Banca Fittizia S.p.A. — business account')).toBeInTheDocument()
    expect(screen.getByText(/IT00 Y000 \*{4}/)).toBeInTheDocument()
    expect(screen.queryByLabelText(/password|credential|pin/i)).not.toBeInTheDocument()
  })

  it('keeps the AIS button disabled until consent is ticked', () => {
    start()
    const consent = screen.getByRole('checkbox', { name: 'I consent to a read-only mock AIS connection for this demo.' })
    expect(consent).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Connect with AIS (mock)' })).toBeDisabled()
    fireEvent.click(consent)
    expect(screen.getByRole('button', { name: 'Connect with AIS (mock)' })).toBeEnabled()
  })

  it('connecting runs the scan step, then the checklist with 37 dependencies at 46%', () => {
    start(); connect()
    expect(screen.getByRole('heading', { name: 'Scanning the old account' })).toBeInTheDocument()
    expect(screen.getByText('2 Scan')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Reading 12 months of movements')).toBeInTheDocument()
    expect(screen.getByText('Detecting recurring customers, POS settlements and direct debits')).toBeInTheDocument()
    expect(screen.getByText('Checking SDI invoices, future F24 and accountant dependencies')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(PA_SCAN_MS + 100) })
    expect(screen.getByRole('heading', { name: 'Switching checklist' })).toBeInTheDocument()
    expect(screen.getByText('3 Checklist')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('37 dependencies found')).toBeInTheDocument()
    expect(screen.getByTestId('pa-score')).toHaveTextContent('46%')
  })

  it('the upload alternative leads to the same scan step without consent', () => {
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Upload statement or CBI file instead (mock)' }))
    expect(screen.getByRole('heading', { name: 'Scanning the old account' })).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(PA_SCAN_MS + 100) })
    expect(screen.getByText('37 dependencies found')).toBeInTheDocument()
  })

  it('leaving during the scan cancels the timer', () => {
    start(); connect()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    act(() => { vi.advanceTimersByTime(PA_SCAN_MS + 100) })
    expect(screen.getByLabelText('Message to the assistant')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Switching checklist' })).not.toBeInTheDocument()
  })

  it('keeps the checklist unchanged: groups, checkable items only for actions, score capped at 82%', () => {
    toChecklist()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Ready to move', 'Needs counterparty confirmation', 'Keep the old account for now', 'Blocked for now',
    ])
    expect(screen.getAllByRole('checkbox')).toHaveLength(PA_ACTIONABLE)
    for (const g of PA_GROUPS) for (const it of g.items) expect(screen.getByText(it.text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Update the IBAN on new SDI invoices' }))
    expect(screen.getByText('✓ Done (mock)')).toBeInTheDocument()
    expect(screen.getByTestId('pa-score')).toHaveTextContent(`${paScore(1)}%`)
    screen.getAllByRole('checkbox').forEach((c) => { if (!(c as HTMLInputElement).checked) fireEvent.click(c) })
    expect(screen.getByTestId('pa-score')).toHaveTextContent('82%')
    expect(screen.getByText(PA_DONE_MESSAGE)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: /Safe-to-close score/ })).toHaveAttribute('aria-valuenow', '82')
  })

  it('Reset returns to step 1 and clears consent and checklist state', () => {
    toChecklist()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Move POS settlements' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByRole('heading', { name: 'Connect your old account' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /I consent/ })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Connect with AIS (mock)' })).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox', { name: /I consent/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Connect with AIS (mock)' }))
    act(() => { vi.advanceTimersByTime(PA_SCAN_MS + 100) })
    expect(screen.getByTestId('pa-score')).toHaveTextContent('46%')
    expect(screen.queryByText('✓ Done (mock)')).not.toBeInTheDocument()
  })

  it('Back returns to the normal assistant, whose suggestions still work', () => {
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByLabelText('Message to the assistant')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start account switch' })).toHaveFocus()
    fireEvent.click(within(screen.getByRole('group', { name: 'Suggestions' })).getAllByRole('button')[0])
    expect(document.querySelector('.assistant-note')).not.toBeNull()
  })

  it('caps the score below 100% while blockers remain', () => {
    expect(paScore(0)).toBe(46)
    expect(paScore(PA_ACTIONABLE)).toBe(82)
    expect(paScore(99)).toBe(82)
  })
})
