# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # start dev server at localhost:3000
npm run build    # production build
npm run start    # start production server (after build)
npm run lint     # run ESLint
```

No test suite is configured.

## Environment

Requires `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY= # server-only — bypasses RLS; used by lib/supabase-admin.ts for the Telegram webhook's codigos_juego access. Never prefix with NEXT_PUBLIC_.
TELEGRAM_BOT_TOKEN=        # bot token from @BotFather
TELEGRAM_CHAT_ID=          # chat/group ID where notifications are sent
TELEGRAM_PAYMENT_NAME=     # account holder name shown in payment message
TELEGRAM_PAYMENT_NUMBER=   # NU bank card/account number shown in payment message
SESSION_SECRET=             # random 32+ byte secret signing customer session JWTs (lib/auth.ts) — generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
STRIPE_SECRET_KEY=          # server-only — used by lib/stripe.ts (create-checkout-session route + webhook)
STRIPE_WEBHOOK_SECRET=      # signing secret for the /api/stripe-webhook endpoint, from the Stripe Dashboard webhook config
```

## Architecture

Storefront + admin dashboard (Spanish UI) for a digital game-code/Nintendo Online family group business. The public storefront lives at `/`; the single-page admin dashboard (for managing Nintendo Online family groups) lives at `/PANEL_SECRETO`.

**Stack:** Next.js 16 + React 19, Tailwind CSS v4 (`@tailwindcss/postcss`), Supabase (`@supabase/supabase-js`: anon client in the browser, service-role client in server code), shadcn/ui (`base-nova` style), `lucide-react` icons, Manrope font, `tesseract.js` (client-side OCR for screenshot import). Next.js 16 has breaking changes vs prior versions — per `AGENTS.md`, read `node_modules/next/dist/docs/` before adding new Next.js-specific code.

**Installed but unused:** `@anthropic-ai/sdk` is in `package.json` but not yet used in any source file. `framer-motion` is used for the storefront game-card hover animation (`components/tienda/game-card.tsx`). `@stripe/stripe-js` is installed but deliberately unused — Stripe Checkout here is a server-created session (`lib/stripe.ts`) redirected to by URL (`window.location.href`), which doesn't need Stripe.js on the client; only the `stripe` server SDK is actually used.

**Path alias:** `@/` resolves to the project root.

### Routes

| Path | Access | Purpose |
|------|--------|---------|
| `/` | Public | Digital game-code storefront (own navbar, no admin `Sidebar`). Catalog is read from the `juegos` table; cart is local React state; checkout → payment confirmation → redemption is a real flow backed by Supabase + Telegram (see "Checkout & redemption flow" below), not just a UI mock. Moved here from `/tienda`; a permanent redirect from `/tienda` to `/` lives in `next.config.ts`. |
| `/PANEL_SECRETO` | Auth-gated | Admin dashboard; holds `View` state (`"Dashboard"` \| `"Grupos"` \| `"Solicitudes"` \| `"Juegos"`), passes `activeView`/`onNavigate` to `<Sidebar>`. No sub-URL routing. Moved here from `/`; noindex'd via metadata (not `robots.txt`, to avoid publicly revealing the path) — rename the folder to your own secret name before deploying. |
| `/login` | Public | Supabase email+password login for the admin panel; redirects to `/PANEL_SECRETO` on success. `app/PANEL_SECRETO/page.tsx` checks `supabase.auth.getSession()` on mount and redirects to `/login` if unauthenticated. Entirely separate from the customer session below (Supabase Auth vs. a custom JWT cookie). |
| `/registro` | Public | Customer sign-up (email/password/usuario). Redirects to `/cuenta` if already logged in or on success. |
| `/ingresar` | Public | Customer login. Honors `?redirect=` (validated as a safe relative path) to send the buyer back where they came from — e.g. `/ingresar?redirect=/mis-compras`. |
| `/cuenta` | Auth-gated (customer session) | Account panel with a sidebar (`components/cuenta/`): profile (editable usuario + código de amigo), "Ver mis compras", "Cerrar sesión". Redirects to `/ingresar?redirect=/cuenta` if not logged in. |
| `/mis-compras` | Auth-gated (customer session) | Lists the buyer's orders (real rows in Supabase `compras`, looked up by the customer's `user_id`) with access to each paid game's redemption wizard. Renders inline (same URL, no redirect) with a "Inicia sesión para ver tus compras" prompt linking to `/ingresar?redirect=/mis-compras` if not logged in — unlike `/cuenta`, which does redirect. Moved here from `/tienda/mis-compras`, and from a `localStorage`-id-list lookup to a real account. |
| `/online` | Public | Customer sign-up form (fields are a hardcoded `DEFAULT_FIELDS` array, shared via `components/solicitud/solicitud-form.tsx`) behind the same `<TiendaNavbar>` as the rest of the storefront. This is the "Nintendo Switch Online" nav link's target — a real page, not a modal. Moved here from `/tienda/online`, which itself replaced the old standalone `/solicitud` route; `components/dashboard/form-link-card.tsx` points here. |
| `/referidos` | Public | Static referral landing page (Pixelify Sans font, "Quiet Place" branding). No DB access; referral link and stats are client-state only (prototype). |
| `/success` | Public | Stripe Checkout redirect target (`?compra=<id>`). Server Component fetches the order (`getCompra`) and hands it to `components/tienda/success-client.tsx`, which shows "confirmando tu pago…" and subscribes via Realtime until `app/api/stripe-webhook/route.ts` flips it to `pagada` — the redirect itself confirms nothing. |
| `/cancel` | Public | Stripe Checkout cancel target (`?compra=<id>`). Static "pago cancelado" message; the order stays `pendiente_confirmacion` (no automatic cleanup of abandoned Stripe sessions). |

### Telegram integration

One shared webhook (`app/api/telegram-webhook/route.ts`) fields callback queries for two independent bot flows — register it once as the bot's webhook via Telegram's `setWebhook` API:

- **Solicitud flow**: `app/api/notify-telegram/route.ts` is called by the `/online` form; forwards the new request to the Telegram chat (`TELEGRAM_CHAT_ID`) as an HTML message with inline keyboard buttons (copy email, open WhatsApp, "💳 Método de pago"). The webhook's `show_payment` callback replies with `TELEGRAM_PAYMENT_NAME`/`TELEGRAM_PAYMENT_NUMBER`, with a button that copies the full `Banco/Nombre/Número` block (not just the raw number).
- **Checkout flow**: `app/api/notify-telegram-compra/route.ts` is called by `CheckoutModal` right after an order is created in Supabase; sends the order summary — including the buyer's `contacto_nombre`/`contacto_telefono` — with a "💬 WhatsApp" button (opens a `wa.me` chat pre-filled with a request for proof of payment) plus `callback_data` buttons `compra_pagada:<id>` and `compra_rechazada:<id>`. The webhook handles the latter two by calling `confirmarCompra`/`rechazarCompra` from `lib/compras-admin.ts` (real code assignment from `codigos_juego`, then flips `compras.estado`) and replies confirming the action. `TELEGRAM_CHAT_ID` can be a group ID (negative number) so several admins get the same messages; the webhook replies in whichever chat the button was tapped. `rechazarCompra` does **not** check the current state, so a late "❌" tap would flip an already-`pagada` order (with a code assigned) to `rechazada`. This is what actually drives the buyer's screen forward — see "Checkout & redemption flow" below.

### Business logic constants

```
PRICE_PER_ACCOUNT  = 220   // MXN charged per slot
SLOTS_PER_GROUP    = 7     // max accounts per group
SUBSCRIPTION_COST  = 1150  // MXN cost of Nintendo subscription
PROFIT_PER_GROUP   = 390   // MXN per group (220×7 − 1150)
```

### Email normalization (`lib/email-generator.ts`)

Gmail treats `a.b@gmail.com` and `ab@gmail.com` as the same inbox. `normalizeEmail` strips dots and plus-aliases (stored in `grupos.correo_normalizado`).

### Currency conversion (`lib/currency.ts`)

Storefront prices are stored in MXN and displayed in MXN or USD via a client-side toggle (`TiendaNavbar`'s MXN/USD pill, state lives in `app/page.tsx`). `MXN_PER_USD` is a hardcoded rate constant — there's no live FX API — update it by hand when the real rate drifts. `formatPrice(mxnAmount, currency)` is the only place that should ever format a price in the storefront; it uses `Intl.NumberFormat("es-MX", { style: "currency", currency })`, which is also what disambiguates the two (`$599.00` for MXN vs `USD 32.43`/`US$32.43` for USD, depending on the browser's ICU data).

### Checkout & redemption flow (`lib/compras.ts`)

The carrito → checkout → pago → "mis compras" → asistente de canje flow is real end-to-end for all three payment methods (Stripe is wired up but currently hidden from the checkout picker — see `checkout-modal.tsx` below) (`MetodoPago = "transferencia" | "oxxo" | "stripe"`), all sharing the same `compras`/`items_compra` tables (`supabase/migrations/2026-07-06-compras.sql` + `2026-08-02-compras-stripe.sql`) and the same `confirmarCompra`/`rechazarCompra` (`lib/compras-admin.ts`) for the final "mark paid, assign a real code" step — only *how* an order gets confirmed differs:

- **`transferencia`/`oxxo` (manual):** still "transfer money and tell us" — `CheckoutModal`'s "Continuar con la compra" creates a `pendiente_confirmacion` order and notifies the admin over Telegram; a human confirms or rejects by tapping a button (see "Telegram integration" above). `DATOS_OXXO`'s reference number is a fixed value (not generated per-order), so the same OXXO reference is shown to every buyer.
- **`stripe` (automatic):** `CheckoutModal`'s "Ir a pagar con Stripe" calls `POST /api/create-checkout-session`, which creates the same kind of `pendiente_confirmacion` order, opens a Stripe Checkout Session (`mode: "payment"`, MXN, `metadata.compraId`), and redirects the whole browser to Stripe's hosted page (`window.location.href`, not a modal step). Stripe redirects back to `/success?compra=<id>` or `/cancel?compra=<id>`, but **neither of those confirms the order** — only `app/api/stripe-webhook/route.ts` (verifying the raw body signature with `STRIPE_WEBHOOK_SECRET`, handling `checkout.session.completed`) does, by calling the same `confirmarCompra()` the Telegram flow uses. `confirmarCompra()` is idempotent (no-ops if the order is already `pagada`) to safely handle Stripe's webhook retries. No admin Telegram notification is sent for Stripe orders — there's nothing for a human to approve.
- **Stripe processing fee is passed on to the buyer** (`lib/stripe-fee.ts`): `calcularComisionStripe(subtotal) = (subtotal × STRIPE_FEE_PERCENT + STRIPE_FEE_FIXED_MXN) × (1 + IVA_PERCENT)` — 3.6% + $3 MXN (Stripe México's standard domestic-card rate) plus 16% IVA on top of that fee (Stripe's own fee is itself taxed in Mexico — confirmed against a real Dashboard "Payment breakdown" showing a separate "Tax" line equal to 16% of "Stripe processing fees"; without it the surcharge undercharges the buyer and the business eats the difference). Update the constants there if the account's actual negotiated rate differs. Only applies to `metodo === "stripe"` — transferencia/oxxo are never marked up. `CheckoutModal` shows it as its own "Comisión por pago con tarjeta" line once Stripe is selected; `create-checkout-session` recomputes it server-side (never trusts a client-sent total) and adds it as its own Stripe line item too, so `compras.total` for a Stripe order is always subtotal + fee — the amount actually charged.
- **Code fallback.** `confirmarCompra()` pulls a real unused row from `codigos_juego` per item and marks it used — but if a game has zero stock left, it silently falls back to `generarCodigoMock()` (a cosmetic string) instead of blocking the confirmation or alerting anyone. Decide what should happen there once inventory pressure is a real concern. `TODO(real)` in `lib/compras.ts` still marks this.
- **"Región: Japón"** is fixed copy in `purchase-summary-card.tsx` and `game-info-card.tsx`, not a DB field — this business always ships Japan-region accounts, so it isn't parameterized.

**The actual confirm/reject loop:** for `transferencia`/`oxxo`, `CheckoutModal` creates the order (`crearCompra`), fires `POST /api/notify-telegram-compra` with the order summary, and subscribes to that one row via Supabase Realtime (`subscribeToCompra`, requires `compras` to be in the `supabase_realtime` publication). When the admin taps "✅ Pago exitoso" or "❌ Pago erróneo" on the resulting Telegram message, `app/api/telegram-webhook/route.ts` calls `confirmarCompra`/`rechazarCompra`, which updates the row — and the buyer's already-open "pago pendiente" screen (in the checkout modal, or on `/mis-compras`) reacts instantly. For `stripe`, the same Realtime subscription pattern drives `/success` instead of the modal, reacting to the webhook rather than a Telegram tap. Testing the manual flow requires the bot's webhook to actually be reachable and the admin to tap a button; testing Stripe requires either a live webhook endpoint or the Stripe CLI (`stripe listen --forward-to localhost:3000/api/stripe-webhook`) during development.

**Buyer identity** comes from the customer session (`lib/auth.ts`): `crearCompra` stores `compras.user_id`, and `/mis-compras` loads orders server-side via `getComprasByUserId()`. The older `localStorage` lookup (`getMisCompras()` / `fm_mis_compra_ids` in `lib/compras.ts`) is still in the file but no route calls it.

Prices in checkout are always shown in MXN regardless of the storefront's currency toggle, since none of these payment rails accept USD.

The 6-step redemption wizard (`components/canje/redemption-wizard.tsx`) is dark-glassmorphism themed independently of the rest of the storefront (black→muted-wine gradient, violet/lavender + magenta accents, mint reserved for success/complete states like the "Pagado" badge or the final step) and supports an `embedded` prop that drops the outer page background/padding so it can be mounted inside a modal (`redemption-wizard-modal.tsx`, used from both the checkout confirmation screen and `/mis-compras`) instead of owning a full page. The code is visible everywhere as soon as payment is confirmed (purchase summary card, wizard sidebar, from step 1 on) — canjear is opt-in help, not a gate on seeing the code.

**Setup required for this to work in production:** run `supabase/migrations/2026-07-06-compras.sql` and `2026-08-02-compras-stripe.sql`, register `app/api/telegram-webhook/route.ts`'s URL as the bot's webhook (must be publicly reachable — Telegram can't call `localhost`), and register `app/api/stripe-webhook/route.ts`'s URL in the Stripe Dashboard (Developers → Webhooks → Add endpoint, subscribed to `checkout.session.completed`), copying the resulting signing secret into `STRIPE_WEBHOOK_SECRET`.

## Supabase schema

`lib/supabase.ts` exports the shared anon client used by browser code; server-only code that must bypass RLS uses `lib/supabase-admin.ts` (see below). RLS is enabled on all tables.

### `grupos`

```sql
create table grupos (
  id uuid default gen_random_uuid() primary key,
  nombre text not null,
  correo text not null,
  correo_normalizado text not null,
  password text not null,
  estado text,
  fecha_inicio timestamptz not null,
  fecha_fin timestamptz not null,
  miembros integer not null default 0,
  created_at timestamptz default now()
);

alter table grupos enable row level security;
create policy "Allow all inserts" on grupos for insert to anon with check (true);
create policy "Allow all selects" on grupos for select to anon using (true);
```

`miembros` is a denormalized count — updated manually when rows are added/removed from `miembros_grupo`.

`propietario` (`'admin' | 'nancy'`, default `'admin'`) and `costo_suscripcion` (numeric, default 1238, editable from "Agregar grupo" and "Editar grupo") were added by `supabase/migrations/2026-12-25-grupos-propietario-costos.sql`, which also adds `miembros_grupo.monto` (what each member paid, default 0). Profit math lives in `lib/ganancias.ts`: `ganancia = sum(monto) − costo_suscripcion`, and **only for Nancy's groups** `gananciaNancy = ganancia / 2`. The Grupos view colors cards by owner (fuchsia = Nancy, teal = Admin) and fetches `grupos` with `select("*, miembros_grupo(monto)")` to compute this per card. The Dashboard's `StatsCards` still uses the fixed `PRICE_PER_ACCOUNT`/`SUBSCRIPTION_COST` constants, not these per-group numbers.

### `miembros_grupo`

```sql
create table miembros_grupo (
  id uuid default gen_random_uuid() primary key,
  grupo_id uuid references grupos(id) on delete cascade,
  nombre text not null,
  usuario_nintendo text,
  whatsapp text,
  created_at timestamptz default now()
);

alter table miembros_grupo enable row level security;
create policy "allow anon all" on miembros_grupo for all to anon using (true) with check (true);
```

`nombre` is the required display field. `usuario_nintendo` is shown preferentially when present. The component reads both and falls back to `nombre` if `usuario_nintendo` is null.

### `solicitudes`

```sql
create table solicitudes (
  id uuid default gen_random_uuid() primary key,
  nombre text not null,
  whatsapp text not null,
  usuario_nintendo text not null,
  correo text not null,
  comentarios text,
  estado text not null default 'pendiente',
  grupo_id uuid references grupos(id),
  created_at timestamptz default now()
);

alter table solicitudes enable row level security;
create policy "allow anon insert" on solicitudes for insert to anon with check (true);
create policy "allow anon select" on solicitudes for select to anon using (true);
create policy "allow auth all" on solicitudes for all to authenticated using (true);
```

`estado` values: `pendiente` → `aprobada` | `rechazada`. Approving sets `grupo_id`.

### `juegos`

Schema + seed rows live in `supabase/juegos.sql` (not auto-run — copy into the Supabase SQL Editor). **This table is the single source of truth for catalog content**: to change a game's title, price, category, or cover image, edit rows there — nothing in `components/tienda/` hardcodes a specific game.

```sql
create table juegos (
  id uuid default gen_random_uuid() primary key,
  nombre text not null,
  categoria text not null,
  descripcion text,
  precio numeric not null,
  precio_original numeric,
  plataforma text,
  imagen_url text,
  color_inicio text,
  color_fin text,
  destacado boolean default false,
  orden integer default 0,
  activo boolean not null default true,
  created_at timestamptz default now()
);

alter table juegos enable row level security;
create policy "Allow all selects" on juegos for select to anon using (true);
create policy "allow auth all" on juegos for all to authenticated using (true);
```

Read-only for `anon` (powers the public catalog at `/`); writes require an authenticated session — which is exactly what the admin dashboard's "Juegos" view (`components/juegos/`) uses, since it only runs behind the `/PANEL_SECRETO` auth guard. `imagen_url` renders as a plain `<img>` when set (see game-card.tsx / hero-banner.tsx); when null, the card falls back to a `color_inicio`/`color_fin` CSS gradient — every seed row ships with `imagen_url` null until real cover art exists. `destacado` picks the hero banner game (falls back to the first row by `orden`); discount % is derived at render time from `precio` vs `precio_original`, never stored. `plataforma` is a fixed dropdown (`PLATAFORMAS` in `components/tienda/types.ts`: "Nintendo Switch" / "Nintendo Switch 2") — was originally a free-text `region` column (e.g. "JP"); renamed via `supabase/migrations/2026-07-05-plataforma-y-codigos.sql`. The catalog card badge colors it per platform (`PLATAFORMA_BADGE_CLASS` in the same file — red for "Nintendo Switch 2", neutral black for everything else) so the two are distinguishable at a glance.

`activo` (added via `supabase/migrations/2026-07-06-juegos-activo.sql`) is a soft-delete flag — hard-deleting a `juegos` row fails once it's been sold, because `items_compra.juego_id` references it with no `on delete` behavior. The storefront catalog query filters `.eq("activo", true)`; the admin "Juegos" view fetches every row regardless of `activo` (so deactivated games can be reactivated) and dims/badges them "Inactivo". There's no hard-delete path in the UI anymore — `JuegosTable`'s toggle button flips `activo` instead.

`precio`/`precio_original` are always **MXN** — that's what the admin types into `juego-form-modal.tsx`, and it's the only currency ever written to the DB. USD is a pure display conversion (see `lib/currency.ts`), never stored.

### `codigos_juego`

```sql
create table codigos_juego (
  id uuid default gen_random_uuid() primary key,
  juego_id uuid references juegos(id) on delete cascade,
  codigo text not null,
  usado boolean not null default false,
  created_at timestamptz default now()
);

alter table codigos_juego enable row level security;
create policy "allow auth all" on codigos_juego for all to authenticated using (true) with check (true);
```

Per-game stock of redemption/download codes, managed from the "Códigos de descarga" section inside `components/juegos/juego-form-modal.tsx` (only available once the game has been saved, since it needs a real `juego.id`). Deliberately has **no `anon` policy at all** — unlike `juegos`, these are the actual codes being sold, so only an authenticated admin session can read or write them; a code never leaks into the public catalog fetch. `usado` is set to `true` by `confirmarCompra()` (`lib/compras-admin.ts`) when it assigns the code to a paid order.

### `codigos_online`

Schema + RLS live in `supabase/migrations/2026-12-25-codigos-online.sql` (not auto-run). Columns: `id`, `codigo text not null`, `canjeado boolean not null default false` (added by `2026-12-25-codigos-online-canjeado.sql`; toggled from the card, redeemed codes sort last and render struck through), `created_at`. Like `codigos_juego`, only `authenticated` (the admin's Supabase Auth session) has a policy; no `anon` access. Backs the Dashboard's "Códigos Online" card and is unrelated to the storefront's `codigos_juego` stock.

### `users`

Schema + RLS live in `supabase/migrations/2026-07-25-auth-clientes.sql` (not auto-run). Storefront customer accounts — entirely separate from the admin's Supabase Auth login (`/login` → `/PANEL_SECRETO`).

```sql
create table if not exists public.users (
  id uuid default gen_random_uuid() primary key,
  email text not null,
  password_hash text not null,
  name text,
  created_at timestamptz default now()
);

alter table users enable row level security;
create unique index if not exists users_email_lower_idx on public.users (lower(email));
```

Deliberately has **no policy at all** for `anon` or `authenticated` — like `codigos_juego`, but stricter: `password_hash` must never be reachable with the anon key under any circumstance. All reads/writes go through the service-role client (`lib/supabase-admin.ts`) via `lib/auth.ts`/`lib/auth-actions.ts`, never the anon client used elsewhere in `lib/`. Later migrations add `telefono` (captured at `/registro`, country-code prefix concatenated like `compras.contacto_telefono`, so checkout never asks for contact info) and `codigo_amigo` (Nintendo friend code, editable from `/cuenta` via `lib/profile-actions.ts`; `SW-1234-5678-9012` format enforced in app code, not the DB). `name` is populated from the "Usuario" field on `/registro` (labeled "Usuario" in the UI, stored in the `name` column). Session identity itself is a signed JWT (`jose`, `SESSION_SECRET`) in an httpOnly `session` cookie — not a Supabase Auth session — see `lib/auth.ts`.

### `compras` / `items_compra`

Schema + RLS + Realtime enablement live in `supabase/migrations/2026-07-06-compras.sql` (not auto-run). Backs the storefront checkout flow described above. Later migrations add `compras.user_id` (FK → `users`, from `2026-07-25-auth-clientes.sql`, indexed in `2026-07-26-compras-user-id-index.sql`) and `compras.stripe_session_id text unique` (`2026-08-02-compras-stripe.sql`) — not shown in the SQL below.

```sql
create table compras (
  id uuid default gen_random_uuid() primary key,
  metodo_pago text not null,
  total numeric not null,
  estado text not null default 'pendiente_confirmacion', -- pendiente_confirmacion | pagada | rechazada
  contacto_nombre text not null default '',
  contacto_telefono text not null default '',
  created_at timestamptz default now()
);

alter table compras enable row level security;
create policy "allow anon insert" on compras for insert to anon with check (true);
create policy "allow anon select" on compras for select to anon using (true);
create policy "allow anon update" on compras for update to anon using (true) with check (true);
create policy "allow auth all" on compras for all to authenticated using (true);

create table items_compra (
  id uuid default gen_random_uuid() primary key,
  compra_id uuid references compras(id) on delete cascade,
  juego_id uuid references juegos(id),
  nombre text not null,
  imagen_url text,
  color_inicio text,
  color_fin text,
  plataforma text,
  precio numeric not null,
  qty integer not null default 1,
  codigo text, -- null until confirmarCompra() assigns one
  created_at timestamptz default now()
);

alter table items_compra enable row level security;
create policy "allow anon insert" on items_compra for insert to anon with check (true);
create policy "allow anon select" on items_compra for select to anon using (true);
create policy "allow anon update" on items_compra for update to anon using (true) with check (true);
create policy "allow auth all" on items_compra for all to authenticated using (true);

alter publication supabase_realtime add table compras;
```

`anon update` on both tables is intentionally permissive — same "if you know the (unguessable) uuid, you can touch the row" convention as `grupos`/`miembros_grupo`/`solicitudes` elsewhere in this app; the buyer's browser needs `compras`/`items_compra` write access for `crearCompra`. `codigos_juego` stays locked to `authenticated` only (see its own section above) — the Telegram webhook reads/writes it through `lib/supabase-admin.ts`'s service-role client instead (see below), not the anon one. `items_compra.codigo` starts `null` and is only ever set by `confirmarCompra()` server-side (via the webhook) — never by the buyer's browser directly.

`contacto_nombre`/`contacto_telefono` (added via `supabase/migrations/2026-07-06-compras-contacto.sql`) are filled by `CheckoutModal` from the logged-in account (`users.name`/`users.telefono`), not typed at checkout. `contacto_telefono` is stored with its country-code prefix concatenated (e.g. `+525512345678`, picked via the shared `COUNTRY_CODES` list in `lib/country-codes.ts`, defaulting to `+52`); `notify-telegram-compra` strips all non-digits from it (including the `+`) to build the `wa.me` link.

### Server-only Supabase client (`lib/supabase-admin.ts`, `lib/compras-admin.ts`)

`SUPABASE_SERVICE_ROLE_KEY` backs a second Supabase client that bypasses RLS entirely — the **only** place in this app with elevated DB access. It exists specifically because the Telegram webhook (`app/api/telegram-webhook/route.ts`) needs to read an unused row from `codigos_juego` and mark it used, and that table deliberately has no `anon` policy (codes must never be readable by a public/browser client). `confirmarCompra`/`rechazarCompra` live in `lib/compras-admin.ts`, not `lib/compras.ts`, specifically so this client is never pulled into a "use client" bundle — everything else in the checkout flow (`crearCompra`, `getCompra`, `getMisCompras`, `subscribeToCompra`) stays on the regular anon client in `lib/compras.ts`, which is safe for the buyer's browser to use directly.

### Storage: `juegos` bucket

Schema + policies live in `supabase/storage-juegos.sql` (not auto-run — copy into the Supabase SQL Editor). Public bucket: `select` open to everyone (so the storefront can display the images), `insert`/`update`/`delete` require an authenticated session. Used only by `components/juegos/juego-form-modal.tsx`'s drag-and-drop cover uploader — it uploads to a random `<uuid>.<ext>` path and writes the resulting public URL into `juegos.imagen_url`. This is a separate Supabase primitive from the `juegos` table's RLS policies; both need to exist for uploads to work.

## Key components

- `app/PANEL_SECRETO/page.tsx` — admin route; auth guard + view state; composes Sidebar + view content. Dashboard view lays out `StatsCards`, `FormLinkCard`, `CodigosCard`, and `ExpiringGroups`.
- `app/login/page.tsx` — Supabase auth login form
- `components/layout/sidebar.tsx` — nav items are `Dashboard` / `Grupos` / `Solicitudes` / `Juegos`; highlights active view, calls `onNavigate` on click
- `components/dashboard/stats-cards.tsx` — live group count, expiring soon, new this month; derives cuentas and ganancias using `PRICE_PER_ACCOUNT`/`SUBSCRIPTION_COST`
- `components/dashboard/groups-table.tsx` — card grid with search/pagination; `EditGroupModal` (edits correo, password, fecha_inicio, miembros); `MembersModal` (shows members from `miembros_grupo` with each one's editable `monto`, a paid/cost/profit summary, screenshot OCR import via tesseract.js, add/remove members)
- `components/dashboard/create-group-modal.tsx` — "Agregar grupo" modal opened from the Grupos view header (not the Dashboard). Name defaults to `nextGroupName()` = highest existing `Grupo #N` + 1; email is typed by hand; password typed or generated (12 chars); `fecha_fin` is always `fecha_inicio` + 1 year. Rejects a duplicate `nombre` or exact `correo` before inserting.
- `components/dashboard/propietario-toggle.tsx` — Admin/Nancy segmented control shared by the create and edit group modals.
- `components/dashboard/expiring-groups.tsx` — groups with `fecha_fin` within 30 days
- `components/dashboard/form-link-card.tsx` — Dashboard card showing/copying the hardcoded public `/online` URL (deployment domain literal in source)
- `components/dashboard/codigos-card.tsx` — Dashboard card for ad-hoc "Nintendo Online" codes, shared across admins via the `codigos_online` table. On mount it moves any codes left in the old per-browser `localStorage` list (key `fm_codigos_online`) into the table, then removes the key.
- `components/solicitud/solicitud-form.tsx` — the sign-up form itself (fields, validation, Supabase insert, Telegram notify call). Renders just the header + form cards (or the success card), no outer page chrome, so it drops into `/online` unchanged. Fields are a hardcoded `DEFAULT_FIELDS` array (no longer reads from `localStorage`). Field ids `"1"`–`"4"` map to named DB columns via `DB_COLUMN`; extra fields (id `"5"`/`"6"`, conditionally shown) spill into `comentarios` as concatenated text. Phone field has its own country-code prefix selector (`COUNTRY_CODES`, defaults to `+52`).
- `components/solicitudes/solicitudes-table.tsx` — admin view; approve (opens modal) or reject pending solicitudes
- `components/solicitudes/approve-modal.tsx` — select group, preview WhatsApp message with credentials, opens `wa.me` link (hardcodes `52` as the country code prefix)
- `components/juegos/juegos-table.tsx` — admin "Juegos" view; lists every row in `juegos` ordered by `orden` (active and inactive alike), with add/edit and an activate/deactivate toggle (`activo`) in place of delete — see `juegos` schema notes above for why. This (not any file) is where you manage what shows up in the storefront.
- `components/juegos/juego-form-modal.tsx` — single modal used for both create and edit (`juego` prop is `null` for create); native `<input type="color">` pickers for `color_inicio`/`color_fin`, category and platform are `<select>`s restricted to `CATEGORIAS`/`PLATAFORMAS` from `components/tienda/types.ts`. Cover image is a drag-and-drop zone that uploads to the `juegos` Storage bucket and fills `imagen_url` with the public URL; a small text input below it still accepts a manually pasted URL. Also owns a "Códigos de descarga" sub-section that reads/writes `codigos_juego` directly (own add/delete, independent of the main "Guardar" button, same pattern as `MembersModal` in groups-table.tsx) — disabled with a placeholder message until the game has been saved once.
- `app/referidos/page.tsx` — public referral landing page; entirely client-side, no DB writes; referral links use a placeholder domain (`misitio.com/ref/…`) and stats are hardcoded/local state
- `app/page.tsx` — storefront page; owns all state (fetched `juegos`, active category, search text, sort, page (`PAGE_SIZE = 15`), cart as `Record<gameId, qty>`, cart-drawer open flag, MXN/USD `currency`) and passes it down. Not wired into the admin `View`/`Sidebar` at all.
- `components/tienda/tienda-navbar.tsx` — logo (`Logo.png`) + "NeoCodes" name, nav `Link`s highlighted via `usePathname()`, search input, MXN/USD currency toggle pill, cart icon with count badge. Reused across the storefront routes (search/currency are inert decoration on pages with no catalog to filter). Also shows session-conditional controls read via `useSessionUser()` from `lib/session-context.tsx`: "Iniciar sesión" (linking to `/ingresar?redirect=<current path>`) when logged out, or "Mi cuenta" + "Cerrar sesión" when logged in.
- `components/tienda/hero-banner.tsx` — renders whichever game has `destacado = true` (or the first game if none does); "Comprar código" adds it to the cart with transient button feedback; price via `formatPrice`.
- `components/tienda/category-filters.tsx` — pills for the hardcoded `CATEGORIAS` list in `components/tienda/types.ts`; filtering itself happens in `app/page.tsx`.
- `components/tienda/game-card.tsx` / `game-grid.tsx` — catalog cards; `imagen_url` renders as an `<img>` when present, else a `color_inicio`/`color_fin` gradient; prices via `formatPrice`; discount badge % computed from raw MXN `precio`/`precio_original` (currency-agnostic); "+" button flashes a check icon on add; whole card is a `framer-motion` `motion.div` with a `whileHover` scale + shadow (200ms) that doesn't intercept the "+" click.
- `components/tienda/cart-drawer.tsx` — right-side slide-over listing cart contents with qty +/-, prices/total via `formatPrice`; thumbnail follows the same `imagen_url` → gradient fallback as `game-card.tsx`; "Ir a pagar" opens `CheckoutModal`. Cart itself is still just page-level React state (lost on refresh) — only the order created *after* checkout persists, via `lib/compras.ts`.
- `app/online/page.tsx` — the "Nintendo Switch Online" nav destination: `<TiendaNavbar>` (cart icon just routes to `/`, since there's no cart here) over `<SolicitudForm>`, centered. Replaces the old `SolicitudModal`/`/solicitud` standalone route — this is now the only place the sign-up form lives on the public site.
- `components/tienda/checkout-modal.tsx` — five internal screens (`"auth" | "resumen" | "pendiente" | "confirmado" | "rechazada"`) in one modal: an `"auth"` screen shown first when there's no customer session (embedded login/registration via `POST /api/auth/ingresar` and `POST /api/auth/registro`, so the in-memory cart isn't lost to a page navigation), then order review + a `METODOS` payment-method picker. **Stripe is currently hidden**: `METODOS` lists only `transferencia`/`oxxo` while Stripe is still being tested; the Stripe code paths stay in place, and adding the entry back to `METODOS` re-enables it. Contact info (nombre/teléfono) is never asked here — it's read from the logged-in account. For `transferencia`/`oxxo`, `handleConfirmarPago` calls `crearCompra` (passing `getSessionUserId()`) + fire-and-forget `POST /api/notify-telegram-compra`, then shows "pendiente" subscribed via `subscribeToCompra` (Realtime) → auto-advances to "confirmado"/"rechazada" the instant the admin acts in Telegram. For `stripe`, `handleConfirmarPagoStripe` instead calls `POST /api/create-checkout-session` and does a full-page redirect (`window.location.href`) to Stripe's hosted Checkout — this modal's "confirmado"/"rechazada" screens are never reached for that method; the equivalent live there is `/success` (see routes table and "Checkout & redemption flow" above).
- `components/tienda/purchase-summary-card.tsx` — exports `PurchaseSummaryCard` (one paid game: image, plataforma, "Pagado"/"Región: Japón" badges, the real code visible with a copy button, and a secondary "Ver cómo canjear el código (opcional)" button) and `PurchaseSummaryList` (maps it over a `Compra`'s items). Shared between the checkout confirmation screen, `/success`, and `/mis-compras`.
- `lib/stripe.ts` — server-only (`server-only` import guard) Stripe SDK client built from `STRIPE_SECRET_KEY`. Used by `app/api/create-checkout-session/route.ts` and `app/api/stripe-webhook/route.ts`; never imported from a `"use client"` file.
- `app/api/create-checkout-session/route.ts` — requires a customer session (`getSession()`, 401 if absent), creates the `compras`/`items_compra` rows via the same `crearCompra` every other payment method uses (`metodo_pago: "stripe"`), creates the Stripe Checkout Session (line items from the cart, MXN, `metadata.compraId`), records `stripe_session_id` on the order (`attachStripeSession`), and returns `{ url }` for the client to redirect to.
- `app/api/stripe-webhook/route.ts` — separate endpoint from `app/api/telegram-webhook/route.ts`; verifies the Stripe signature against the raw request body (`req.text()` — App Router Route Handlers never auto-parse bodies, so no special config is needed here unlike the old Pages Router) and calls `confirmarCompra()` on `checkout.session.completed`. The sole source of truth for a Stripe order's `pagada` status.
- `components/tienda/success-client.tsx` / `app/success/page.tsx` — mirrors `CheckoutModal`'s "pendiente" → "confirmado"/"rechazada" screens as a full page instead of a modal step, for the Stripe redirect-back flow. Subscribes to the same `subscribeToCompra` Realtime channel.
- `components/tienda/cancel-client.tsx` / `app/cancel/page.tsx` — static "pago cancelado" page for Stripe's `cancel_url`.
- `app/mis-compras/page.tsx` — now a Server Component: calls `getSession()` and, if logged in, `getComprasByUserId(user.id)`, rendering `components/tienda/mis-compras-client.tsx` (a client component) with the fetched data; if not logged in, it renders an inline prompt linking to `/ingresar?redirect=/mis-compras` (no redirect, unlike `/cuenta`). Uses the same `<TiendaNavbar>` as `/` (cart icon routes to `/` instead of opening a drawer, since cart state isn't shared across routes).
- `components/canje/redemption-wizard.tsx` — the 6-step canje asistente (see "Checkout & redemption flow" above for theming rules). Local state: `step`, a `completed` map for the per-step "Ya completé este paso" checkboxes, and a simulated download progress for step 5. Step transitions animate via `framer-motion` `AnimatePresence`; the step-6 confetti (`Confetti` in the same file) randomizes its particles inside a `useEffect`, not during render — a `useMemo`/render-time `Math.random()` call trips the `react-hooks/purity` lint rule.
- `components/canje/redemption-wizard-modal.tsx` — fixed-position overlay (same black→wine gradient as the non-embedded wizard) wrapping `<RedemptionWizard embedded />`; close button is `fixed` to the viewport corner rather than anchored to the content box, specifically so it can't collide with the wizard's own "Paso X de 6 / NN%" header row.
- `components/canje/game-info-card.tsx` — the persistent sidebar-on-desktop/stacked-on-mobile card (nombre, imagen, "Pagado", "Región: Japón", code visible with a copy button from step 1 on — canjear is opt-in, not a gate on the code). Pure presentational, driven entirely by props from `RedemptionWizard`.
- `components/canje/faq-accordion.tsx` / `support-card.tsx` — static FAQ content and the support contact card (WhatsApp `wa.me` + `mailto:` links are real, pointing at placeholder contact info in `lib/support.ts`; "Chat en vivo" is an intentionally disabled button since no live-chat provider is wired up).

**Orphaned components (present in the tree, not imported from any route):** `components/dashboard/recent-activity.tsx` and `components/formularios/formularios-view.tsx` (the old localStorage-driven form-field editor, key `fm_form_fields`). Confirm with a repo-wide import search before assuming either is live.
