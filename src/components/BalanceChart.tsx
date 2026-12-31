import { useState } from 'react'
import { axisEur, eur } from '../lib'
import { shortDate } from '../cashflow'
import { balanceAxis } from '../forecast'

type Point = { date: string; balance: number }

const W = 640, H = 220, PAD = { l: 68, r: 12, t: 12, b: 24 }

export default function BalanceChart({ data }: { data: Point[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const { lo, hi, step } = balanceAxis(Math.min(...data.map((d) => d.balance)), Math.max(...data.map((d) => d.balance)))
  const ticks: number[] = []
  for (let t = lo; t <= hi; t += step) ticks.push(t)
  const x = (i: number) => PAD.l + (i / (data.length - 1)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b)
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.balance).toFixed(1)}`).join(' ')
  const area = `${line} L${x(data.length - 1)},${y(lo)} L${x(0)},${y(lo)} Z`
  const first = data[0], last = data[data.length - 1]
  const label = `Daily balance, ${shortDate(first.date)} to ${shortDate(last.date)}, from ${eur(first.balance)} to ${eur(last.balance)}`

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const i = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (data.length - 1))
    setHover(Math.max(0, Math.min(data.length - 1, i)))
  }
  const h = hover === null ? null : data[hover]

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{axisEur(t)}</text>
          </g>
        ))}
        <text x={PAD.l} y={H - 6} className="axis">{shortDate(first.date)}</text>
        <text x={W - PAD.r} y={H - 6} textAnchor="end" className="axis">{shortDate(last.date)}</text>
        <path d={area} className="area" />
        <path d={line} className="line" />
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="crosshair" />
            <circle cx={x(hover)} cy={y(h.balance)} r={4} className="dot" />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div className="tooltip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <strong>{eur(h.balance)}</strong>
          <span>{shortDate(h.date)}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>{label}</caption>
        <thead><tr><th>Date</th><th>Balance</th></tr></thead>
        <tbody>
          {data.map((d) => (<tr key={d.date}><td>{d.date}</td><td>{eur(d.balance)}</td></tr>))}
        </tbody>
      </table>
    </div>
  )
}
