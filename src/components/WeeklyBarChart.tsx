import { useState } from 'react'
import { axisEur, eur } from '../lib'
import { niceTop, shortDate, type WeekBucket } from '../cashflow'

const W = 640, H = 220, P = { l: 68, r: 12, t: 16, b: 28 }

// Single-series weekly bar chart: one hue, thin rounded bars on the baseline, hover tooltip, table view for screen readers.
export default function WeeklyBarChart({ weeks, ariaLabel }: { weeks: WeekBucket[]; ariaLabel: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...weeks.map((w) => w.total))
  const top = niceTop(max)
  const slot = (W - P.l - P.r) / weeks.length
  const bw = Math.min(40, slot * 0.6)
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b)
  const base = y(0)
  const cx = (i: number) => P.l + slot * i + slot / 2
  const tallest = max > 0 ? weeks.findIndex((w) => w.total === max) : -1
  const bar = (i: number, total: number) => {
    const x = cx(i) - bw / 2, yt = y(total), r = Math.min(4, base - yt, bw / 2)
    return `M${x},${base} V${yt + r} Q${x},${yt} ${x + r},${yt} H${x + bw - r} Q${x + bw},${yt} ${x + bw},${yt + r} V${base} Z`
  }
  const h = hover === null ? null : weeks[hover]

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} onMouseLeave={() => setHover(null)}>
        {[0, top / 2, top].map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{axisEur(t)}</text>
          </g>
        ))}
        {weeks.map((w, i) => (
          <g key={w.start}>
            {w.total > 0 && <path d={bar(i, w.total)} className={hover === i ? 'bar hot' : 'bar'} />}
            <text x={cx(i)} y={H - 8} textAnchor="middle" className="axis">{shortDate(w.start)}</text>
            <rect x={P.l + slot * i} y={P.t} width={slot} height={H - P.t - P.b} fill="transparent" onMouseEnter={() => setHover(i)} />
          </g>
        ))}
        {tallest >= 0 && <text x={cx(tallest)} y={y(max) - 6} textAnchor="middle" className="bar-label">{eur(max)}</text>}
      </svg>
      {h && hover !== null && (
        <div className="tooltip" style={{ left: `${(cx(hover) / W) * 100}%`, top: `${(Math.max(y(h.total) - 28, 0) / H) * 100}%`, transform: hover < weeks.length / 2 ? 'translateX(30px)' : 'translateX(calc(-100% - 30px))' }}>
          <strong>{eur(h.total)}</strong>
          <span>{shortDate(h.start)} – {shortDate(h.end)}</span>
          {h.items.slice(0, 4).map((it, k) => (<span key={k}>{it.name}: {eur(it.amount)}</span>))}
          {h.items.length > 4 && <span>+{h.items.length - 4} more</span>}
        </div>
      )}
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <thead><tr><th>Week</th><th>Total</th></tr></thead>
        <tbody>{weeks.map((w) => (<tr key={w.start}><td>{shortDate(w.start)} – {shortDate(w.end)}</td><td>{eur(w.total)}</td></tr>))}</tbody>
      </table>
    </div>
  )
}
