import { useCallback, useEffect, useRef, useState } from 'react'
import Sidebar, { type NavItem } from './components/Sidebar'
import TopBar from './components/TopBar'
import { useIsMobile } from './useIsMobile'
import Accountant from './screens/Accountant'
import Cards from './screens/Cards'
import Cashflow from './screens/Cashflow'
import Expenses from './screens/Expenses'
import Home from './screens/Home'
import Income from './screens/Income'
import Invoices from './screens/Invoices'
import Payments from './screens/Payments'
import Settings from './screens/Settings'
import Transactions from './screens/Transactions'
import VirtualIbans from './screens/VirtualIbans'
import { TODAY, cards as seedCards, invoices, transactions, virtualIbans, type BankCard, type Tx, type VirtualIban } from './data/seed'
import { editLimit, toggleFreeze } from './cards'
import { interpret, type FlowId } from './assistant'
import { resolveException } from './lib'

export default function App() {
  const [view, setView] = useState<{ item: NavItem; query?: string; flow?: FlowId }>({ item: 'Home' })
  // Transaction state lives here so every view sees reconciliation changes.
  const [txs, setTxs] = useState<Tx[]>(transactions)
  const onResolve = (id: string, action: 'accept' | 'reject') =>
    setTxs((cur) => resolveException(cur, id, action))
  // Mock reminders sent from Income, by invoice id.
  const [reminders, setReminders] = useState<Record<string, string>>({})
  const onRemind = (id: string) => setReminders((r) => ({ ...r, [id]: TODAY }))
  // Mock "schedule payment" actions from Expenses: item id -> scheduled date.
  const [scheduled, setScheduled] = useState<Record<string, string>>({})
  const onSchedule = (id: string, date: string) => setScheduled((s) => ({ ...s, [id]: date }))
  // Virtual IBANs, including the ones created from the Virtual IBANs view (mock).
  const [vibans, setVibans] = useState<VirtualIban[]>(virtualIbans)
  const onCreateViban = (v: VirtualIban) => setVibans((cur) => [...cur, v])
  // Team cards: freeze/unfreeze, limits and requests are kept here so they survive navigation.
  const [cards, setCards] = useState<BankCard[]>(seedCards)
  const onToggleFreeze = (id: string) => setCards((cur) => toggleFreeze(cur, id))
  const onEditLimit = (id: string, limit: string) => setCards((cur) => editLimit(cur, id, limit))
  const onRequestCard = (c: BankCard) => setCards((cur) => [...cur, c])
  // Mock assistant on Home: shows a short reply (kept while you move around) and opens the matching section.
  const [note, setNote] = useState<{ id: number; text: string } | null>(null)
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(null), 8000)
    return () => clearTimeout(t)
  }, [note])
  const onAsk = (text: string) => {
    const r = interpret(text)
    setNote({ id: Date.now(), text: r.reply })
    if (r.section) setView({ item: r.section, flow: r.flow })
  }
  const onPay = (tx: Tx) => setTxs((cur) => [tx, ...cur])
  const active = view.item
  const isMobile = useIsMobile()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeDrawer = useCallback(() => { setDrawerOpen(false); toggleRef.current?.focus() }, [])
  useEffect(() => { if (!isMobile) setDrawerOpen(false) }, [isMobile])
  useEffect(() => {
    document.body.classList.toggle('drawer-open', isMobile && drawerOpen)
    return () => document.body.classList.remove('drawer-open')
  }, [isMobile, drawerOpen])
  // Choosing a section closes the drawer and moves focus to the page content.
  const selectFromSidebar = (item: NavItem) => {
    setView({ item })
    if (isMobile) {
      setDrawerOpen(false)
      window.scrollTo(0, 0)
      setTimeout(() => document.getElementById('main')?.focus(), 0)
    }
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <div className="layout">
        {isMobile && <TopBar ref={toggleRef} open={drawerOpen} onToggle={() => setDrawerOpen((o) => !o)} />}
        <Sidebar active={active} onSelect={selectFromSidebar} mobile={isMobile} open={drawerOpen} onClose={closeDrawer} />
        {isMobile && drawerOpen && <button type="button" className="drawer-backdrop" aria-label="Close menu" aria-hidden="true" tabIndex={-1} onClick={closeDrawer} />}
        <main id="main" tabIndex={-1}>
          {active === 'Home' ? (
            <Home txs={txs} onAsk={onAsk} />
          ) : active === 'Transactions' ? (
            <Transactions txs={txs} onResolve={onResolve} initialQuery={view.query} />
          ) : active === 'Income' ? (
            <Income invoices={invoices} txs={txs} reminders={reminders} onRemind={onRemind} />
          ) : active === 'Expenses' ? (
            <Expenses invoices={invoices} txs={txs} scheduled={scheduled} onSchedule={onSchedule} />
          ) : active === 'Virtual IBANs' ? (
            <VirtualIbans vibans={vibans} txs={txs} onCreate={onCreateViban} onShowMovement={(t) => setView({ item: 'Transactions', query: t.description })} />
          ) : active === 'Cash flow' ? (
            <Cashflow invoices={invoices} txs={txs} scheduled={scheduled} />
          ) : active === 'Accountant' ? (
            <Accountant invoices={invoices} txs={txs} />
          ) : active === 'Cards' ? (
            <Cards cards={cards} onToggleFreeze={onToggleFreeze} onEditLimit={onEditLimit} onRequest={onRequestCard} />
          ) : active === 'Settings' ? (
            <Settings />
          ) : active === 'Payments' ? (
            <Payments initialTab={view.flow} txs={txs} onPay={onPay} onViewTransactions={(reference) => setView({ item: 'Transactions', query: reference })} />
          ) : active === 'Invoices' ? (
            <Invoices invoices={invoices} txs={txs} onShowMovement={(t) => setView({ item: 'Transactions', query: t.description })} />
          ) : (
            <div className="card">
              <h1>{active}</h1>
              <p className="muted">Coming soon.</p>
            </div>
          )}
        </main>
        {note && (
          <div className="assistant-note" role="status">
            <span aria-hidden="true" className="spark">✦</span>
            <span>{note.text}</span>
            <button type="button" aria-label="Dismiss assistant message" onClick={() => setNote(null)}>×</button>
          </div>
        )}
      </div>
    </>
  )
}
