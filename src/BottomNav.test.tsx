import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { MORE_ITEMS, PRIMARY_TABS } from './components/BottomNav'

function mockViewport(mobile: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: mobile, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

describe('mobile bottom navigation', () => {
  beforeEach(() => { window.scrollTo = vi.fn() as unknown as typeof window.scrollTo })
  afterEach(() => { delete (window as { matchMedia?: unknown }).matchMedia })

  it('is not rendered on desktop (no matchMedia match)', () => {
    mockViewport(false)
    render(<App />)
    expect(screen.queryByRole('navigation', { name: 'Primary' })).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  it('shows Home, Payments, Invoices, Cards and More, with no group headings', () => {
    mockViewport(true)
    render(<App />)
    const bar = screen.getByRole('navigation', { name: 'Primary' })
    expect(within(bar).getAllByRole('button').map((b) => b.textContent)).toEqual([...PRIMARY_TABS, 'More'])
    expect(PRIMARY_TABS).toEqual(['Home', 'Payments', 'Invoices', 'Cards'])
    expect(within(bar).queryByText(/^(Money|Business)$/)).not.toBeInTheDocument()
    expect(within(bar).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  })

  it('More lists the remaining sections, navigates and closes', () => {
    mockViewport(true)
    render(<App />)
    const more = screen.getByRole('button', { name: 'More' })
    expect(more).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(more)
    expect(more).toHaveAttribute('aria-expanded', 'true')
    const sheet = screen.getByRole('group', { name: 'More sections' })
    expect(within(sheet).getAllByRole('button').map((b) => b.textContent)).toEqual(['Transactions', 'Virtual IBANs', 'Income', 'Expenses', 'Cash flow', 'Accountant', 'Settings'])
    expect(MORE_ITEMS).toHaveLength(7)
    fireEvent.click(within(sheet).getByRole('button', { name: 'Income' }))
    expect(screen.getByRole('heading', { name: 'Income' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'More sections' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'More' }).className).toContain('active')
  })

  it('closes More with Escape and returns focus to it', () => {
    mockViewport(true)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'More' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'More sections' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'More' })).toHaveFocus()
  })

  it('primary tabs switch sections', () => {
    mockViewport(true)
    render(<App />)
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('button', { name: 'Cards' }))
    expect(screen.getByRole('heading', { name: 'Cards' })).toBeInTheDocument()
  })
})
