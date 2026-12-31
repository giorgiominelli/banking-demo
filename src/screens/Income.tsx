import { useMemo, useState } from 'react'
import type { Invoice, Tx } from '../data/seed'
import { eur } from '../lib'
import { shortDate, addDays, HORIZON_WEEKS, GROUP_ORDER, DUE_SOON_DAYS, type DueGroup } from '../cashflow'
import { customerTotals, groupReceivables, inflowSummary, inflowWeeks, receivables, sumOutstanding, type Receivable } from '../receivables'
import { TODAY } from '../data/seed'
import WeeklyBarChart from '../components/WeeklyBarChart'
import EmptyState from '../components/EmptyState'

type Props = { invoices: Invoice[]; txs: Tx[]; reminders: Record<string, string>; onRemind: (invoiceId: string) => void }

const TITLE: Record<DueGroup, string> = { overdue: 'Overdue', due_soon: 'Due soon', scheduled: 'Scheduled' }
const HELP: Record<DueGroup, string> = {
  overdue: 'Past the due date. Send a reminder or call the customer.',
  due_soon: `Due within ${DUE_SOON_DAYS} days.`,
  scheduled: `Due in more than ${DUE_SOON_DAYS} days.`,
}

function timing(r: Receivable) {
  if (r.overdue) return `Overdue · ${r.daysOverdue} ${r.daysOverdue === 1 ? 'day' : 'days'}`
  if (r.daysToDue === 0) return 'Due today'
  return `Due in ${r.daysToDue} ${r.daysToDue === 1 ? 'day' : 'days'}`
}

export default function Income({ invoices, txs, reminders, onRemind }: Props) {
  const [notice, setNotice] = useState('')
  const rs = useMemo(() => receivables(invoices, txs), [invoices, txs])
  const groups = useMemo(() => groupReceivables(rs), [rs])
  const weeks = useMemo(() => inflowWeeks(rs), [rs])
  const sum = useMemo(() => inflowSummary(rs), [rs])
  const customers = useMemo(() => customerTotals(rs), [rs])

  const remind = (r: Receivable) => {
    onRemind(r.invoice.id)
    setNotice(`Reminder sent to ${r.invoice.counterparty} for invoice ${r.invoice.number} (demo: no email is sent).`)
  }

  return (
    <div className="income">
      <h1>Income</h1>

      <section className="tiles" aria-label="Receivables summary">
        <div className="tile"><div className="muted">To collect</div><div className="tile-value" data-testid="to-collect">{eur(sumOutstanding(rs))}</div></div>
        <div className="tile"><div className="muted">Overdue</div><div className="tile-value neg" data-testid="overdue-amount">{eur(sum.overdue)}</div></div>
        <div className="tile"><div className="muted">Expected in the next {HORIZON_WEEKS} weeks</div><div className="tile-value" data-testid="next-weeks">{eur(sum.next8Weeks)}</div></div>
      </section>

      <div role="status" className="notice">{notice}</div>

      <section className="card" aria-labelledby="inflow-title">
        <h2 id="inflow-title">Expected inflow – next {HORIZON_WEEKS} weeks</h2>
        <WeeklyBarChart weeks={weeks} ariaLabel={`Expected inflow by week, next ${HORIZON_WEEKS} weeks`} />
        <p className="muted">
          By due date, from {shortDate(addDays(TODAY, 1))} to {shortDate(addDays(TODAY, HORIZON_WEEKS * 7))}. Overdue invoices ({eur(sum.overdue)}) are not included: collect them now.
          {sum.beyond.count > 0 && ` ${sum.beyond.count} invoice${sum.beyond.count === 1 ? '' : 's'} (${eur(sum.beyond.amount)}) fall${sum.beyond.count === 1 ? 's' : ''} due after this window.`}
        </p>
      </section>

      {GROUP_ORDER.map((g) => (
        <section className="card" key={g} aria-labelledby={`grp-${g}`}>
          <h2 id={`grp-${g}`}>{TITLE[g]} ({groups[g].length}) <span className="muted">· {eur(sumOutstanding(groups[g]))}</span></h2>
          <p className="muted">{HELP[g]}</p>
          {groups[g].length === 0 ? (
            <EmptyState title={`No ${TITLE[g].toLowerCase()} items.`} hint="Nothing to collect in this group." />
          ) : (
            <table className="tx" aria-label={`${TITLE[g]} receivables`}>
              <thead>
                <tr><th>Invoice</th><th>Customer</th><th>Due date</th><th className="r">Outstanding</th><th>Timing</th><th>Action</th></tr>
              </thead>
              <tbody>
                {groups[g].map((r) => (
                  <tr key={r.invoice.id} className={r.overdue ? 'overdue' : undefined}>
                    <td>{r.invoice.number}</td>
                    <td>{r.invoice.counterparty}</td>
                    <td>{r.invoice.dueDate}</td>
                    <td className="r">{eur(r.outstanding)}{r.outstanding < r.invoice.amount && <div className="muted">of {eur(r.invoice.amount)}</div>}</td>
                    <td>{timing(r)}</td>
                    <td>
                      {g === 'scheduled' ? <span className="muted">–</span>
                        : reminders[r.invoice.id] ? <span className="muted">Reminder sent {reminders[r.invoice.id]}</span>
                        : <button className="secondary" aria-label={`Send reminder for ${r.invoice.number}`} onClick={() => remind(r)}>Send reminder</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ))}

      <section className="card" aria-labelledby="cust-title">
        <h2 id="cust-title">Totals by customer</h2>
        <table className="tx" aria-label="Customer totals">
          <thead><tr><th>Customer</th><th className="r">Invoices</th><th className="r">Outstanding</th><th className="r">Overdue</th><th>Next due</th></tr></thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.customer}>
                <td>{c.customer}</td><td className="r">{c.count}</td><td className="r">{eur(c.outstanding)}</td>
                <td className={`r ${c.overdue > 0 ? 'neg' : ''}`}>{c.overdue > 0 ? eur(c.overdue) : '–'}</td><td>{c.nextDue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
