import { cards } from './data/seed'
import { EMPTY_CARD_FORM, cardTitle, createCard, editLimit, maskedNumber, toggleFreeze, totals, usage, validateLimit, validateNewCard } from './cards'

const HOLDERS = ['Marco Esempio', 'Giulia Finto', 'Paolo Demo']

describe('usage and totals', () => {
  it('computes spend percentage and level', () => {
    expect(cards.map((c) => usage(c).pct)).toEqual([41, 95, 31, 0, 100])
    expect(cards.map((c) => usage(c).level)).toEqual(['ok', 'near', 'ok', 'ok', 'reached'])
    expect(usage(cards[0]).remaining).toBe(1759.5)
    expect(usage({ ...cards[0], spent: 4000 }).barPct).toBe(100)
  })
  it('sums spend and limits', () => {
    expect(totals(cards)).toEqual({ active: 4, frozen: 1, requested: 0, spent: 4942.9, limits: 8000, pct: 62 })
  })
  it('masks the number and titles by purpose or holder', () => {
    expect(maskedNumber(cards[0])).toBe('•••• •••• •••• 4821')
    expect(cardTitle(cards[2])).toBe('Travel and subscriptions')
    expect(cardTitle(cards[0])).toBe('Marco Esempio')
  })
})

describe('freeze and limits', () => {
  it('freezes and unfreezes', () => {
    expect(toggleFreeze(cards, 'c1')[0].status).toBe('frozen')
    expect(toggleFreeze(cards, 'c4')[3].status).toBe('active')
  })
  it('does not freeze a card that is only requested', () => {
    const req = createCard({ holder: 'Paolo Demo', kind: 'physical', label: '', limit: '500' }, cards)
    expect(toggleFreeze([req], req.id)[0].status).toBe('requested')
  })
  it('validates the limit', () => {
    expect(validateLimit('abc')).toBe('Enter the monthly limit in whole euros, for example 1500.')
    expect(validateLimit('12.5')).toMatch(/whole euros/)
    expect(validateLimit('10')).toBe('Limit must be between € 50 and € 10.000.')
    expect(validateLimit('20000')).toMatch(/between/)
    expect(validateLimit('1000', 1240.5)).toBe('Limit cannot be lower than what is already spent this month (€ 1.240,50).')
    expect(validateLimit('1500')).toBeUndefined()
  })
  it('edits the limit only when valid', () => {
    expect(editLimit(cards, 'c1', '4000')[0].limit).toBe(4000)
    expect(editLimit(cards, 'c1', '100')[0].limit).toBe(3000)
  })
})

describe('request a new card', () => {
  it('requires a holder and a valid limit', () => {
    expect(validateNewCard(EMPTY_CARD_FORM, HOLDERS)).toEqual({ holder: 'Choose a card holder.', limit: 'Enter the monthly limit in whole euros, for example 1500.' })
    expect(validateNewCard({ holder: 'Marco Esempio', kind: 'virtual', label: 'x'.repeat(41), limit: '800' }, HOLDERS)).toEqual({ label: 'Card name must be at most 40 characters.' })
  })
  it('issues a virtual card at once', () => {
    expect(createCard({ holder: 'Marco Esempio', kind: 'virtual', label: ' Ads ', limit: '800' }, cards))
      .toEqual({ id: 'c6', holder: 'Marco Esempio', label: 'Ads', kind: 'virtual', last4: '4666', expiry: '01/30', limit: 800, spent: 0, status: 'active' })
  })
  it('leaves a physical card requested, without a number', () => {
    const c = createCard({ holder: 'Paolo Demo', kind: 'physical', label: '', limit: '500' }, cards)
    expect(c).toMatchObject({ status: 'requested', limit: 500 })
    expect(c.last4).toBeUndefined()
    expect(maskedNumber(c)).toBe('Number assigned on delivery')
  })
})
