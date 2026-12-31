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
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['SEPA / Instant transfer', 'F24', 'PagoPA notice'])
  })

  describe('SEPA / instant transfer', () => {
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
      fireEvent.click(screen.getByLabelText('Instant transfer'))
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
    it('breaks the payment down by codice tributo and computes the saldo live', () => {
      openPayments(); openTab('F24')
      click('Fill sample data')
      expect(screen.getByTestId('f24-debit')).toHaveTextContent('€ 960,00')
      expect(screen.getByTestId('f24-credit')).toHaveTextContent('€ 100,00')
      expect(screen.getByTestId('f24-saldo')).toHaveTextContent('€ 860,00')
      expect(screen.getByText('Ritenute su retribuzioni, pensioni e trasferte')).toBeInTheDocument()
      change('Importo a debito, row 1', '940.00')
      expect(screen.getByTestId('f24-saldo')).toHaveTextContent('€ 960,00')
    })

    it('supports adding and removing rows', () => {
      openPayments(); openTab('F24')
      expect(screen.getByRole('button', { name: 'Remove row 1' })).toBeDisabled()
      click('Add row')
      expect(screen.getByLabelText('Codice tributo, row 2')).toBeInTheDocument()
      click('Remove row 2')
      expect(screen.queryByLabelText('Codice tributo, row 2')).not.toBeInTheDocument()
    })

    it('shows per-row validation errors and a saldo error', () => {
      openPayments(); openTab('F24')
      click('Review F24')
      expect(screen.getByText('Codice tributo must be 4 digits.')).toBeInTheDocument()
      expect(screen.getByText('Use MM/YYYY or YYYY (2020–2026).')).toBeInTheDocument()
      expect(screen.getByText('Enter an importo a debito or a credito.')).toBeInTheDocument()

      change('Codice tributo, row 1', '9999')
      change('Periodo di riferimento, row 1', '2026')
      change('Importo a credito, row 1', '50')
      click('Review F24')
      expect(screen.getByText('Unknown codice tributo (not in the demo catalogue).')).toBeInTheDocument()

      change('Codice tributo, row 1', '6099')
      click('Review F24')
      expect(screen.getByText('Saldo must be greater than zero (credits cannot exceed debits).')).toBeInTheDocument()
    })

    it('goes form → confirmation → receipt and appears in Transactions', () => {
      openPayments(); openTab('F24')
      click('Fill sample data')
      click('Review F24')
      expect(screen.getByRole('heading', { name: 'Confirm F24 payment' })).toBeInTheDocument()
      expect(screen.getByText('Saldo da pagare')).toBeInTheDocument()
      click('Confirm and pay')
      expect(screen.getByRole('heading', { name: /F24 paid/ })).toBeInTheDocument()
      expect(screen.getByText('F24-20270104-0001', { selector: 'dd' })).toBeInTheDocument()
      click('View in Transactions')
      const row = within(screen.getByRole('table', { name: 'Transactions' })).getAllByRole('row')[1]
      expect(row).toHaveTextContent('F24 – 1001, 1040, 6099')
      expect(row).toHaveTextContent('Agenzia Entrate (demo)')
      expect(row).toHaveTextContent('-€ 860,00')
    })
  })

  describe('PagoPA notice', () => {
    it('recognises a known notice and validates its fields', () => {
      openPayments(); openTab('PagoPA notice')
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
        openPayments(); openTab('PagoPA notice')
        const group = screen.getByRole('group', { name: 'How to fill in the notice' })
        expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['Enter manually', 'Scan QR code', 'Upload PDF notice'])
        expect(within(group).getByRole('button', { name: 'Enter manually' })).toHaveAttribute('aria-pressed', 'true')
        expect(screen.getByLabelText('Notice code')).toBeInTheDocument()
      })

      it('explains that scanning is unavailable and falls back to sample QR data that is reviewed before payment', () => {
        openPayments(); openTab('PagoPA notice')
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
        openPayments(); openTab('PagoPA notice')
        click('Scan QR code')
        expect(screen.getByRole('alert')).toHaveTextContent(/BarcodeDetector is not available/)
        expect(screen.getByRole('button', { name: 'Use sample QR data' })).toBeInTheDocument()
      })

      it('shows a clear message when camera permission is denied', async () => {
        stubCamera(() => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })), class { detect() { return Promise.resolve([]) } })
        openPayments(); openTab('PagoPA notice')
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
        openPayments(); openTab('PagoPA notice')
        click('Scan QR code')
        expect(await screen.findByText('This QR code is not a PagoPA notice.', undefined, { timeout: 3000 })).toBeInTheDocument()
        await waitFor(() => expect(screen.getByLabelText('Notice code')).toHaveValue('3010 0000 0000 0000 02'), { timeout: 3000 })
        expect(screen.getByRole('status')).toHaveTextContent(/scanned QR code \(demo\)/)
        expect(screen.getByLabelText('Amount (EUR)')).toHaveValue('186.00')
        expect(stop).toHaveBeenCalled() // the camera is released once the code is accepted
      })

      it('rejects a file that is not a PDF and keeps the form empty', () => {
        openPayments(); openTab('PagoPA notice')
        click('Upload PDF notice')
        expect(screen.getByText(/never uploaded anywhere/)).toBeInTheDocument()
        fireEvent.change(screen.getByLabelText('PDF notice file'), { target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] } })
        expect(screen.getByRole('alert')).toHaveTextContent('That file is not a PDF.')
        click('Enter manually')
        expect(screen.getByLabelText('Notice code')).toHaveValue('')
      })

      it('simulates reading a PDF notice, labels it as a demo extraction and lets the user edit before paying', () => {
        openPayments(); openTab('PagoPA notice')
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
      openPayments(); openTab('PagoPA notice')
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
