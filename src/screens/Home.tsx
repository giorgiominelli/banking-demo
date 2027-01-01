import { STATEMENT_END, dailyBalance, openingBalanceDec1, type Tx } from '../data/seed'
import { balanceOf, eur, monthSummary } from '../lib'
import BalanceChart from '../components/BalanceChart'
import AccountCard from '../components/AccountCard'
import AssistantPanel from '../components/AssistantPanel'

export default function Home({ txs, onAsk }: { txs: Tx[]; onAsk: (text: string) => void }) {
  const series = dailyBalance(txs)
  const balance = balanceOf(txs)
  // Nothing is booked in January yet: the monthly change is the one of December (opening balance to 31 Dec).
  const decClose = series.find((p) => p.date === STATEMENT_END)?.balance ?? balance
  const change = decClose - openingBalanceDec1
  const pct = (change / openingBalanceDec1) * 100
  const sum = monthSummary(txs, '2026-12')

  return (
    <div className="home">
      <h1>Home</h1>

      <div className="home-top">
        <AccountCard balance={balance} change={change} pct={pct} />
        <AssistantPanel onAsk={onAsk} />
      </div>

      <div className="grid2">
        <section className="card">
          <h2>Balance evolution</h2>
          <BalanceChart data={series} />
        </section>
        <section className="card summary-card">
          <h2>December summary</h2>
          <dl className="summary">
            <div><dt>In</dt><dd className="pos">{eur(sum.income)}</dd></div>
            <div><dt>Out</dt><dd className="neg">{eur(sum.expenses)}</dd></div>
            <div><dt>Net</dt><dd>{eur(sum.net)}</dd></div>
          </dl>
        </section>
      </div>

      <section className="card">
        <h2>Recent transactions</h2>
        <table className="tx">
          <thead>
            <tr><th>Date</th><th>Description</th><th>Counterparty</th><th>Category</th><th className="r">Amount</th></tr>
          </thead>
          <tbody>
            {txs.slice(0, 8).map((t) => (
              <tr key={t.id}>
                <td>{t.date}</td><td>{t.description}</td><td>{t.counterparty}</td><td>{t.category}</td>
                <td className={`r ${t.amount >= 0 ? 'pos' : 'neg'}`}>{eur(t.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
