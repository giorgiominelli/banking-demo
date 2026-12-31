import { transactions, virtualIbans } from './data/seed'
import { resolveException } from './lib'
import { ibanError } from './payments'
import {
  EMPTY_VIBAN_FORM, assignedTo, createVirtualIban, generateVirtualIban, recLabel, validateNewVirtualIban, vibanStats, vibanTotals,
} from './virtualIbans'

const stats = (id: string, txs = transactions) => vibanStats(virtualIbans.find((v) => v.id === id)!, txs)

describe('virtual IBAN generation', () => {
  it('produces unique, checksum-valid fictional IBANs', () => {
    for (let n = 1; n <= 200; n++) expect(ibanError(generateVirtualIban(n))).toBeNull()
    expect(generateVirtualIban(1)).toHaveLength(27)
    expect(new Set(virtualIbans.map((v) => v.iban)).size).toBe(virtualIbans.length)
  })
  it('matches the seeded IBANs', () => {
    virtualIbans.forEach((v, i) => expect(v.iban).toBe(generateVirtualIban(i + 1)))
  })
})

describe('vibanStats', () => {
  it('derives collected amount, payment count and reconciliation status', () => {
    expect(stats('vi1')).toMatchObject({ collected: 6600, count: 2, reconciled: 1, toReview: 1, hasException: false, status: 'attention' })
    expect(recLabel(stats('vi1'))).toBe('1 to review')
    expect(stats('vi3')).toMatchObject({ collected: 4650, count: 2, hasException: true, status: 'attention' })
    expect(recLabel(stats('vi2'))).toBe('All reconciled')
    expect(stats('vi6')).toMatchObject({ collected: 0, count: 0, status: 'idle' })
    expect(recLabel(stats('vi7'))).toBe('No payments yet')
  })
  it('totals collected, payments and the automatic reconciliation rate', () => {
    const t = vibanTotals(virtualIbans, transactions)
    expect([t.collected, t.payments, t.reconciled]).toEqual([23580, 7, 4])
    expect(Math.round(t.rate * 100)).toBe(57)
  })
  it('follows reconciliation done in Transactions', () => {
    const accepted = resolveException(transactions, 't11', 'accept')
    expect(stats('vi5', accepted).status).toBe('reconciled')
    expect(Math.round(vibanTotals(virtualIbans, accepted).rate * 100)).toBe(71)
    const rejected = resolveException(transactions, 't12', 'reject')
    expect(stats('vi3', rejected)).toMatchObject({ hasException: false, toReview: 1 })
  })
})

describe('creating a virtual IBAN', () => {
  it('validates name and customer', () => {
    expect(Object.keys(validateNewVirtualIban(EMPTY_VIBAN_FORM, virtualIbans)).sort()).toEqual(['customer', 'label'])
    expect(validateNewVirtualIban({ label: 'Spring promotion', kind: 'purpose', customer: '' }, virtualIbans)).toEqual({})
    expect(validateNewVirtualIban({ label: 'event tickets 2027', kind: 'purpose', customer: '' }, virtualIbans).label).toBe('A virtual IBAN named "event tickets 2027" already exists.')
    expect(validateNewVirtualIban({ label: 'x'.repeat(41), kind: 'purpose', customer: '' }, virtualIbans).label).toBe('Name must be 2 to 40 characters.')
  })
  it('creates the next virtual IBAN with a valid fictional IBAN', () => {
    const v = createVirtualIban({ label: ' Spring promotion ', kind: 'purpose', customer: 'ignored' }, virtualIbans)
    expect(v).toMatchObject({ id: 'vi8', label: 'Spring promotion', kind: 'purpose', createdAt: '2027-01-04' })
    expect(v.customer).toBeUndefined()
    expect(ibanError(v.iban)).toBeNull()
    expect(createVirtualIban({ label: 'Marino', kind: 'customer', customer: 'Marino S.p.A.' }, [...virtualIbans, v]).customer).toBe('Marino S.p.A.')
  })
  it('describes who a virtual IBAN is assigned to', () => {
    expect(assignedTo(virtualIbans[0])).toBe('Customer: Rossi Forniture S.n.c.')
    expect(assignedTo(virtualIbans[5])).toBe('Purpose')
  })
})
