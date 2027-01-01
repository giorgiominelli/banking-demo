import { Fragment, useEffect, useRef } from 'react'

export type NavItem =
  | 'Home' | 'Transactions' | 'Payments' | 'Cards' | 'Virtual IBANs'
  | 'Invoices' | 'Income' | 'Expenses' | 'Cash flow' | 'Accountant' | 'Settings'

// Headings are visual labels only: every item is always visible and one click away. Items of a group without a heading sit at the top level.
type NavGroup = { heading?: string; items: NavItem[] }
export const NAV_GROUPS: NavGroup[] = [
  { items: ['Home'] },
  { heading: 'Money', items: ['Transactions', 'Payments', 'Cards', 'Virtual IBANs'] },
  { heading: 'Business', items: ['Invoices', 'Income', 'Expenses'] },
  { items: ['Cash flow', 'Accountant'] },
]
// Secondary area at the bottom of the sidebar.
export const SECONDARY_ITEMS: NavItem[] = ['Settings']
export const NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), ...SECONDARY_ITEMS]

type SidebarProps = {
  active: NavItem
  onSelect: (i: NavItem) => void
  // Mobile drawer (below 768px): the same sidebar slides in from the left. Desktop passes none of these.
  mobile?: boolean
  open?: boolean
  onClose?: () => void
}

export default function Sidebar({ active, onSelect, mobile = false, open = false, onClose = () => {} }: SidebarProps) {
  const ref = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const drawer = mobile && open

  // Focus management while the drawer is open: focus moves in, Tab stays inside, Escape closes.
  useEffect(() => {
    if (!drawer) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      if (e.key !== 'Tab' || !ref.current) return
      const f = Array.from(ref.current.querySelectorAll<HTMLButtonElement>('button'))
      if (f.length === 0) return
      const first = f[0], last = f[f.length - 1]
      const inside = ref.current.contains(document.activeElement)
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      else if (!inside) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawer, onClose])

  const entry = (item: NavItem) => (
    <li key={item}>
      <button
        className={item === active ? 'nav active' : 'nav'}
        aria-current={item === active ? 'page' : undefined}
        onClick={() => onSelect(item)}
      >
        {item}
      </button>
    </li>
  )
  return (
    <aside
      ref={ref}
      id="sidebar"
      className={drawer ? 'sidebar open' : 'sidebar'}
      role={drawer ? 'dialog' : undefined}
      aria-modal={drawer ? true : undefined}
      aria-label={drawer ? 'Main menu' : undefined}
    >
      {mobile && (
        <button ref={closeRef} type="button" className="drawer-close" aria-label="Close menu" onClick={onClose}>
          <span className="close-icon" aria-hidden="true" />
        </button>
      )}
      <div className="brand">Banking Demo</div>
      <nav aria-label="Main">
        <ul>
          {NAV_GROUPS.map((g, i) => (
            <Fragment key={g.heading ?? `items-${i}`}>
              {g.heading ? (
                <li className="nav-group">
                  <div className="nav-heading" id={`nav-heading-${g.heading.toLowerCase()}`}>{g.heading}</div>
                  <ul aria-labelledby={`nav-heading-${g.heading.toLowerCase()}`}>{g.items.map(entry)}</ul>
                </li>
              ) : g.items.map(entry)}
            </Fragment>
          ))}
        </ul>
        <ul className="nav-secondary">{SECONDARY_ITEMS.map(entry)}</ul>
      </nav>
      <p className="concept-note">Concept demo · Synthetic data</p>
    </aside>
  )
}
