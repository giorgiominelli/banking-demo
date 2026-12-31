import { useState } from 'react'
import { TODAY } from '../data/seed'
import { axisEur, eur } from '../lib'
import { shortDate } from '../cashflow'
import { balanceAxis, type Forecast } from '../forecast'

const W = 640, H = 240, P = { l: 68, r: 16, t: 20, b: 28 }
const LABELLED = [0, 3, 6, 9, 13]

// Closing balance at the end of each week: one line, a dot per week, the lowest point labelled, hover tooltip, table view for screen readers.
export default function ForecastChart({ forecast }: { forecast: Forecast }) {
  const [hover, setHover] = useState<number | null>(null)
  const pts = [{ label: shortDate(TODAY), balance: forecast.opening, note: 'Today' }, ...forecast.weeks.map((w, i) => ({ label: shortDate(w.end), balance: w.closing, note: `Week ${i + 1}` }))]
  const { lo, hi, step } = balanceAxis(Math.min(...pts.map((p) => p.balance)), Math.max(...pts.map((p) => p.balance)))
  const ticks: number[] = []
  for (let t = lo; t <= hi; t += step) ticks.push(t)
  const x = (i: number) => P.l + (i / (pts.length - 1)) * (W - P.l - P.r)
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b)
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.balance).toFixed(1)}`).join(' ')
  const lowIdx = forecast.low.week
  const h = hover === null ? null : pts[hover]
  const label = `Projected balance, ${forecast.scenario} scenario, next 13 weeks, from ${eur(forecast.opening)} to ${eur(forecast.closing)}`

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className={t === 0 ? 'grid zero' : 'grid'} />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{axisEur(t)}</text>
          </g>
        ))}
        {LABELLED.map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === pts.length - 1 ? 'end' : 'middle'} className="axis">{pts[i].label}</text>
        ))}
        <path d={line} className="line" />
        {pts.map((p, i) => (<circle key={i} cx={x(i)} cy={y(p.balance)} r={i === lowIdx || i === hover ? 5 : 4} className={i === lowIdx ? 'dot low' : 'dot'} />))}
        <text x={x(lowIdx)} y={y(forecast.low.balance) + 20} className={'bar-label' + (lowIdx === pts.length - 1 ? ' end' : lowIdx === 0 ? ' start' : '')}>Low {eur(forecast.low.balance)}</text>
        {pts.map((p, i) => (
          <rect key={`h${i}`} x={x(i) - (W - P.l - P.r) / (pts.length - 1) / 2} y={P.t} width={(W - P.l - P.r) / (pts.length - 1)} height={H - P.t - P.b} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} className="crosshair" />}
      </svg>
      {h && hover !== null && (
        <div className="tooltip" style={{ left: `${(x(hover) / W) * 100}%`, top: 0, transform: hover < pts.length / 2 ? 'translateX(14px)' : 'translateX(calc(-100% - 14px))' }}>
          <strong>{eur(h.balance)}</strong>
          <span>{h.note} · {h.label}</span>
          {hover > 0 && <span>In {eur(forecast.weeks[hover - 1].inflow.total)} · Out {eur(forecast.weeks[hover - 1].outflow.total)}</span>}
        </div>
      )}
      <table className="sr-only">
        <caption>{label}</caption>
        <thead><tr><th>Point</th><th>Date</th><th>Balance</th></tr></thead>
        <tbody>{pts.map((p) => (<tr key={p.note}><td>{p.note}</td><td>{p.label}</td><td>{eur(p.balance)}</td></tr>))}</tbody>
      </table>
    </div>
  )
}
