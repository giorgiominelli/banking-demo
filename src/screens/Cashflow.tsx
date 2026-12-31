import { useMemo, useState } from 'react'
import { TODAY, recurringCosts, taxDeadlines, type Invoice, type Tx } from '../data/seed'
import { eur, balanceOf } from '../lib'
import { shortDate } from '../cashflow'
import { receivables } from '../receivables'
import { outflows } from '../payables'
import { FORECAST_WEEKS, SCENARIOS, SCENARIO_HELP, SCENARIO_LABEL, forecast, type Scenario } from '../forecast'
import ForecastChart from '../components/ForecastChart'

type Props = { invoices: Invoice[]; txs: Tx[]; scheduled: Record<string, string> }

export default function Cashflow({ invoices, txs, scheduled }: Props) {
  const [scenario, setScenario] = useState<Scenario>('expected')
  const balance = useMemo(() => balanceOf(txs), [txs])
  const rs = useMemo(() => receivables(invoices, txs), [invoices, txs])
  const os = useMemo(() => outflows(invoices, txs, scheduled, recurringCosts, taxDeadlines), [invoices, txs, scheduled])
  const f = useMemo(() => forecast(balance, rs, os, recurringCosts, scenario), [balance, rs, os, scenario])
  const below = f.weeks.find((w) => w.closing < 0)

  return (
    <div className="cashflow">
      <h1>Cash flow</h1>

      <fieldset className="radios scenario">
        <legend>Scenario</legend>
        {SCENARIOS.map((s) => (
          <label key={s}>
            <input type="radio" name="scenario" checked={scenario === s} onChange={() => setScenario(s)} /> {SCENARIO_LABEL[s]}
          </label>
        ))}
      </fieldset>

      <section className="tiles" aria-label="Forecast summary">
        <div className="tile"><div className="muted">Current balance</div><div className="tile-value" data-testid="cf-balance">{eur(f.opening)}</div></div>
        <div className="tile">
          <div className="muted">Lowest projected balance</div>
          <div className={`tile-value${f.low.balance < 0 ? ' neg' : ''}`} data-testid="cf-low">{eur(f.low.balance)}</div>
          <div className="muted">end of week {f.low.week}</div>
        </div>
        <div className="tile">
          <div className="muted">Balance in {FORECAST_WEEKS} weeks</div>
          <div className={`tile-value${f.closing < 0 ? ' neg' : ''}`} data-testid="cf-closing">{eur(f.closing)}</div>
          <div className="muted">{f.closing - f.opening >= 0 ? '▲' : '▼'} {eur(Math.abs(f.closing - f.opening))} vs today</div>
        </div>
      </section>

      {below && <div className="notice-box" role="alert">Warning: the projected balance goes below zero in week {f.weeks.indexOf(below) + 1} ({eur(below.closing)}).</div>}

      <section className="card" aria-labelledby="cf-chart-title">
        <h2 id="cf-chart-title">{FORECAST_WEEKS}-week liquidity forecast – {SCENARIO_LABEL[scenario].toLowerCase()} scenario</h2>
        <ForecastChart forecast={f} />
        <p className="muted" data-testid="cf-assumptions">
          {SCENARIO_HELP[scenario]} Recurring costs (payroll, rent, leases…) are projected on their frequency. F24 deadlines and amounts are illustrative: check them against the tax calendar.
          {f.excludedOverdue.count > 0 && ` Not counted: ${f.excludedOverdue.count} overdue receivables (${eur(f.excludedOverdue.amount)}).`}
        </p>
      </section>

      <section className="card" aria-labelledby="cf-table-title">
        <h2 id="cf-table-title">Weekly in / out / net</h2>
        <table className="tx" aria-label="Weekly cash flow">
          <thead>
            <tr><th>Week</th><th>Period</th><th className="r">In</th><th className="r">Out</th><th className="r">Net</th><th className="r">Closing balance</th></tr>
          </thead>
          <tbody>
            {f.weeks.map((w, i) => (
              <tr key={w.start} className={w.closing < 0 ? 'overdue' : undefined}>
                <td>Week {i + 1}</td>
                <td>{shortDate(w.start)} – {shortDate(w.end)}</td>
                <td className="r">{eur(w.inflow.total)}</td>
                <td className="r">{eur(w.outflow.total)}</td>
                <td className={`r ${w.net >= 0 ? 'pos' : 'neg'}`}>{w.net >= 0 ? '+' : '−'}{eur(Math.abs(w.net))}</td>
                <td className="r">{eur(w.closing)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>Total</th>
              <td className="r">{eur(f.totalIn)}</td>
              <td className="r">{eur(f.totalOut)}</td>
              <td className={`r ${f.totalIn - f.totalOut >= 0 ? 'pos' : 'neg'}`}>{f.totalIn - f.totalOut >= 0 ? '+' : '−'}{eur(Math.abs(f.totalIn - f.totalOut))}</td>
              <td className="r">{eur(f.closing)}</td>
            </tr>
          </tfoot>
        </table>
        <p className="muted">Forecast from {shortDate(TODAY)}. Demo data only: a projection, not a commitment.</p>
      </section>
    </div>
  )
}
