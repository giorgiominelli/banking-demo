import { act, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { PA_ACTIONABLE, PA_DONE_MESSAGE, PA_GROUPS, paScore } from './components/PrimaryAccountChecklist'

describe('primary-account checklist preview (mock)', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  const openPreview = () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'View switching checklist' }))
  }
  const runScan = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Run mock scan' }))
    act(() => { vi.advanceTimersByTime(1000) })
  }

  it('shows the entry point below the suggestions without touching the assistant', () => {
    render(<App />)
    expect(screen.getByText('Primary account')).toBeInTheDocument()
    expect(screen.getByText('Make this your primary account')).toBeInTheDocument()
    expect(screen.getByText('See what still ties payroll, taxes, collections and direct debits to the old bank.')).toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'Suggestions' })).getAllByRole('button')).toHaveLength(3)
    expect(screen.getByLabelText('Message to the assistant')).toBeInTheDocument()
  })

  it('opens the preview in the assistant panel only, runs the mock scan and shows 37 dependencies at 46%', () => {
    openPreview()
    expect(screen.getByRole('heading', { name: 'Switching checklist' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Message to the assistant')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Balance' })).toBeInTheDocument() // the account card is untouched
    expect(screen.getByText('Mock scan of the old account. No bank is contacted and no real data is read.')).toBeInTheDocument()
    runScan()
    expect(screen.getByText('37 dependencies found')).toBeInTheDocument()
    expect(screen.getByTestId('pa-score')).toHaveTextContent('46%')
    expect(screen.getByRole('progressbar', { name: /Safe-to-close score/ })).toHaveAttribute('aria-valuenow', '46')
  })

  it('groups the checklist exactly, with only the ready and counterparty items checkable', () => {
    openPreview(); runScan()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Ready to move', 'Needs counterparty confirmation', 'Keep the old account for now', 'Blocked for now',
    ])
    expect(screen.getAllByRole('checkbox')).toHaveLength(PA_ACTIONABLE)
    for (const g of PA_GROUPS) for (const it of g.items) expect(screen.getByText(it.text)).toBeInTheDocument()
    expect(screen.getAllByText(/Keep old account/)).toHaveLength(2)
    expect(screen.getAllByText(/Blocked$/)).toHaveLength(2)
  })

  it('updates the score when an item is checked, shows the capped blocker message at the end, and resets', () => {
    openPreview(); runScan()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Update the IBAN on new SDI invoices' }))
    expect(screen.getByText('✓ Done (mock)')).toBeInTheDocument()
    expect(screen.getByTestId('pa-score')).toHaveTextContent(`${paScore(1)}%`)
    screen.getAllByRole('checkbox').forEach((c) => { if (!(c as HTMLInputElement).checked) fireEvent.click(c) })
    expect(screen.getByTestId('pa-score')).toHaveTextContent('82%')
    expect(screen.getByText(PA_DONE_MESSAGE)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByTestId('pa-score')).toHaveTextContent('46%')
    expect(screen.queryByText(PA_DONE_MESSAGE)).not.toBeInTheDocument()
    expect(screen.queryByText('✓ Done (mock)')).not.toBeInTheDocument()
  })

  it('Back restores the original assistant, whose suggestions still work', () => {
    openPreview()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByLabelText('Message to the assistant')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'View switching checklist' })).toHaveFocus()
    fireEvent.click(within(screen.getByRole('group', { name: 'Suggestions' })).getAllByRole('button')[0])
    expect(document.querySelector('.assistant-note, [role=status]')).not.toBeNull()
  })

  it('caps the score below 100% while blockers remain', () => {
    expect(paScore(0)).toBe(46)
    expect(paScore(PA_ACTIONABLE)).toBe(82)
    expect(paScore(99)).toBe(82)
  })
})
