import type { ReconStatus } from '../data/seed'
import { STATUS_LABEL } from '../lib'

const ICON: Record<ReconStatus, string> = { reconciled: '✓', to_reconcile: '◔', exception: '!' }

// Status is always shown as text + icon, never by color alone.
export default function StatusBadge({ status }: { status: ReconStatus }) {
  return (
    <span className={`badge badge-${status}`}>
      <span aria-hidden="true">{ICON[status]}</span> {STATUS_LABEL[status]}
    </span>
  )
}
