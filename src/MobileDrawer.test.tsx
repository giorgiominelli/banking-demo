import { act, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'

function mockViewport(mobile: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: mobile, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}
const toggle = () => screen.getByRole('button', { name: 'Menu' })

describe('mobile drawer navigation', () => {
  beforeEach(() => { window.scrollTo = vi.fn() as unknown as typeof window.scrollTo; vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers(); delete (window as { matchMedia?: unknown }).matchMedia; document.body.classList.remove('drawer-open') })

  it('desktop: no top bar, no menu button, sidebar as before', () => {
    mockViewport(false)
    render(<App />)
    expect(screen.queryByRole('button', { name: 'Menu' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close menu' })).not.toBeInTheDocument()
    expect(document.querySelector('.topbar')).toBeNull()
    expect(document.querySelector('.sidebar')).toHaveAttribute('class', 'sidebar')
  })

  it('mobile: top bar with brand and a menu toggle that exposes its state', () => {
    mockViewport(true)
    render(<App />)
    const bar = document.querySelector('.topbar') as HTMLElement
    expect(bar).toHaveTextContent('Banking Demo')
    expect(toggle()).toHaveAttribute('aria-expanded', 'false')
    expect(toggle()).toHaveAttribute('aria-controls', 'sidebar')
    expect(document.getElementById('sidebar')).toBeInTheDocument()
    expect(document.querySelector('.bottom-nav')).toBeNull()
  })

  it('opens the same sidebar as a dialog with headings, all eleven sections, Settings and the disclaimer', () => {
    mockViewport(true)
    render(<App />)
    fireEvent.click(toggle())
    expect(toggle()).toHaveAttribute('aria-expanded', 'true')
    const drawer = screen.getByRole('dialog', { name: 'Main menu' })
    expect(drawer).toHaveAttribute('aria-modal', 'true')
    expect(drawer.className).toContain('open')
    expect(within(drawer).getByText('Money')).toBeInTheDocument()
    expect(within(drawer).getByText('Business')).toBeInTheDocument()
    const items = within(drawer).getAllByRole('button').map((b) => b.textContent).filter((t) => t && t !== 'Close menu')
    expect(items).toEqual(['Home', 'Transactions', 'Payments', 'Cards', 'Virtual IBANs', 'Invoices', 'Income', 'Expenses', 'Cash flow', 'Accountant', 'Settings'])
    expect(within(drawer).getByText('Concept demo · Synthetic data')).toBeInTheDocument()
    expect(document.body.classList.contains('drawer-open')).toBe(true)
  })

  it('moves focus into the drawer, and Escape closes it and returns focus to the toggle', () => {
    mockViewport(true)
    render(<App />)
    fireEvent.click(toggle())
    expect(screen.getAllByRole('button', { name: 'Close menu' })[0]).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(toggle()).toHaveAttribute('aria-expanded', 'false')
    expect(toggle()).toHaveFocus()
    expect(document.body.classList.contains('drawer-open')).toBe(false)
  })

  it('closes with the visible close button and with the backdrop', () => {
    mockViewport(true)
    render(<App />)
    fireEvent.click(toggle())
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close menu' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(toggle()).toHaveFocus()
    fireEvent.click(toggle())
    fireEvent.click(document.querySelector('.drawer-backdrop') as HTMLElement)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(toggle()).toHaveFocus()
  })

  it('closes on item selection, shows that section and focuses the page content', () => {
    mockViewport(true)
    render(<App />)
    fireEvent.click(toggle())
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Invoices' }))
    act(() => { vi.runAllTimers() })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Invoices' })).toBeInTheDocument()
    expect(document.getElementById('main')).toHaveFocus()
    expect(window.scrollTo).toHaveBeenCalled()
  })

  it('keeps Tab inside the open drawer', () => {
    mockViewport(true)
    render(<App />)
    fireEvent.click(toggle())
    const drawer = screen.getByRole('dialog')
    const buttons = within(drawer).getAllByRole('button')
    buttons[buttons.length - 1].focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(buttons[0]).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(buttons[buttons.length - 1]).toHaveFocus()
  })
})
