# CLAUDE.md: moja pjesma website

Mobile-first Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 site, all copy in natural Croatian
(with č, ć, ž, š, đ). Sells personalised songs (MP3, 15 €), an animated video add-on (MP4, +15 €) and same-day
express (+10 €).

## Hard rules
- **No payment gateway.** No Stripe or card checkout. Orders go to `POST /api/order`, which recomputes the price
  server-side, e-mails the owner via Resend (reply-to = customer) and a confirmation to the customer. Without
  `RESEND_API_KEY` it only logs to the console.
- **Prices, contact, payment details and samples live only in `src/config/site.ts`.** Never hard-code a price in a
  component; use `siteConfig.pricing` / `priceLines()` from `src/lib/order.ts`.
- **Honesty:** songs are made with AI music tools. Never write "bez AI", "100 % ljudski", or first-person claims
  about singing, recording or playing instruments. "Pišemo tekst", "slažemo pjesmu" is fine.
- Media is never loaded on first paint: posters are WebP; `<video>` is mounted only after a click and `<audio>`
  uses `preload="none"`.
- Touch targets ≥ 44px, `lang="hr"`, fonts loaded with the `latin-ext` subset.

## Layout
- `src/app/page.tsx`: homepage (Navbar, Hero, SampleShowcase, HowItWorks, OrderConfigurator, CtaSection, Footer).
- `src/components/LandingPage.tsx` + `src/config/landings.ts`: programmatic SEO pages; each slug has a thin
  `src/app/<slug>/page.tsx`.
- `src/app/api/order/route.ts`: validation (`validateOrder`), honeypot, in-memory rate limit, Resend.
- `src/lib/preselect.ts`: samples pre-fill the configurator through the `mp:preselect` window event.
- JSON-LD: Organization + Service in `layout.tsx`.
- The order form is one short step: only recipient, a few words and e-mail are required; the rest sits in an optional "Više detalja" panel. Keep it that short.

## Checks
Run `npx tsc --noEmit`, `npm run lint` and `npm run build` before finishing any change.
