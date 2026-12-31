import { useMemo, useState } from 'react'
import { TODAY, recurringCosts, taxDeadlines, type Invoice, type Tx } from '../data/seed'
import { eur } from '../lib'
import { DUE_SOON_DAYS, GROUP_ORDER, HORIZON_WEEKS, addDays, shortDate, type DueGroup } from '../cashflow'
import { KIND_LABEL, categoryBreakdown, groupOutflows, outflowSummary, outflowWeeks, outflows, scheduleDate, sumAmount, type Outflow } from '../payables'
import WeeklyBarChart from '../components/WeeklyBarChart'
import EmptyState from '../components/EmptyState'

type Props = { invoices: Invoice[]; txs: Tx[]; scheduled: Record<string, string>; onSchedule: (id: string, date: string) => void }

const TITLE: Record<DueGroup, string> = { overdue: 'Overdue', due_soon: 'Due soon', scheduled: 'Scheduled' }
const HELP: Record<DueGroup, string> = {
  overdue: 'Past the due date and not scheduled yet. Pay or schedule them now.',
  due_soon: `Due within ${DUE_SOON_DAYS} days.`,
  scheduled: `Due in more than ${DUE_SOON_DAYS} days, or payment already scheduled.`,
}

function timing(o: Outflow) {
  if (o.overdue) return `Overdue · ${o.daysOverdue} ${o.daysOverdue === 1 ? 'day' : 'days'}`
  if (o.daysToDue === 0) return 'Due today'
  return `Due in ${o.daysToDue} ${o.daysToDue === 1 ? 'day' : 'days'}`
}

export default function Expenses({ invoices, txs, scheduled, onSchedule }: Props) {
  const [notice, setNotice] = useState('')
  const os = useMemo(() => outflows(invoices, txs, scheduled, recurringCosts, taxDeadlines), [invoices, txs, scheduled])
  const groups = useMemo(() => groupOutflows(os), [os])
  const weeks = useMemo(() => outflowWeeks(os), [os])
  const sum = useMemo(() => outflowSummary(os), [os])
  const cats = useMemo(() => categoryBreakdown(os), [os])
  const maxShare = Math.max(...cats.map((c) => c.share), 0.0001)

  const schedule = (o: Outflow) => {
    const date = scheduleDate(o)
    onSchedule(o.id, date)
    setNotice(`Payment to ${o.title} scheduled for ${date} (demo: no payment is made).`)
  }

  return (
    <div className="expenses">
      <h1>Expenses</h1>

      <section className="tiles" aria-label="Payables summary">
        <div className="tile"><div className="muted">Overdue</div><div className="tile-value neg" data-testid="overdue-amount">{eur(sum.overdue)}</div></div>
        <div className="tile"><div className="muted">Outflows in the next {HORIZON_WEEKS} weeks</div><div className="tile-value" data-testid="next-weeks">{eur(sum.next8Weeks)}</div></div>
        <div className="tile"><div className="muted">of which F24 taxes</div><div className="tile-value" data-testid="tax-amount">{eur(sum.taxes)}</div></div>
      </section>

      <div role="status" className="notice">{notice}</div>

      <section className="card" aria-labelledby="outflow-title">
        <h2 id="outflow-title">Upcoming outflows – next {HORIZON_WEEKS} weeks</h2>
        <WeeklyBarChart weeks={weeks} ariaLabel={`Upcoming outflows by week, next ${HORIZON_WEEKS} weeks`} />
        <p className="muted">
          By payment date (the scheduled date if you set one, otherwise the due date), from {shortDate(addDays(TODAY, 1))} to {shortDate(addDays(TODAY, HORIZON_WEEKS * 7))}.
          Overdue payables ({eur(sum.overdue)}) are not included: pay or schedule them now.
          {sum.beyond.count > 0 && ` ${sum.beyond.count} item${sum.beyond.count === 1 ? '' : 's'} (${eur(sum.beyond.amount)}) fall${sum.beyond.count === 1 ? 's' : ''} due after this window.`}
          {' '}F24 deadlines and amounts are illustrative: check them against the tax calendar.
        </p>
      </section>

      {GROUP_ORDER.map((g) => (
        <section className="card" key={g} aria-labelledby={`grp-${g}`}>
          <h2 id={`grp-${g}`}>{TITLE[g]} ({groups[g].length}) <span className="muted">· {eur(sumAmount(groups[g]))}</span></h2>
          <p className="muted">{HELP[g]}</p>
          {groups[g].length === 0 ? (
            <EmptyState title={`No ${TITLE[g].toLowerCase()} items.`} hint="Nothing to pay in this group." />
          ) : (
            <table className="tx" aria-label={`${TITLE[g]} payables`}>
              <thead>
                <tr><th>Item</th><th>Category</th><th>Due date</th><th className="r">Amount</th><th>Timing</th><th>Action</th></tr>
              </thead>
              <tbody>
                {groups[g].map((o) => (
                  <tr key={o.id} className={g === 'overdue' ? 'overdue' : undefined}>
                    <td>{o.title}<div className="muted">{o.detail}</div><div className="kind">{KIND_LABEL[o.kind]}</div></td>
                    <td>{o.category}</td>
                    <td>{o.dueDate}</td>
                    <td className="r">{eur(o.amount)}</td>
                    <td>{timing(o)}</td>
                    <td>
                      {o.scheduledFor
                        ? <span className="muted">Scheduled for {o.scheduledFor}</span>
                        : <button className="secondary" aria-label={`Schedule payment for ${o.title}`} onClick={() => schedule(o)}>Schedule payment</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ))}

      <section className="card" aria-labelledby="cat-title">
        <h2 id="cat-title">By category</h2>
        <p className="muted">Overdue payables plus everything leaving in the next {HORIZON_WEEKS} weeks.</p>
        <ul className="cat-list" aria-label="Expenses by category">
          {cats.map((c) => {
            const pct = Math.round(c.share * 100)
            return (
              <li className="cat-row" key={c.category}>
                <span>{c.category}</span>
                <div className="cat-track" aria-hidden="true"><div className="cat-fill" style={{ width: `${(c.share / maxShare) * 100}%` }} /></div>
                <span className="cat-amount">{eur(c.amount)} · {pct < 1 ? '<1' : pct}%</span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
