import { SUGGESTIONS, interpret } from './assistant'

describe('mock assistant', () => {
  it('maps each suggestion to its section', () => {
    expect(SUGGESTIONS.map((s) => [interpret(s).section, interpret(s).flow])).toEqual([
      ['Payments', 'transfer'], ['Payments', 'f24'], ['Payments', 'pagopa'],
    ])
  })
  it('still understands a typed request for a new card, although it is no longer a suggestion', () => {
    expect(SUGGESTIONS).not.toContain('Request a new card')
    expect(interpret('I need a new card').section).toBe('Cards')
  })
  it('understands free text, including Italian terms', () => {
    expect(interpret('I need to pay an avviso').flow).toBe('pagopa')
    expect(interpret('devo fare un bonifico').flow).toBe('transfer')
    expect(interpret('show my invoices').section).toBe('Invoices (SDI)')
    expect(interpret('create a virtual IBAN').section).toBe('Virtual IBANs')
    expect(interpret('forecast for next weeks').section).toBe('Cash flow')
    expect(interpret('send the csv to my commercialista').section).toBe('Accountant')
  })
  it('stays put and says so when it does not understand', () => {
    const r = interpret('what is the weather')
    expect(r.section).toBeUndefined()
    expect(r.reply).toContain('didn’t understand “what is the weather”')
  })
  it('asks for a request when the message is empty', () => {
    expect(interpret('   ')).toEqual({ reply: 'Type a request first, or pick one of the suggestions.' })
  })
  it('shortens a very long message in the reply', () => {
    expect(interpret('x'.repeat(100)).reply).toContain(`${'x'.repeat(40)}…`)
  })
})
