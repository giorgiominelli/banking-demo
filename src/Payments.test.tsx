import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from './App'

const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

function openPayments() {
  render(<App />)
  click('Payments')
}
function openTab(name: string) { fireEvent.click(screen.getByRole('tab', { name })) }

describe('Payments view', () => {
  it('shows the available balance and the three flows', () => {
    openPayments()
    expect(screen.getByRole('heading', { name: 'Payments' })).toBeInTheDocument()
    expect(screen.getByTestId('available-balance')).toHaveTextContent('€ 43.437,95')
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Bank transfer', 'F24', 'PagoPA'])
  })

  describe('SEPA / instant transfer', () => {
    it('labels the optional reference field "Payment reference" with the 140-character limit', () => {
      openPayments()
      expect(screen.getByLabelText('Payment reference')).toBeInTheDocument()
      expect(screen.queryByLabelText('Causale')).not.toBeInTheDocument()
      expect(screen.getByText('Optional, up to 140 characters.')).toBeInTheDocument()
      change('Payment reference', 'x'.repeat(141))
      click('Review transfer')
      expect(screen.getByText('Payment reference must be 140 characters or fewer.')).toBeInTheDocument()
    })

    it('shows validation errors for an empty form', () => {
      openPayments()
      click('Review transfer')
      expect(screen.getByText('Beneficiary name is required.')).toBeInTheDocument()
      expect(screen.getByText('IBAN is required.')).toBeInTheDocument()
      expect(screen.getByText('Enter a valid amount, e.g. 120.50.')).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'Confirm transfer' })).not.toBeInTheDocument()
    })

    it('rejects a bad IBAN checksum, an unsupported country, and insufficient balance', () => {
      openPayments()
      click('Fill sample data')
      change('IBAN', 'IT23Y9999900000000000012345')
      click('Review transfer')
      expect(screen.getByText('IBAN check digits are invalid.')).toBeInTheDocument()
      change('IBAN', 'XX22Y9999900000000000012345')
      click('Review transfer')
      expect(screen.getByText(/not supported in this demo/)).toBeInTheDocument()
      change('IBAN', 'DE97 9999 9999 0000 0123 45')
      change('Amount (EUR)', '99999')
      click('Review transfer')
      expect(screen.getByText('Insufficient balance (available € 43.437,95).')).toBeInTheDocument()
      fireEvent.click(screen.getByLabelText('Instant (SEPA)'))
      change('Amount (EUR)', '100000.50')
      click('Review transfer')
      expect(screen.getByText(/Instant transfers are limited to/)).toBeInTheDocument()
    })

    it('goes form → confirmation → receipt and the payment appears in Transactions', () => {
      openPayments()
      click('Fill sample data')
      click('Review transfer')
      expect(screen.getByRole('heading', { name: 'Confirm transfer' })).toBeInTheDocument()
      expect(screen.getByText('IT22 Y999 9900 0000 0000 0012 345')).toBeInTheDocument()

      click('Back')
      expect(screen.getByLabelText('Beneficiary name')).toHaveValue('Studio Associato Demo')
      click('Review transfer')
      click('Confirm and send')

      expect(screen.getByRole('heading', { name: /SEPA transfer sent/ })).toBeInTheDocument()
      expect(screen.getByText('SEPA-20270104-0001', { selector: 'dd' })).toBeInTheDocument()
      expect(screen.getByText('Executed (demo)')).toBeInTheDocument()

      click('View in Transactions')
      expect(screen.getByRole('heading', { name: 'Transactions' })).toBeInTheDocument()
      expect(screen.getByRole('searchbox')).toHaveValue('SEPA-20270104-0001')
      const rows = within(screen.getByRole('table', { name: 'Transactions' })).getAllByRole('row').slice(1)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toHaveTextContent('SEPA transfer – Consulting invoice 2026/45')
      expect(rows[0]).toHaveTextContent('Studio Associato Demo')
      expect(rows[0]).toHaveTextContent('To reconcile')
      expect(rows[0]).toHaveTextContent('-€ 250,00')
      expect(rows[0]).toHaveTextContent('Ref. SEPA-20270104-0001')
    })

    it('updates the balance on Home and numbers references sequentially', () => {
      openPayments()
      click('Fill sample data'); click('Review transfer'); click('Confirm and send')
      click('New payment')
      click('Fill sample data'); click('Review transfer'); click('Confirm and send')
      expect(screen.getByText('SEPA-20270104-0002', { selector: 'dd' })).toBeInTheDocument()
      click('Home')
      expect(screen.getByTestId('balance')).toHaveTextContent('€ 42.937,95')
    })
  })

  describe('F24', () => {
    const addRow = (section: string) => fireEvent.click(screen.getByRole('button', { name: `Add row, ${section}` }))
    const checkbox = (label: string) => fireEvent.click(screen.getByLabelText(label))

    it('is a guided form with a pre-filled contribuente, a payment date and the five sections', () => {
      openPayments(); openTab('F24')
      expect(screen.getByLabelText('Name or company name')).toHaveValue('Officina Verde S.r.l.')
      expect(screen.getByLabelText('Tax code (codice fiscale)')).toHaveValue('00000000000')
      expect(screen.getByLabelText('Fiscal domicile (domicilio fiscale)')).toHaveValue('Via delle Industrie 12, 06132 Perugia (PG)')
      expect(screen.getByLabelText('Co-obligated party tax code (optional)')).toHaveValue('')
      expect(screen.getByLabelText('Identification code (optional)')).toHaveValue('')
      expect(screen.getByLabelText('Payment date (data di versamento)')).toHaveValue('2027-01-04')
      expect(screen.getByText(/Demo cut-off: orders confirmed before 16:30/)).toBeInTheDocument()
      expect(screen.getAllByRole('group').map((g) => g.querySelector('legend')?.textContent).filter(Boolean)).toEqual([
        'Contribuente', 'Data di versamento', 'Sezione Erario', 'Sezione INPS', 'Sezione Regioni',
        'Sezione IMU e altri tributi locali', 'Sezione Altri enti previdenziali e assicurativi (INAIL)',
      ])
      // only Erario starts with an (empty) row; the other sections are empty until used
      expect(screen.getByLabelText('Codice tributo, Erario row 1')).toBeInTheDocument()
      expect(screen.queryByLabelText('Codice sede, INPS row 1')).not.toBeInTheDocument()
      expect(screen.getAllByText('No rows. Leave this section empty if it is not used.')).toHaveLength(4)
    })

    it('breaks the payment down by section and computes totals and the saldo live', () => {
      openPayments(); openTab('F24')
      click('Fill sample data')
      expect(screen.getByTestId('f24-erario-debit')).toHaveTextContent('€ 3.336,50')
      expect(screen.getByTestId('f24-erario-credit')).toHaveTextContent('€ 100,00')
      expect(screen.getByTestId('f24-erario-saldo')).toHaveTextContent('€ 3.236,50')
      expect(screen.getByTestId('f24-inps-debit')).toHaveTextContent('€ 1.480,20')
      expect(screen.getByTestId('f24-regioni-debit')).toHaveTextContent('€ 620,00')
      expect(screen.getByTestId('f24-imu-debit')).toHaveTextContent('€ 0,00')
      expect(screen.getByTestId('f24-debit')).toHaveTextContent('€ 5.436,70')
      expect(screen.getByTestId('f24-credit')).toHaveTextContent('€ 100,00')
      expect(screen.getByTestId('f24-saldo')).toHaveTextContent('€ 5.336,70')
      expect(screen.getByText('IVA – versamento mensile, dicembre', { selector: '.muted' })).toBeInTheDocument() // the picker list repeats it in an <option>
      expect(screen.getByText('IRAP – saldo', { selector: '.muted' })).toBeInTheDocument()
      change('Importo a debito, Erario row 1', '1000.00')
      expect(screen.getByTestId('f24-saldo')).toHaveTextContent('€ 4.476,70')
      expect(screen.getByTestId('f24-erario-debit')).toHaveTextContent('€ 2.476,50')
    })

    it('offers a searchable picker of codici tributo per section', () => {
      openPayments(); openTab('F24')
      const input = screen.getByLabelText('Codice tributo, Erario row 1')
      const list = document.getElementById(input.getAttribute('list') ?? '')
      expect(list?.querySelectorAll('option')).toHaveLength(11)
      expect(list?.querySelector('option[value="6099"]')).toHaveTextContent('IVA – saldo annuale')
      addRow('IMU')
      expect(document.getElementById(screen.getByLabelText('Codice tributo, IMU row 1').getAttribute('list') ?? '')?.querySelectorAll('option')).toHaveLength(5)
    })

    it('supports adding and removing rows in every section', () => {
      openPayments(); openTab('F24')
      for (const s of ['Erario', 'INPS', 'Regioni', 'IMU', 'INAIL']) addRow(s)
      expect(screen.getByLabelText('Codice tributo, Erario row 2')).toBeInTheDocument()
      expect(screen.getByLabelText('Causale contributo, INPS row 1')).toBeInTheDocument()
      expect(screen.getByLabelText('Codice regione, Regioni row 1')).toBeInTheDocument()
      expect(screen.getByLabelText('Numero immobili, IMU row 1')).toBeInTheDocument()
      expect(screen.getByLabelText('Posizione assicurativa, INAIL row 1')).toBeInTheDocument()
      click('Remove Erario row 2')
      expect(screen.queryByLabelText('Codice tributo, Erario row 2')).not.toBeInTheDocument()
      click('Remove IMU row 1')
      expect(screen.queryByLabelText('Numero immobili, IMU row 1')).not.toBeInTheDocument()
    })

    it('shows inline errors for the contribuente, the date and the fields of the sections in use', () => {
      openPayments(); openTab('F24')
      click('Review F24')
      expect(screen.getByText('Fill in at least one row in one of the sections.')).toBeInTheDocument()

      change('Name or company name', '')
      change('Tax code (codice fiscale)', 'abc')
      change('Co-obligated party tax code (optional)', '12345678901')
      change('Payment date (data di versamento)', '2027-01-03')
      change('Codice tributo, Erario row 1', '9999')
      change('Anno di riferimento, Erario row 1', '2030')
      change('Importo a credito, Erario row 1', '50')
      addRow('INPS'); addRow('IMU'); addRow('INAIL')
      change('Codice sede, INPS row 1', '58'); change('Periodo da, INPS row 1', '12/2026'); change('Periodo a, INPS row 1', '11/2026')
      change('Codice ente / comune, IMU row 1', 'G4'); checkbox('Acconto, IMU row 1'); checkbox('Saldo, IMU row 1')
      change('Codice sede, INAIL row 1', '12')
      click('Review F24')
      for (const msg of [
        'Name or company name is required.', 'Tax code: 11 digits, or 16 characters for an individual.', 'Add the identification code of the co-obligated party.',
        'The payment date cannot be in the past.', 'Unknown codice tributo (not in the demo catalogue).', 'Anno di riferimento: a year between 2015 and 2027.',
        'Codice sede: 4 digits.', 'Periodo a must not be before periodo da.', 'Codice ente: one letter and 3 digits, e.g. G478.', 'Choose either acconto or saldo, not both.',
        'Codice sede: 5 digits.', 'Posizione assicurativa is required.', 'Causale is required.',
      ]) expect(screen.getAllByText(msg).length).toBeGreaterThan(0)
      expect(screen.queryByRole('heading', { name: 'Confirm F24 payment' })).not.toBeInTheDocument()
    })

    it('blocks a negative saldo and explains the zero saldo case', () => {
      openPayments(); openTab('F24')
      change('Codice tributo, Erario row 1', '6099'); change('Anno di riferimento, Erario row 1', '2026'); change('Importo a credito, Erario row 1', '50')
      expect(screen.getByRole('status')).toHaveTextContent(/Credits exceed debits/)
      click('Review F24')
      expect(screen.getByText('Credits exceed debits: the saldo finale cannot be negative (simplified demo rule, no refund is requested here).')).toBeInTheDocument()

      addRow('Erario')
      change('Codice tributo, Erario row 2', '1001'); change('Anno di riferimento, Erario row 2', '2026'); change('Importo a debito, Erario row 2', '50')
      expect(screen.getByTestId('f24-saldo')).toHaveTextContent('€ 0,00')
      expect(screen.getByText(/must still be filed, even though no money moves/)).toBeInTheDocument()
      click('Review F24')
      expect(screen.getByRole('heading', { name: 'Confirm F24 payment' })).toBeInTheDocument()
      expect(screen.getByText(/must still be filed/)).toBeInTheDocument()
      click('Confirm and file')
      expect(screen.getByRole('heading', { name: /F24 a saldo zero filed/ })).toBeInTheDocument()
      click('View in Transactions')
      const row = within(screen.getByRole('table', { name: 'Transactions' })).getAllByRole('row')[1]
      expect(row).toHaveTextContent('F24 (saldo zero) – 6099, 1001')
      expect(row).not.toHaveTextContent('-€')
    })

    it('warns, labelled as a simplified demo rule, about large credits in compensazione', () => {
      openPayments(); openTab('F24')
      change('Codice tributo, Erario row 1', '6099'); change('Anno di riferimento, Erario row 1', '2026'); change('Importo a credito, Erario row 1', '6000')
      expect(screen.getByRole('status')).toHaveTextContent(/above € 5\.000,00.*simplified demo threshold/)
    })

    it('shows a clean summary table per section in the review step, then issues the receipt and the movement', () => {
      openPayments(); openTab('F24')
      click('Fill sample data')
      click('Review F24')
      expect(screen.getByRole('heading', { name: 'Confirm F24 payment' })).toBeInTheDocument()
      const erario = screen.getByRole('table', { name: 'Sezione Erario, summary' })
      expect(within(erario).getAllByRole('row')).toHaveLength(5) // header + 4 rows
      expect(erario).toHaveTextContent('6012 – IVA – versamento mensile, dicembre')
      expect(screen.getByRole('table', { name: 'Sezione INPS, summary' })).toHaveTextContent('DM10')
      expect(screen.getByRole('table', { name: 'Sezione Regioni, summary' })).toHaveTextContent('3800 – IRAP – saldo')
      expect(screen.queryByRole('table', { name: /IMU/ })).not.toBeInTheDocument()
      expect(screen.getByText('Saldo finale', { selector: 'dt' })).toBeInTheDocument()
      click('Back')
      expect(screen.getByLabelText('Codice tributo, Erario row 1')).toHaveValue('6012')
      click('Review F24')
      click('Confirm and pay')
      expect(screen.getByRole('heading', { name: /F24 paid/ })).toBeInTheDocument()
      expect(screen.getByText('F24-20270104-0001', { selector: 'dd' })).toBeInTheDocument()
      click('View in Transactions')
      const row = within(screen.getByRole('table', { name: 'Transactions' })).getAllByRole('row')[1]
      expect(row).toHaveTextContent('F24 – 6012, 1001, 1040, 6099, DM10, 3800')
      expect(row).toHaveTextContent('Agenzia Entrate (demo)')
      expect(row).toHaveTextContent('-€ 5.336,70')
    })
  })

  describe('PagoPA', () => {
    it('recognises a known notice and validates its fields', () => {
      openPayments(); openTab('PagoPA')
      click('Review payment')
      expect(screen.getByText('Notice code must be 18 digits.')).toBeInTheDocument()
      expect(screen.getByText('Creditor tax code must be 11 digits.')).toBeInTheDocument()
      expect(screen.getByText('Enter a valid amount, e.g. 186.00.')).toBeInTheDocument()

      click('Fill sample data')
      expect(screen.getByText(/Notice found: Comune di Esempio/)).toBeInTheDocument()
      change('Amount (EUR)', '200')
      click('Review payment')
      expect(screen.getByText('Amount does not match the notice (€ 186,00 due).')).toBeInTheDocument()
      change('Amount (EUR)', '186.00')
      change('Creditor tax code', '99999999999')
      click('Review payment')
      expect(screen.getByText('Creditor tax code does not match this notice.')).toBeInTheDocument()
    })

    describe('three ways to fill in the notice', () => {
      type Win = { BarcodeDetector?: unknown }
      const stubCamera = (getUserMedia: unknown, detector?: unknown) => {
        Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
        if (detector) (window as unknown as Win).BarcodeDetector = detector
      }
      afterEach(() => {
        Reflect.deleteProperty(navigator, 'mediaDevices')
        delete (window as unknown as Win).BarcodeDetector
      })

      it('offers manual entry, QR scan and PDF upload, with manual entry as the default', () => {
        openPayments(); openTab('PagoPA')
        const group = screen.getByRole('group', { name: 'How to fill in the notice' })
        expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['Enter manually', 'Scan QR code', 'Upload PDF notice'])
        expect(within(group).getByRole('button', { name: 'Enter manually' })).toHaveAttribute('aria-pressed', 'true')
        expect(screen.getByLabelText('Notice code')).toBeInTheDocument()
      })

      it('explains that scanning is unavailable and falls back to sample QR data that is reviewed before payment', () => {
        openPayments(); openTab('PagoPA')
        click('Scan QR code')
        expect(screen.getByRole('alert')).toHaveTextContent(/cannot open the camera/)
        click('Use sample QR data')
        expect(screen.getByRole('status')).toHaveTextContent(/sample QR data \(demo: synthetic values\)/)
        expect(screen.getByLabelText('Notice code')).toHaveValue('3010 0000 0000 0000 03')
        expect(screen.getByLabelText('Creditor tax code')).toHaveValue('99999999902')
        expect(screen.getByLabelText('Amount (EUR)')).toHaveValue('96.40')
        expect(screen.queryByRole('heading', { name: 'Confirm PagoPA payment' })).not.toBeInTheDocument()
        click('Review payment')
        expect(screen.getByRole('heading', { name: 'Confirm PagoPA payment' })).toBeInTheDocument()
      })

      it('says so when the browser cannot read QR codes', () => {
        stubCamera(() => Promise.resolve({}))
        openPayments(); openTab('PagoPA')
        click('Scan QR code')
        expect(screen.getByRole('alert')).toHaveTextContent(/BarcodeDetector is not available/)
        expect(screen.getByRole('button', { name: 'Use sample QR data' })).toBeInTheDocument()
      })

      it('shows a clear message when camera permission is denied', async () => {
        stubCamera(() => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })), class { detect() { return Promise.resolve([]) } })
        openPayments(); openTab('PagoPA')
        click('Scan QR code')
        expect(await screen.findByText(/Camera access was denied/)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Use sample QR data' })).toBeInTheDocument()
      })

      it('pre-fills the form from a scanned QR code and ignores codes that are not PagoPA', async () => {
        const stop = vi.fn()
        const stream = { getTracks: () => [{ stop }] }
        const codes = ['https://example.org', 'PAGOPA|002|301000000000000002|99999999901|18600']
        const detect = vi.fn(() => Promise.resolve(codes.length > 0 ? [{ rawValue: codes.shift() as string }] : []))
        stubCamera(() => Promise.resolve(stream), class { detect = detect })
        openPayments(); openTab('PagoPA')
        click('Scan QR code')
        expect(await screen.findByText('This QR code is not a PagoPA notice.', undefined, { timeout: 3000 })).toBeInTheDocument()
        await waitFor(() => expect(screen.getByLabelText('Notice code')).toHaveValue('3010 0000 0000 0000 02'), { timeout: 3000 })
        expect(screen.getByRole('status')).toHaveTextContent(/scanned QR code \(demo\)/)
        expect(screen.getByLabelText('Amount (EUR)')).toHaveValue('186.00')
        expect(stop).toHaveBeenCalled() // the camera is released once the code is accepted
      }, 15000) // two polling waits of up to 3 s each: the default 5 s test timeout is too tight on a loaded machine

      it('rejects a file that is not a PDF and keeps the form empty', () => {
        openPayments(); openTab('PagoPA')
        click('Upload PDF notice')
        expect(screen.getByText(/never uploaded anywhere/)).toBeInTheDocument()
        fireEvent.change(screen.getByLabelText('PDF notice file'), { target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] } })
        expect(screen.getByRole('alert')).toHaveTextContent('That file is not a PDF.')
        click('Enter manually')
        expect(screen.getByLabelText('Notice code')).toHaveValue('')
      })

      it('simulates reading a PDF notice, labels it as a demo extraction and lets the user edit before paying', () => {
        openPayments(); openTab('PagoPA')
        click('Upload PDF notice')
        fireEvent.change(screen.getByLabelText('PDF notice file'), { target: { files: [new File(['%PDF-1.4'], 'avviso.pdf', { type: 'application/pdf' })] } })
        expect(screen.getByRole('status')).toHaveTextContent(/Demo extraction: nothing was actually read from your file/)
        expect(screen.getByLabelText('Notice code')).toHaveValue('3010 0000 0000 0000 02')
        change('Amount (EUR)', '200')
        click('Review payment')
        expect(screen.getByText('Amount does not match the notice (€ 186,00 due).')).toBeInTheDocument() // validation is unchanged
        change('Amount (EUR)', '186.00')
        click('Review payment')
        expect(screen.getByRole('heading', { name: 'Confirm PagoPA payment' })).toBeInTheDocument()
      })
    })

    it('goes form → confirmation → receipt and appears in Transactions', () => {
      openPayments(); openTab('PagoPA')
      click('Fill sample data')
      click('Review payment')
      expect(screen.getByRole('heading', { name: 'Confirm PagoPA payment' })).toBeInTheDocument()
      click('Confirm and pay')
      expect(screen.getByRole('heading', { name: /PagoPA notice paid/ })).toBeInTheDocument()
      expect(screen.getByText('PPA-20270104-0001', { selector: 'dd' })).toBeInTheDocument()
      click('View in Transactions')
      const row = within(screen.getByRole('table', { name: 'Transactions' })).getAllByRole('row')[1]
      expect(row).toHaveTextContent('PagoPA notice 301000000000000002')
      expect(row).toHaveTextContent('Comune di Esempio')
      expect(row).toHaveTextContent('-€ 186,00')
    })
  })
})
