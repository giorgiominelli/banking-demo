import type { SdiStatus } from '../data/seed'
import { PAY_LABEL, SDI_LABEL, type PaymentInfo } from '../invoices'

const SDI_ICON: Record<SdiStatus, string> = { sent: '→', delivered: '✓', rejected: '✕' }
const PAY_ICON = { paid: '✓', partial: '◔', unpaid: '○', na: '–' } as const

// Always text + icon, never colour alone.
export function SdiBadge({ status }: { status: SdiStatus }) {
  return (
    <span className={`badge badge-sdi-${status}`}>
      <span aria-hidden="true">{SDI_ICON[status]}</span> {SDI_LABEL[status]}
    </span>
  )
}

export function PayBadges({ info }: { info: PaymentInfo }) {
  return (
    <>
      <span className={`badge badge-pay-${info.base}`}>
        <span aria-hidden="true">{PAY_ICON[info.base]}</span> {PAY_LABEL[info.base]}
      </span>
      {info.overdue && (
        <span className="badge badge-overdue">
          <span aria-hidden="true">!</span> Overdue · {info.daysOverdue} {info.daysOverdue === 1 ? 'day' : 'days'}
        </span>
      )}
    </>
  )
}
