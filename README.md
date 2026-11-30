# moja pjesma: web

Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 site for personalised Croatian songs and animated video cards.
No on-site payments: the order configurator e-mails the brief to the owner's Gmail (Resend), and the confirmation
screen shows the order ID, total and payment instructions.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (type-check + lint-free)
```

Without `RESEND_API_KEY` the order route logs every order to the terminal, so the form works locally right away.

## Where to edit things

| What | File |
| --- | --- |
| Brand, prices, delivery times, contact e-mail, social links | `src/config/site.ts` |
| Payment details (IBAN, KEKS Pay, Revolut) + show-on-confirm toggle | `src/config/site.ts` → `paymentDetails`, `showPaymentDetailsOnConfirm` |
| Samples (video/audio, posters, lyrics) | `src/config/site.ts` → `samples`, files in `public/samples/` |
| SEO landing pages (copy, keywords) | `src/config/landings.ts` + one `src/app/<slug>/page.tsx` per page |
| Order e-mail templates | `src/lib/email.ts` |

Payment rows with an empty value are hidden. While all of them are empty, the confirmation screen says
"Javit ćemo ti se na Gmail unutar 1 sata s detaljima za uplatu".

## Pages

`/` · `/poklon-za-rodendan` · `/video-pozivnice` · `/video-pozivnica-krstenje` · `/pitalica-za-kumstvo` ·
`/bozicna-video-cestitka` · `/izrada-jinglova` · `/privatnost` · `/sitemap.xml` · `/robots.txt` · `/opengraph-image`

To add a landing page: add an entry to `landings` in `src/config/landings.ts`, then create
`src/app/<slug>/page.tsx` like the existing ones. It appears in the footer and the sitemap automatically.

## Orders database and payment confirmation (Supabase)

1. Create a free project at supabase.com, open SQL Editor, paste `supabase/orders.sql` and run it.
2. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API, the secret key) and a random
   `ORDER_CONFIRM_SECRET` to `.env.local` and to Vercel.
3. Every order is saved with status `ceka_uplatu`. Your order e-mail shows the amount and order number to look for
   in Revolut, plus a **Potvrdi uplatu** button. It opens `/potvrda`, where one click sets the order to `placeno`
   and e-mails the customer that the payment arrived.

Without the Supabase variables, orders are only e-mailed (as before). See all orders in Supabase → Table Editor → `orders`.

## Admin board (`/admin`)

A YouTrack-style board of all orders with four columns: **Čeka uplatu → Plaćeno → U izradi → Isporučeno**.

1. Run `supabase/002_admin_board.sql` once in the Supabase SQL Editor (adds the new statuses and timestamps).
2. Set `ADMIN_PASSWORD` (8+ characters) in `.env.local` and in Vercel.
3. Open `/admin` and log in. New orders appear in "Čeka uplatu" (the board refreshes every minute).

Drag a card to another column, or open it and use the status buttons (easier on a phone). Every move is saved to
Supabase. Moving a card out of "Čeka uplatu" confirms the payment and e-mails the customer, the same as the
"Potvrdi uplatu" button in the order e-mail. Delivered orders disappear from the board after 7 days but stay in the database.

## Deploy (Vercel)

1. Push the repo and import it in Vercel.
2. Add the variables from `.env.example` (Resend, Supabase, `ORDER_CONFIRM_SECRET`, `NEXT_PUBLIC_SITE_URL`).
3. In Resend, verify your domain so customer confirmation e-mails are delivered too (the test sender
   `onboarding@resend.dev` only reaches your own address; owner notifications still work).
