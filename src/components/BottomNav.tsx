import { useEffect, useRef, useState } from 'react'
import { NAV_ITEMS, type NavItem } from './Sidebar'

// Mobile navigation (mirrored in demo.html). Shown by CSS only at max-width 768px; the desktop sidebar is untouched.
export const PRIMARY_TABS: NavItem[] = ['Home', 'Payments', 'Invoices', 'Cards']
export const MORE_ITEMS: NavItem[] = NAV_ITEMS.filter((i) => !PRIMARY_TABS.includes(i))

export default function BottomNav({ active, onSelect }: { active: NavItem; onSelect: (i: NavItem) => void }) {
  const [open, setOpen] = useState(false)
  const moreRef = useRef<HTMLButtonElement>(null)
  const moreActive = MORE_ITEMS.includes(active)

  useEffect(() => { setOpen(false) }, [active])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); moreRef.current?.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const select = (item: NavItem) => {
    setOpen(false)
    onSelect(item)
    window.scrollTo(0, 0)
  }
  const tab = (item: NavItem) => (
    <li key={item}>
      <button type="button" className={item === active ? 'tab-item active' : 'tab-item'} aria-current={item === active ? 'page' : undefined} onClick={() => select(item)}>
        {item}
      </button>
    </li>
  )
  return (
    <>
      {open && <button type="button" className="more-backdrop" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />}
      {open && (
        <div className="more-sheet" id="more-menu" role="group" aria-label="More sections">
          <ul>
            {MORE_ITEMS.map((item) => (
              <li key={item}>
                <button type="button" className={item === active ? 'more-item active' : 'more-item'} aria-current={item === active ? 'page' : undefined} onClick={() => select(item)}>
                  {item}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <nav className="bottom-nav" aria-label="Primary">
        <ul>
          {PRIMARY_TABS.map(tab)}
          <li>
            <button ref={moreRef} type="button" className={moreActive ? 'tab-item active' : 'tab-item'} aria-expanded={open} aria-controls="more-menu" onClick={() => setOpen((o) => !o)}>
              More
            </button>
          </li>
        </ul>
      </nav>
    </>
  )
}
