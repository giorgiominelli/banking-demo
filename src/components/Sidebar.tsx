import { Fragment } from 'react'

export type NavItem =
  | 'Home' | 'Transactions' | 'Payments' | 'Cards' | 'Virtual IBANs'
  | 'Invoices' | 'Income' | 'Expenses' | 'Cash flow' | 'Accountant' | 'Settings'

// Headings are visual labels only: every item is always visible and one click away. Items of a group without a heading sit at the top level.
type NavGroup = { heading?: string; items: NavItem[] }
export const NAV_GROUPS: NavGroup[] = [
  { items: ['Home'] },
  { heading: 'Banking', items: ['Transactions', 'Payments', 'Cards', 'Virtual IBANs'] },
  { heading: 'Business', items: ['Invoices', 'Income', 'Expenses'] },
  { items: ['Cash flow', 'Accountant'] },
]
// Secondary area at the bottom of the sidebar.
export const SECONDARY_ITEMS: NavItem[] = ['Settings']
export const NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), ...SECONDARY_ITEMS]

export default function Sidebar({ active, onSelect }: { active: NavItem; onSelect: (i: NavItem) => void }) {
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
    <aside className="sidebar">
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
      <p className="concept-note">Concept demo. All data is synthetic: no real accounts, payments or customers.</p>
    </aside>
  )
}
