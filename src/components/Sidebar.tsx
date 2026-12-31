export const NAV_ITEMS = [
  'Home',
  'Transactions',
  'Payments',
  'Income',
  'Expenses',
  'Cards',
  'Virtual IBANs',
  'Invoices (SDI)',
  'Cash flow',
  'Accountant',
  'Settings',
] as const

export type NavItem = (typeof NAV_ITEMS)[number]

export default function Sidebar({ active, onSelect }: { active: NavItem; onSelect: (i: NavItem) => void }) {
  return (
    <aside className="sidebar">
      <div className="brand">Banking Demo</div>
      <nav aria-label="Main">
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item}>
              <button
                className={item === active ? 'nav active' : 'nav'}
                aria-current={item === active ? 'page' : undefined}
                onClick={() => onSelect(item)}
              >
                {item}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <p className="concept-note">Concept demo. All data is synthetic: no real accounts, payments or customers.</p>
    </aside>
  )
}
