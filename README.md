# Mortar: CRM for renovation contractors

A full-stack CRM for a small remodeling company. It covers the office work from the first call to the last payment: leads, quotes with an AI draft and e-signature, crew schedule, invoices with online payment, and a private portal for every client.

The demo runs a fictional company, **Harbor & Pine Renovations**, with live jobs, quotes waiting for a signature and an overdue invoice. Everything is restored every night.

**Live demo:** https://mortar-crm.vercel.app (pick a role on the sign-in page, no password)

## What it does

- **Jobs board**: six stages from *New lead* to *Paid & closed*. Drag a card to move it; on a phone there is a "Move to" menu. Cards show the value, dates, crew and what is stuck ("Invoice overdue", "Waiting for signature").
- **Quotes with an AI draft**: the scope ("tear out the tub surround in an 8x10 bathroom, new vanity and toilet") becomes quote lines. The model may only pick items from the company's own price book and set quantities; every price comes from the book. It also lists the assumptions it made and questions for the site visit. Without an API key, or if the model fails, a rule-based estimator reads sizes ("8x10", "620 sq ft", "110 linear ft") and counts ("6 recessed lights") instead.
- **Quote editor**: labor, materials and other, drag to reorder, add from the price book or as a custom line. Sales tax on materials only, as in most US states. Deposit percentage, validity date, notes.
- **Client portal**: one private link per client, no account needed. The client reads the quote, signs by typing their name, and the deposit invoice is created at once. Invoices are paid online. The portal also shows each job's progress.
- **Payments**: Stripe Checkout (test mode) and a signed webhook mark invoices paid. A completed job closes itself when it is fully paid. Without Stripe keys, a demo page simulates the payment; it never asks for card details.
- **Invoices**: deposit, progress and final invoices with suggested amounts from the quote; "mark paid" for checks; void; ageing of open invoices.
- **PDFs**: quotes (with the signature once signed) and invoices / receipts, drawn with pdf-lib.
- **Schedule**: a week view of crew by day, with a warning when someone is booked on two jobs. On a phone it becomes a list per day.
- **Dashboard**: money collected, open and overdue balances, quotes waiting, the six-month payment chart, a "needs attention" list and the activity feed.
- **Three roles**:
  - *Owner*: everything, including the price book.
  - *Office*: leads, quotes, invoices and the schedule.
  - *Crew*: only their own jobs, with no prices. They can start and finish a job and post site notes.

  Roles are checked on the server in every page, server action and PDF route.

## Stack

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL · Prisma 7 · Auth.js v5 · Stripe · Google Gemini · pdf-lib · Zod · Vitest

## Run it locally

```bash
npm install
cp .env.example .env          # set AUTH_SECRET; GEMINI_API_KEY and Stripe test keys are optional
npm run db:local              # Postgres on port 5436 (embedded, nothing to install), keep it running
npx prisma migrate dev        # in a second terminal
npm run db:seed               # writes the demo company
npm run dev
```

Open http://localhost:3000 and pick a role on the sign-in page.

## Checks

```bash
npm test          # money and tax, estimate builder, AI answer validation, roles, dates, PDFs
npm run lint
npm run build
```

## Notes

- Money is stored as integer cents and quantities as hundredths, so totals never drift.
- The AI's answer is validated before use: unknown item ids, duplicates and impossible quantities are dropped. The job description is treated as data, not instructions.
- The portal token is the only key to a client's portal, so every portal action checks that the quote or invoice belongs to that token's client. Login, AI drafts and portal actions are rate-limited.
- In demo mode the team accounts have no password and can only be used through the demo buttons. A real owner login is created from `OWNER_EMAIL` / `OWNER_PASSWORD`.
- Vercel Cron calls `/api/cron/reset-demo` every night (with `CRON_SECRET`) and writes the demo company again, with dates moved to the new day.

All company names, people, addresses and numbers are fictional.
