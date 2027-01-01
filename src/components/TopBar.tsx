import { forwardRef } from 'react'

// Mobile top bar (mirrored in demo.html): brand + menu button that opens the sidebar as a drawer. Shown only by CSS at max-width 768px.
const TopBar = forwardRef<HTMLButtonElement, { open: boolean; onToggle: () => void }>(function TopBar({ open, onToggle }, ref) {
  return (
    <header className="topbar">
      <div className="brand">Banking Demo</div>
      <button ref={ref} type="button" className="menu-toggle" aria-label="Menu" aria-expanded={open} aria-controls="sidebar" onClick={onToggle}>
        <span className="menu-icon" aria-hidden="true" />
      </button>
    </header>
  )
})
export default TopBar
