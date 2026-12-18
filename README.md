# [Nazwa sklepu]: handmade hats and scarves

Mum knits by hand. Sister draws by hand. Son built the website.

A small, calm website for mum's hand-knitted hats and scarves. Buying happens on
**Vinted** (every "Kup na Vinted" button opens the exact listing), custom orders
start with a message, and mum adds products herself from her phone in a private
panel at `/admin`.

- **Stack:** Next.js 16 (App Router, Cache Components, TypeScript strict), Tailwind CSS v4 as a utility layer over a CSS-variable design system, Supabase (Postgres, Auth, Storage, Row Level Security), Zod, Motion.
- **Language:** Polish UI (`<html lang="pl">`).
- **No payments, no client accounts, no cookies for visitors, no analytics.**

---

## 1. Run it locally

```bash
npm install
npm run dev          # http://localhost:3000
```

With no `.env.local` the site runs in **demo mode**:

- the homepage shows example products, each value labelled **"przykład"**;
- the page is `noindex` so examples are never indexed as real offers;
- `/admin` shows a Polish setup message instead of a login form.

That lets you review the design before connecting the database.

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (regenerates the asset manifest first) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (Vitest): price parsing, validation, upload checks, JSON-LD escaping |
| `npm run assets` | Rescan `public/assets` for real drawings and photos |
| `bash supabase/tests/run-rls-tests.sh` | Row Level Security tests against a throwaway local Postgres |

## 2. Environment variables

Copy `.env.example` to `.env.local`:

| Variable | Where from | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | your domain, e.g. `https://example.pl` | canonical URLs, sitemap, OG, password-reset links |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API (anon / publishable key) | public by design; RLS protects the data |
| `RESEND_API_KEY` | resend.com → API Keys ("Sending access" only) | **server-only**; for the custom-order form |
| `INQUIRY_TO_EMAIL` | mum's mailbox | **server-only**; where order inquiries arrive |
| `INQUIRY_FROM_EMAIL` | a sender on a domain verified in Resend, e.g. `Strona <zamowienia@twoja-domena.pl>` | **server-only** |

### The custom-order form ("Napisz w sprawie zamówienia")

The visitor picks type / colour / size, writes a message and leaves an **e-mail or a phone number**.
A server action (`src/app/_actions/inquiry.ts`) validates everything again with Zod, drops
honeypot submissions, throttles per IP (best effort, in memory), and sends **one plain-text
e-mail** to `INQUIRY_TO_EMAIL` through Resend's API, with Reply-To set to the visitor's e-mail
(so mum just presses "Odpowiedz"). Nothing is stored in a database. The subject is built only
from fixed values (type list, swatch names), so visitor text can never reach a mail header.

Setup: create a Resend account, verify your domain (DNS records), create an API key with
sending access, add the three variables in Vercel, redeploy. Until all three exist the form
validates and then says that sending is not switched on yet; it never pretends to send.
Update the `[…]` placeholders about Resend in `/polityka-prywatnosci` (region, DPA).

There is **no service role key**. The app never needs one, so it can never leak.
`.env*` files are git-ignored (except `.env.example`).

## 3. Supabase: database, storage, admin accounts

Full step-by-step: **[docs/supabase-setup.md](docs/supabase-setup.md)**. Short version:

1. Create a Supabase project (EU region).
2. Run `supabase/migrations/20261218000000_init.sql` in the SQL editor. It creates
   `products`, `product_images`, `admins`, `is_admin()`, RLS policies, and the
   `product-images` storage bucket with its policies.
3. **Authentication → Sign In / Providers:** turn **off** "Allow new users to sign up".
4. **Authentication → Users → Add user:** create mum's and Antoni's accounts
   (auto-confirm), with strong passwords of 12+ characters.
5. Make both of them admins (`supabase/seed-admins.sql`):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email in ('mama@example.pl', 'antoni@example.pl');
   ```
6. **Authentication → URL Configuration:** Site URL = your domain; add
   `https://your-domain/auth/confirm` to Redirect URLs. Change the *Reset password*
   email template as described in the setup doc.
7. Add the env vars (locally and on Vercel) and redeploy.

### Data model

`products`: `id, name, slug, type (hat|scarf|set), price_pln numeric(10,2), vinted_url, status (available|custom|sold|hidden), status_before_hidden, yarn, size, hours, colour, description, sort_order, sold_at, created_at, updated_at`

`product_images`: `id, product_id, storage_path, alt_text, sort_order` (max 3 per product)

`admins`: `user_id`. Only users listed here can write anything.

Money is handled as integer **grosze** in the app and stored as `numeric(10,2)`.
It is never a float. Mum can type `149`, `149,50` or `149.50`.

### Security model (summary)

- The **browser never talks to Supabase**. All admin reads/writes/uploads go through
  server actions and route handlers, with the session in **httpOnly cookies**.
- **Row Level Security** is the real guard. The public (anon key) can read only
  non-hidden products and their images, and can write nothing. Writes need a user
  listed in `admins` (`is_admin()`), so even an accidental sign-up could not edit anything.
- Every admin page, server action and upload handler re-checks `requireAdmin()`.
  Hiding buttons in the UI is not treated as security.
- Uploads: re-encoded in the browser (strips EXIF/GPS), then checked on the server
  (size ≤ 5 MB, MIME **and** magic bytes, random UUID file name). The bucket only
  accepts JPEG/PNG/WebP up to 5 MB, and its policies allow writes only for admins
  under `products/`.
- No raw HTML anywhere. Product text is rendered as text, and JSON-LD is escaped.
- Order form: server-side Zod validation (strict object, length caps, control characters
  stripped), honeypot, per-IP throttle, plain-text e-mail only, Resend key server-only.
- Login: Supabase Auth rate limits, a best-effort server throttle, and generic error
  messages (no account enumeration on login or password reset).

## 4. Replacing placeholders with the real logo, drawings and photos

Everything that is not final yet renders as an **intentional placeholder** in its
final size: a dashed hand-drawn frame with a Polish label like
*"miejsce na zdjęcie: ręce przy drutach"* or *"rysunek siostry: logo"*.

**To replace one, drop the file at the right path and rebuild.** `npm run dev` and
`npm run build` rescan `public/assets` automatically. No code changes are needed.

| Path | What | Placeholder until then |
| --- | --- | --- |
| `public/assets/sister/logo.svg` | logo | dashed circle + shop name |
| `public/assets/sister/hat-line.svg` | hero hat (one continuous line) | **temporary** hat drawn in code (`HatLine.tsx`) |
| `public/assets/sister/sold-stamp.svg` | SPRZEDANE stamp | brown stamp drawn in code |
| `public/assets/sister/stitch-divider.svg` | section divider | running stitch in code |
| `public/assets/sister/icons/{hat,scarf,yarn,parcel}.svg` | icons | line icons in code |
| `public/assets/sister/character/` | v1.1 sliding character | nothing (not built in v1) |
| `public/assets/photos/hero-hands.jpg` | **F1** hero | photo placeholder |
| `public/assets/photos/mum-at-table.jpg` | **F2** O mnie | photo placeholder |
| (admin upload) | **F3** product photos | photo placeholder |
| `public/assets/photos/yarn-colours.jpg` | **F4** Na zamówienie | photo placeholder |
| `public/assets/photos/yarn-closeup.jpg` | **F5** Włóczka i pielęgnacja | photo placeholder |
| `public/assets/photos/parcel.jpg` | **F6** Jak kupić | photo placeholder |
| (admin upload, set products) | **F7** set photo | photo placeholder |
| later | **F8** optional hero video | n/a |
| `public/assets/photos/og-image.jpg` | social share image (1200×630) | generated card at `/og` |
| `src/app/icon.svg` | favicon | dashed-circle placeholder; replace with the logo |

The folder READMEs (`public/assets/*/README.md`) explain the formats.
**hat-line.svg** must be stroke paths traced as one continuous line from brim to
pompom, so it can draw itself. Add `<circle id="loose-end" cx="…" cy="…" r="1"/>`
to mark where the page thread leaves the hat.

**Handwriting font:** small notes use **Kalam** as a stand-in. The brief asked for
Gaegu, but Gaegu has no Polish letters at all (ą ć ę ł ń ó ś ź ż are missing;
checked with fontTools). When sister's handwriting font exists (Calligraphr), swap the
`Kalam` import in `src/app/layout.tsx`. Every component uses `var(--font-hand)`.

## 5. Content still needed from mum (all marked "przykład" or "[…]" today)

Everything lives in **`src/config/site.ts`**, which is the one file to edit:

- [ ] Shop name (`shopName`, then `shopNameConfirmed: true`)
- [ ] Vinted profile URL, Instagram handle, e-mail (`contact`)
- [ ] Mailbox for order inquiries (`INQUIRY_TO_EMAIL`, see section 2)
- [ ] Hours per hat (`hoursPerHat`)
- [ ] Colours she can really make (`swatches`, set `example: false`)
- [ ] Real Vinted reviews, word for word (`reviews`; the section appears at 3+)
- [ ] Legal details (`legal`), plus the text in `/polityka-prywatnosci` and `/regulamin`
- [ ] FAQ answers with `[X]` (shipping days, size table, gift wrap, lead time)
- [ ] Her story in her own words (`src/components/site/MeetMum.tsx`)
- [ ] Yarn composition and care per yarn (`src/components/site/YarnCare.tsx`)
- [ ] Real products, added by mum in `/admin` (example products disappear automatically
      once Supabase is connected)

## 6. Deploying to Vercel

1. Push the repo to GitHub, then **Import Project** in Vercel (framework: Next.js).
2. Add the env vars for Production (and Preview if you want): the three Supabase/site ones,
   plus the three Resend ones for the order form.
3. Deploy. Then set the Supabase Site URL / redirect URL to the production domain.
4. Check: `/robots.txt` allows indexing only when Supabase is configured; `/admin`
   redirects to the login page; adding a product in `/admin` shows it on `/`
   immediately (cache tag `products` is invalidated on every change).

## 7. Licences

- **Fonts** (all SIL Open Font License 1.1, self-hosted via `next/font`, with no request to
  Google from visitors): Brygada 1918, Hanken Grotesk, Kalam.
- **Code drawings** (temporary hat, icons, stamp, yarn balls) were written for this
  project and will be replaced by sister's artwork.
- **Photos:** all final photos are mum's own. **Sister's artwork** is family artwork.
  Confirm her permission in writing (a short note is enough) before launch.
- No stock photos, no AI-generated images, no icon libraries on the public site.

## 8. Project map

```
src/
  app/                    routes (homepage, legal pages, admin, auth, robots, sitemap, og)
  components/site/        public sections: Header, Hero, HatLine, ThreadLine, TrustStrip,
                          ProductSection/Grid/Tag, Lightbox, HowBuyingWorks, CustomOrder,
                          MeetMum, YarnCare, Reviews, FAQ, Footer, StickyMobileCta, StitchDivider
  components/ui/          PlaceholderImage, SisterAssetPlaceholder, Przyklad, SectionHeading
  components/art/         temporary code drawings (icons, stamp, yarn ball)
  components/admin/       mum's panel UI
  config/site.ts          ← the one config file
  lib/products.ts         ← the one public products data layer
  lib/demo-products.ts    example data for demo mode
  lib/admin/              admin auth guard, data access, validation
  proxy.ts                session refresh + /admin login redirect
supabase/                 migration, admin seed template, RLS tests
scripts/                  asset manifest generator
docs/                     Supabase setup
```
