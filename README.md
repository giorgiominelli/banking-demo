# Banking Demo

[![CI](https://github.com/giorgiominelli/banking-demo/actions/workflows/ci.yml/badge.svg)](https://github.com/giorgiominelli/banking-demo/actions/workflows/ci.yml)

A concept for a business account that speaks the language Italian small businesses actually work in: SDI e-invoices, F24 tax payments, PagoPA notices, and the monthly conversation with the *commercialista* (accountant).

It is a clickable demo, not a product. There is no backend, no real bank connection and no real data: the company ("Officina Verde S.r.l."), people, IBANs and cards are all invented, and every action that would touch the outside world is labelled as a mock.

**Live demo: https://giorgiominelli.github.io/banking-demo/demo.html**

- **Try it with zero setup:** open [`demo.html`](demo.html) in a browser. One file, works offline, no dependencies.
- **Run the React app:** `npm install`, then `npm run dev` (also `npm test`, `npm run build`).

Built by Giorgio Minelli, Senior Product Manager in fintech and embedded finance — https://www.linkedin.com/in/giorgio-minelli-09a270142/

![Banking Demo, Home: account card, mock assistant, balance chart and December summary](docs/screenshots/home.png)

*Home. Synthetic data throughout.*

## The problem

> This is a product thesis from my own reading of the market, not something I have validated with users.

An Italian SME does not run on "a bank account". It runs on a small set of obligations and counterparties:

- invoices travel through **SDI** (Sistema di Interscambio) and are only "done" when the money arrives;
- taxes are paid with **F24** forms, using *codici tributo* few owners know by heart;
- fees to the public administration come as **PagoPA** notices;
- the books live in an **accounting platform** run by the **commercialista**, who chases the owner every month for statements, invoices and receipts.

A business account that only shows a list of transfers leaves all of that work somewhere else. The owner keeps it as a secondary account, and the primary one is whichever tool the accountant needs to see. The bet of this demo: if the account understands SDI, F24, PagoPA and the accountant's workflow, it becomes the place where the work happens, and the place the money stays.

The Home assistant includes a small primary-account preview. It simulates connecting the old account through AIS, scanning it for dependencies such as payroll, future F24 payments, POS settlements, direct debits and SDI invoices, and turning them into a switching checklist with explicit blockers. The AIS connection and scan are mocks, not a real integration or a validated switching service.

## What the demo shows

Eleven sections, all real views over the same synthetic data. On phones (below 768px) a top bar with the brand and a menu button opens the same sidebar as a slide-in drawer (closes on selection, backdrop, Escape or its close button); the layout is single-column, tables scroll inside their card, F24 rows stack into labelled cards and controls are at least 44px tall. The desktop layout is unchanged. The "today" of the demo is fixed to Monday 4 January 2027, so every date, overdue count and forecast is reproducible.

| Section | What it shows | The idea behind it |
|---|---|---|
| **Home** | Account card (balance with hide toggle, December change, IBAN with copy), a mock assistant ("What do you want to do today?") with three shortcuts and a mock primary-account flow that simulates an AIS connection, a dependency scan and a switching checklist (a product-thinking preview: no bank is contacted, no credentials are asked, nothing is actually moved), balance chart, December summary, recent movements. | Start from what the owner does most: check the balance, jump to a task. The assistant is a scripted mock; no AI service is called. |
| **Transactions** | 17 movements with search and filters, reconciliation status, and an exceptions panel with suggested matches to accept or reject. | Reconciliation is a first-class workflow, not a column. Uncertain matches go to a short list instead of hiding in the data. |
| **Payments** | Bank transfer (standard or instant SEPA). **F24** is a guided form that mirrors the F24 ordinario sections (Contribuente, Erario, INPS, Regioni, IMU e altri tributi locali, Altri enti/INAIL): a searchable codici tributo picker, debit and credit (compensazione) per row, section totals, a live saldo finale that handles the zero-balance case (an F24 a saldo zero must still be filed), and a review step before confirming. **PagoPA** notices can be filled manually, by scanning the QR code, or by uploading the PDF notice (processed locally in the browser, the extraction is a labelled demo, and the data is always reviewed before payment). Each flow validates (IBAN checksum, balance, instant limit, codici tributo, notice code and amount), asks for confirmation, and issues a receipt. | The tax and public-administration flows get the same care as a bank transfer. A payment creates a movement "to reconcile" with a unique reference. |
| **Cards** | Team debit cards (physical and virtual): holder, masked number, monthly limit, spend bar, freeze, edit limit, request a new card. | Delegate spending without sharing the main account. |
| **Virtual IBANs** | One IBAN per customer or purpose, with collected totals and reconciliation status; create new ones. | Incoming money identifies itself, so matching it to an invoice is easy. |
| **Invoices** | 25 invoices, issued and received, with SDI status, net/VAT detail and the linked bank movement. | Payment status (paid, partially paid, overdue) is **derived** from bank movements, never typed in. |
| **Income** | Receivables grouped as overdue, due soon, scheduled; 8-week expected inflow; totals per customer; mock reminders. | Answer "who owes me and when" from the invoices and the bank together. |
| **Expenses** | Supplier invoices, recurring costs and F24 deadlines by status; 8-week outflow; breakdown by category; mock "schedule payment". | Taxes appear next to supplier bills, because that is how they hit cash. |
| **Cash flow** | 13-week liquidity forecast, expected vs prudent scenario, lowest point. | Simple, explainable rules (the prudent case delays receivables by four weeks and drops overdue ones) rather than a model nobody can question. |
| **Accountant** | Read-only view for the accountant, a CSV package (movements, invoices, F24 receipts), and "concept" cards for accounting platforms. | Turn the monthly chase into one export. Integrations are shown as not connected, not faked. |
| **Settings** | Company profile, users and roles, connected accounts with consent state and reconnect, notifications, AML/KYB refresh status. | The regulatory housekeeping is visible and actionable instead of arriving as an email. |

![Banking Demo, Payments: the guided F24 form, filled with sample data, with contribuente, payment date and the start of the Erario section](docs/screenshots/payments-f24.png)

*Payments, F24 tab (sample data): contribuente pre-filled from the synthetic company profile, payment date with the demo cut-off note, and the start of the Erario section. INPS, Regioni, IMU and INAIL follow below with section totals and the saldo finale, and a review step shows one table per section before confirming.*

![Banking Demo, Invoices: receivables and payables, SDI status and payment status](docs/screenshots/invoices-sdi.png)

*Invoices: issued and received invoices with the SDI status next to the payment status derived from the bank movements.*

## Product trade-offs

- **English UI, Italian domain terms.** The interface is in English so the demo can be shown to a mixed audience. F24, SDI, PagoPA, *codici tributo* and *commercialista* stay in Italian because translating them would make the product less credible to its users. Amounts use the Italian format (`€ 43.437,95`).
- **Derived state over stored state.** Invoice payment status, receivables, payables, virtual IBAN totals and the forecast are computed from the movements. It is slower to build and avoids two screens ever disagreeing.
- **Mocks are labelled.** The primary-account preview marks each step as a mock, the assistant says it is a demo assistant when it does not understand a request, and reminders, scheduled payments, reconnect and "request refresh" say they are demos. A demo that pretends to be real teaches the wrong lessons.
- **Status is never colour alone.** Statuses carry text and an icon, charts have table views for screen readers, there is a visible keyboard focus and a skip link.
- **A fixed date.** A fixed "today" makes the demo repeatable and testable, at the cost of not feeling live.
- **Explainable beats clever.** The forecast and the reconciliation suggestions are rule-based on purpose. A model can come later, once there is real data to learn from and a way to explain it.
- **Illustrative, not authoritative.** F24 deadlines, codici tributo and KYB dates are examples. Nothing here is tax, legal or compliance advice.

## How it was built

I directed Claude Code through the product, one section at a time, with a fixed routine for every feature: write the request as a product brief, have it implemented in both the offline demo and the React app on the same synthetic data, have it tested, then review, commit and push.

- **Two implementations, kept aligned.** `demo.html` is a single, self-contained, offline file (inline CSS and JS, no network) that I can send to anyone. The React + TypeScript + Vite app in `src/` is the maintainable version.
- **One source of truth for data.** `src/data/seed.ts` holds all the synthetic data. The data blocks of `demo.html` are generated from it.
- **One stylesheet.** `src/styles.css` (design tokens for colour, spacing, radius and type) is embedded verbatim in `demo.html`. A test fails if the two ever drift apart.
- **Logic mirrored by hand.** Pure modules (`lib`, `invoices`, `payments`, `payables`, `receivables`, `forecast`, `settings`, `cards`…) are small and framework-free, which is what makes the hand-mirrored vanilla JS in `demo.html` tractable.
- **Verification, honestly.** On every push and pull request to `main`, GitHub Actions installs exactly what the lockfile pins (`npm ci`), runs the type check and the full vitest suite (unit and React component tests), and builds the app; the badge at the top shows the latest result. The mobile layout was checked in an emulated browser viewport at 390x844 and 360x740 (no page-level horizontal scroll, touch targets, every section reachable from the drawer), not on physical devices. The single-file `demo.html` is not covered by CI: I checked it in headless Chrome, section by section, with throwaway scripts that are not in the repo yet, and it is kept aligned with the React app by hand. The tests check behaviour against the synthetic data; they say nothing about real tax, banking or compliance correctness (see the notes below).

What I would do differently: generate `demo.html` from the React build (for example with a single-file Vite build) instead of mirroring the logic by hand. It halves the maintenance and removes the main risk of this setup.

## Metrics I would track

Proposed, not measured. They are tied to the thesis: the account becomes primary because the work happens in it.

- **Primary-account signal:** share of customers receiving their customer payments in the account (inbound volume, share of it through virtual IBANs); weekly active accounts.
- **Account switching:** AIS scan completion, dependencies moved, residual flow on the old account after 30/60/90 days, and the most frequent blockers.
- **Reconciliation:** auto-match rate; exceptions per 100 movements; median time to resolve an exception; share of invoices whose payment status needs no manual input.
- **Tax and public-administration payments:** F24 and PagoPA completion rate, validation errors by step, time to complete an F24.
- **Accountant loop:** accounts with an accountant invited; months closed using the export instead of a document request; accountant seats per account.
- **Cash visibility:** forecast usage; trend of days to collect (DSO) for active users; reminder-to-payment conversion.
- **Guardrails:** lapsed consents, overdue KYB items, rejected SDI invoices, support contacts per 100 active accounts.

## Roadmap

Ordered by the thesis (the accountant loop first), not by effort.

1. **Accounting integrations.** One real connector first, two-way: movements and receipts out, invoice and payment status back. Then accountant invitations and roles, replacing today's read-only view and CSV.
2. **CBI connectivity.** Bring balances and payments from the business's other banks next to the main account, through the Italian corporate banking interbank standard (CBI). Scope and requirements to be validated with the relevant teams.
3. **Bancomat Pay.** Accept payments at the counter and online, with the same self-identifying references used by virtual IBANs, so they reconcile on arrival.
4. **AML/KYB refresh.** Turn today's status view into a guided flow: risk-based cadence, reminders before the due date, document upload, clear state while a refresh is under review.
5. **Hardening what is mocked.** Real SDI intermediary integration, the full codici tributo catalogue and F24 file generation, PagoPA verification against the real service, dual authorisation for payments.

## Notes

- All names, IBANs, card numbers and amounts are synthetic. Italian services and schemes (SDI, F24, PagoPA, CBI, Bancomat Pay) are named only to describe the domain; there is no affiliation with their owners and no third-party logos or assets are used.
- Built with AI assistance (Claude Code), directed and reviewed by the author. Written in English.
