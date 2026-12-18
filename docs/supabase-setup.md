# Supabase setup (database, logins, photos)

This is a one-time setup, done by Antoni. It takes about 30 minutes. After it,
mum can log in at `/admin` ("Panel mamy") and add products from her phone.

Until the two environment variables in step 9 are set, the site runs in **demo
mode**: example products marked "przykład", and `/admin` only shows setup help.

Supabase's dashboard is in English; menu names below are as they appear there
(they move around a little between Supabase releases, so look nearby if a
button is not exactly where described). Polish names in quotes are what mum
sees on our site.

---

## 1. Create the project

1. Go to <https://supabase.com/dashboard> and sign in (GitHub login is fine).
2. **New project**.
   - Name: anything, e.g. `sklep-mamy`.
   - Database password: click **Generate a password** and save it in a password
     manager. The website never needs it.
   - **Region: an EU region**, e.g. *Central EU (Frankfurt)* or
     *Central EU (Warsaw)* if offered. Customers and mum are in Poland, and it
     keeps data in the EU (GDPR).
3. Wait until the project says it is ready.

## 2. Create the tables, security rules and photo bucket

The whole database lives in one file:
`supabase/migrations/20261218000000_init.sql`.

**Option A: SQL editor (easiest)**

1. Left menu → **SQL Editor** → **New query**.
2. Open the migration file, copy everything, paste, click **Run**.
3. It should finish with "Success. No rows returned". It is safe to run again.

**Option B: Supabase CLI**

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>   # ref is in Project Settings → General
npx supabase db push
```

What it creates:

| Thing | What it is |
| --- | --- |
| `public.products` | One row per hat/scarf/set. |
| `public.product_images` | Up to 3 photos per product (file paths, not files). |
| `public.admins` | Who may edit. Invisible through the API; edited only in the SQL editor. |
| `public.is_admin()` | "Is the person asking an admin?" Used by every security rule. |
| Bucket `product-images` | Public photo storage: 5 MB max, only JPEG/PNG/WebP. |
| Security rules (RLS) | Visitors read non-hidden products only; only admins write. |

Check it worked: **Table Editor** shows `products`, `product_images`, `admins`
(each with a "RLS enabled" badge), and **Storage** shows the bucket
`product-images` marked *Public*.

## 3. Turn off public sign-ups

Customers never have accounts. Nobody should be able to register.

**Authentication → Sign In / Providers** (older dashboards: *Authentication →
Providers*, or *Settings*) → **User Signups** → switch **off** "Allow new users
to sign up" → **Save**.

Leave the **Email** provider itself enabled (that is how you two log in), but
you can switch off "Confirm email" or leave it on; it does not matter because
we create users by hand.

Also switch off any other providers (Google, Apple, phone, anonymous sign-ins).

## 4. Create mum's and Antoni's logins

**Authentication → Users → Add user → Create new user**

- Email: mum's real e-mail address (one she can open on her phone, needed for
  "Nie pamiętam hasła").
- Password: a strong password (see step 8).
- Tick **Auto Confirm User**.
- **Create user**.

Repeat for Antoni.

## 5. Make both of you admins

A login alone cannot change anything. The database only lets people listed in
`public.admins` write.

1. Open `supabase/seed-admins.sql`, replace the two example e-mails with the
   real ones.
2. **SQL Editor → New query**, paste, **Run**.
3. The last part of the script lists the admins: you should see exactly two
   rows with your e-mails.

To take admin rights away later, see the comment at the bottom of
`seed-admins.sql`.

## 6. Site URL and redirect URL

**Authentication → URL Configuration**

- **Site URL**: `https://your-domain.pl` (the real address, no trailing slash).
- **Redirect URLs** → **Add URL**: `https://your-domain.pl/auth/confirm`
  For local testing also add `http://localhost:3000/auth/confirm`.

## 7. "Reset password" e-mail ("Nie pamiętam hasła")

Our site checks the reset link on our own server (`/auth/confirm`), so the
e-mail must contain a *token hash* link, not Supabase's default link.

**Authentication → Emails → Templates → Reset Password** (older dashboards:
*Authentication → Email Templates*).

Subject:

```
Ustaw nowe hasło do panelu sklepu
```

Message body (HTML):

```html
<h2>Ustaw nowe hasło</h2>
<p>Dzień dobry,</p>
<p>ktoś (mamy nadzieję, że Ty) poprosił o zmianę hasła do panelu sklepu.</p>
<p>
  <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/admin/nowe-haslo">
    Kliknij tutaj, aby ustawić nowe hasło
  </a>
</p>
<p>Link działa przez godzinę i tylko jeden raz.</p>
<p>Jeśli to nie Ty, po prostu zignoruj tę wiadomość. Twoje hasło się nie zmieni.</p>
```

Save. Do not change the link part; `{{ .SiteURL }}` comes from step 6.

**E-mail delivery:** Supabase's built-in e-mail sender is only for testing.
It sends very few e-mails per hour and, on current plans, only to e-mail
addresses of your Supabase team members. For mum's reset e-mails to arrive
reliably, either

- set up your own SMTP in **Authentication → Emails → SMTP Settings** (e.g. a
  free tier of Resend, Brevo or your domain's mail provider), or
- at minimum invite mum's e-mail to your Supabase organisation
  (**Organization → Team**) so test e-mails reach her.

Test it: on the site go to `/admin` → "Nie pamiętam hasła", enter mum's e-mail,
open the e-mail on her phone, set a new password.

## 8. Passwords and rate limits

**Password rules**: **Authentication → Sign In / Providers → Email**
(or *Authentication → Policies / Passwords*, depending on dashboard version):

- **Minimum password length: 12**.
- **Prevent use of leaked passwords: on** (checks HaveIBeenPwned; on some plans
  this needs the Pro plan; turn it on if you can).

Good password for mum: three or four random unrelated words plus a number,
e.g. `drut-morze-kubek-47` (do not use this example). Save it in her phone's
password manager (iCloud Keychain / Google Password Manager) so she never types
it. No birthdays, pet names or the shop name. Do not reuse a password from
another site.

**Rate limits**: **Authentication → Rate Limits**. Defaults are fine; it is
worth checking:

- *Sign-ins and sign-ups*: keep it low-ish (the default ~30 per 5 minutes per
  IP is fine for two users).
- *Token verifications* and *E-mails sent*: defaults are fine.

Important: logins go through **our Next.js server** (server actions), not
straight from the browser to Supabase. So Supabase sees our server's IP for
every login attempt, not the visitor's. Supabase's per-IP limits therefore act
as one shared limit for everybody. That is fine for a site with two admins,
but it means: if someone hammers the login form, mum may also get "too many
attempts" for a few minutes. If that ever becomes a problem, raise the
sign-in limit a little rather than turning it off. Long login sessions (cookies refresh automatically) mean mum rarely has to
log in again anyway.

## 9. Environment variables (Vercel / `.env.local`)

**Project Settings → API Keys** (older: *Project Settings → API*):

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, e.g. `https://abcdefgh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The **anon public** key (legacy JWT keys tab) **or** the newer **publishable** key (`sb_publishable_...`). Either works. |

That is all. **The app does not need the `service_role` / secret key**: every
admin action runs as the logged-in admin and the database rules decide. Never
put the service_role or secret key into Vercel, `.env.local` or any
`NEXT_PUBLIC_` variable. The anon/publishable key is designed to be public;
the security rules in step 2 are what protect the data.

Locally: put both lines in `.env.local` (never commit it). On Vercel:
**Project → Settings → Environment Variables**, add both, then redeploy.

## 10. Check the security yourself (must FAIL for strangers)

Use the anon/publishable key, i.e. act like a random visitor. Set two shell
variables first:

```bash
export SB_URL="https://abcdefgh.supabase.co"
export SB_KEY="your-anon-or-publishable-key"
```

If you use the legacy anon key you can also add
`-H "Authorization: Bearer $SB_KEY"`; with the new publishable key send only
`apikey`.

Expected to **work** (public data):

```bash
# Non-hidden products: returns a JSON list
curl -s "$SB_URL/rest/v1/products?select=id,name,status" -H "apikey: $SB_KEY"

# A photo by its public URL: HTTP 200
curl -sI "$SB_URL/storage/v1/object/public/product-images/products/<some-uuid>.webp" | head -1
```

Expected to **fail or return nothing**:

```bash
# 1. Hidden products: returns []  (even though mum has hidden ones)
curl -s "$SB_URL/rest/v1/products?status=eq.hidden" -H "apikey: $SB_KEY"

# 2. Add a product: 401, "permission denied for table products"
curl -s -X POST "$SB_URL/rest/v1/products" -H "apikey: $SB_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Hack","slug":"hack","type":"hat","price_pln":1,"vinted_url":"https://x.example"}'

# 3. Change a price: 401, "permission denied for table products"
curl -s -X PATCH "$SB_URL/rest/v1/products?id=eq.<real-product-id>" -H "apikey: $SB_KEY" \
  -H "Content-Type: application/json" -d '{"price_pln":1}'

# 4. Delete everything: 401, "permission denied for table products"
curl -s -X DELETE "$SB_URL/rest/v1/products?id=not.is.null" -H "apikey: $SB_KEY"

# 5. Read the admin list: 401, "permission denied for table admins"
curl -s "$SB_URL/rest/v1/admins" -H "apikey: $SB_KEY"

# 6. Am I admin?: false
curl -s -X POST "$SB_URL/rest/v1/rpc/is_admin" -H "apikey: $SB_KEY" -H "Content-Type: application/json" -d '{}'

# 7. List all photos in the bucket: []
curl -s -X POST "$SB_URL/storage/v1/object/list/product-images" -H "apikey: $SB_KEY" \
  -H "Content-Type: application/json" -d '{"prefix":"products/"}'

# 8. Upload a file: 400/403, "new row violates row-level security policy"
curl -s -X POST "$SB_URL/storage/v1/object/product-images/products/00000000-0000-4000-8000-000000000000.webp" \
  -H "apikey: $SB_KEY" -H "Content-Type: image/webp" --data-binary "not really an image"
```

The same from any browser tab (F12 → Console) on any site:

```js
const SB_URL = "https://abcdefgh.supabase.co", SB_KEY = "your-anon-or-publishable-key";
const h = { apikey: SB_KEY, "Content-Type": "application/json" };
// should print [] :
console.log(await (await fetch(`${SB_URL}/rest/v1/products?status=eq.hidden`, { headers: h })).json());
// should print 401 and a "permission denied" message:
const r = await fetch(`${SB_URL}/rest/v1/products`, { method: "POST", headers: h,
  body: JSON.stringify({ name: "Hack", slug: "hack", type: "hat", price_pln: 1, vinted_url: "https://x.example" }) });
console.log(r.status, await r.text());
```

If any of the "must fail" checks succeeds, stop and re-run the migration
(step 2); something is not applied.

You can also look at **Advisors → Security Advisor** in the dashboard; it should
not report any table with RLS disabled.

## 11. Run the database tests on your computer

The repo contains real tests of every rule above: they start a throwaway
Postgres, load a tiny imitation of Supabase's `auth`/`storage`, apply the
migration (twice, to prove it is safe to re-run), then try ~150 things as a
visitor, as a logged-in non-admin and as an admin.

Needs Postgres 15 or 16 installed locally (only the programs; nothing has to be
running):

- macOS: `brew install postgresql@16`
- Ubuntu/Debian: `sudo apt install postgresql`
- Windows: use WSL (Ubuntu) and the line above.

Run from the repo root:

```bash
bash supabase/tests/run-rls-tests.sh
```

It prints a table of PASS/FAIL lines and ends with
`RESULT: all database security tests passed.` (exit code 0). It never touches
your real Supabase project. Options: `PGTEST_PORT=55432` if port 54329 is
busy, `PG_BIN=/path/to/postgres/bin` if it cannot find Postgres.

Files:

- `supabase/tests/supabase-stubs.sql`: fake `anon`/`authenticated` roles,
  `auth.uid()`, `storage.objects`, `storage.foldername()`/`extension()`.
  Never run it on the real project.
- `supabase/tests/rls.test.sql`: the tests.
- `supabase/tests/run-rls-tests.sh`: the runner.

---

## Notes for developers (what the app can rely on)

**products**

| Column | Type | Rules |
| --- | --- | --- |
| `id` | uuid | default `gen_random_uuid()` |
| `name` | text | 2–80 chars after trim |
| `slug` | text | unique, `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤100. The app must generate it (e.g. from the name + short random suffix) and retry on unique violation `23505`. |
| `type` | text | `hat` \| `scarf` \| `set`, not null, default `hat` |
| `price_pln` | numeric(10,2) | > 0 and < 100000. Send a decimal **string** like `"89.99"`; PostgREST returns it as a JSON number. More than 2 decimals is rounded by Postgres. |
| `vinted_url` | text | must match `^https://\S+$`, ≤500 chars |
| `status` | text | `available` \| `custom` \| `sold` \| `hidden`, default `available` |
| `status_before_hidden` | text null | `available` \| `custom` \| `sold` |
| `yarn` / `size` / `colour` / `description` | text null | ≤120 / ≤60 / ≤40 / ≤600 chars |
| `hours` | numeric(5,1) null | > 0 and ≤ 500 |
| `sort_order` | int | default 0 |
| `sold_at` | timestamptz null | managed by trigger (below) |
| `created_at` / `updated_at` | timestamptz | `updated_at` bumped by trigger; `created_at` cannot be changed by updates |

Triggers on `products` (the app does not need to set these, but may):

- Status becomes `sold` and `sold_at` is null → `sold_at = now()`
  (also on insert).
- Status becomes `available` or `custom` → `sold_at = null`
  ("Przywróć" resets the clock).
- Status becomes `hidden` → `sold_at` untouched; if `status_before_hidden` is
  null it is set to the previous status automatically.
- Status is anything other than `hidden` → `status_before_hidden` forced to
  null. So "Pokaż" = `update products set status = coalesce(status_before_hidden, 'available')`
  (the app reads `status_before_hidden` first and writes that status).
- Products inserted directly as `hidden` have `status_before_hidden = null`
  unless the app sets it; treat null as `available`.

**product_images**

| Column | Type | Rules |
| --- | --- | --- |
| `id` | uuid | default random |
| `product_id` | uuid | FK → products, **ON DELETE CASCADE** (deleting a product deletes the rows, *not* the storage files: the server must also remove the files from the bucket) |
| `storage_path` | text | unique, exactly `products/<lowercase uuid>.<webp\|jpg\|png>` |
| `alt_text` | text null | ≤200 chars |
| `sort_order` | smallint | 0–2 (0 = main photo). Not unique, so reordering can be done row by row. |

A 4th image for one product is refused (SQLSTATE `23514`, message
"A product can have at most 3 images"). Upload the file and insert the row only
after checking the count, and delete the uploaded file if the insert fails.

**Storage**: bucket `product-images`, public read via
`/storage/v1/object/public/product-images/<storage_path>`. Admins may upload,
overwrite, list and delete only object names matching
`products/<uuid>.<webp|jpg|png>` (lowercase extension). Upload with the right
`contentType` (`image/webp`, `image/jpeg`, `image/png`); anything else, or over
5 MB, is rejected by the bucket.

**Errors to map to Polish messages**: `42501` (no permission / not an admin
/ session expired), `23514` (a rule was broken: check constraint or the
3-photo limit), `23505` (slug or storage path already used).

**XSS**: text columns store whatever was typed, e.g. `<script>` in a name is
stored as plain text. That is fine because React escapes it when rendering;
never render product fields with `dangerouslySetInnerHTML`.
