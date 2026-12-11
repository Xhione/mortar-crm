# Upwork portfolio entry: Mortar

## Title
Mortar: CRM for Renovation Contractors (Next.js, Stripe, AI Quotes)

## Role
Full-stack developer: design, front end, back end, database, payments, AI

## Description (paste into Upwork)
Demo project for a fictional business. A CRM for a small remodeling company that runs the office side of the work, from the first call to the last payment.

- Jobs board with drag and drop: New lead → Estimating → Scheduled → In progress → Completed → Paid
- AI quote draft: the job description becomes quote lines from the company's own price book. The AI only picks items and quantities; prices always come from the book. Rule-based fallback when the AI is off.
- Client portal: the client reads the quote, signs online, and pays the deposit by card (Stripe)
- Deposit, progress and final invoices, with overdue tracking and PDF quotes and invoices
- Crew schedule by week with double-booking warnings, built for phones
- Three roles: owner, office and crew. Crew see only their own jobs and no prices. Every role is checked on the server.

Stack: Next.js 16, React 19, TypeScript, Tailwind CSS, PostgreSQL, Prisma, Auth.js, Stripe, Google Gemini, pdf-lib, Vitest.

## Skills to tag
Next.js · React · TypeScript · PostgreSQL · Prisma · Stripe · CRM · API Integration · AI Integration · Tailwind CSS

## Screenshots to take (1600×1200)
1. Cover: the dashboard (payments chart + "Needs attention")
2. Jobs board
3. Quote editor right after "Draft the quote" (AI notes visible)
4. Client portal: quote with the signature box
5. Crew view on a phone (My week)
6. Quote PDF

## Links
Live demo: https://mortar-crm.vercel.app
GitHub: https://github.com/Xhione/mortar-crm
