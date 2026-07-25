# Login y registro de clientes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add real email+password accounts for storefront customers (separate
from the admin's Supabase-Auth login), gate `/mis-compras` and checkout
behind a session, and link paid orders to an account.

**Architecture:** A custom JWT session (signed with `jose`, stored in an
httpOnly cookie named `session`) backed by the existing `public.users`
Supabase table, accessed only through the service-role client
(`lib/supabase-admin.ts`) — never the anon client, since `users.password_hash`
must never be reachable with the anon key. Two entry points share the same
business-logic functions (`registerUser`/`loginUser` in
`lib/auth-actions.ts`): full-page Server Actions for the standalone
`/registro` and `/ingresar` pages, and JSON Route Handlers for the
login/register form embedded directly inside `CheckoutModal` (so the
in-memory cart isn't lost to a page navigation). Session state is read once
per request in the root layout and broadcast to Client Components (the nav,
the checkout modal) via a small React context.

**Tech Stack:** Next.js 16 App Router (Server Actions, Route Handlers,
`cookies()`), React 19 (`useActionState`), `bcryptjs`, `jose`, Supabase
(`@supabase/supabase-js`, service-role client).

## Global Constraints

- **No test framework is configured in this repo** (`CLAUDE.md`: "No test
  suite is configured.") — do not add one. Every task's "test" steps use
  `npx tsc --noEmit`, `npm run lint`, `npm run build`, and manual
  verification against the actual `next dev` server (via `curl` and/or a
  browser) instead of an automated test runner. This mirrors how the rest
  of this repo is verified.
- The admin panel's login (`/login` → `/PANEL_SECRETO`, Supabase Auth) is
  never touched by any task in this plan.
- `public.users` RLS must end up with **zero policies** for `anon` /
  `authenticated` — all access goes through `lib/supabase-admin.ts`.
- Every new page/component that needs the site's dark storefront chrome
  reuses `components/tienda/tienda-navbar.tsx` and the existing
  `bg-[#07060b]` / `rounded-3xl border-white/10 bg-white/5` / violet→fuchsia
  gradient button conventions already used in `checkout-modal.tsx`.
- **Prerequisite for any task that hits the database:** the migration from
  Task 1 must have been pasted into the Supabase SQL Editor and run. Tasks
  below call this out again wherever it specifically matters.
- Full design context lives in
  `docs/superpowers/specs/2026-07-25-auth-clientes-design.md` — read it if
  anything below is unclear.

---

### Task 1: Dependencies, env var, DB migration

**Files:**
- Modify: `package.json` (via `npm install`)
- Modify: `.env.local` (not committed to git)
- Modify: `CLAUDE.md` (Environment section)
- Create: `supabase/migrations/2026-07-25-auth-clientes.sql`

**Interfaces:**
- Produces: `process.env.SESSION_SECRET` (consumed by Task 2's
  `lib/auth.ts`); `public.users` with RLS enabled and zero policies;
  `compras.user_id uuid` column (consumed by Task 10's `lib/compras.ts`).

- [ ] **Step 1: Install `bcryptjs` and `jose`**

Run:
```bash
npm install bcryptjs jose
```

- [ ] **Step 2: Confirm `bcryptjs` ships its own types**

Run:
```bash
grep -n '"types"' node_modules/bcryptjs/package.json
```
Expected: a line pointing at a `.d.ts` file. If nothing prints, run
`npm install -D @types/bcryptjs` instead and note it here.

- [ ] **Step 3: Generate and append `SESSION_SECRET` to `.env.local`**

Run:
```bash
SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
printf '\nSESSION_SECRET=%s\n' "$SECRET" >> .env.local
grep SESSION_SECRET .env.local
```
Expected: a `SESSION_SECRET=...` line printed back.

- [ ] **Step 4: Document `SESSION_SECRET` in `CLAUDE.md`**

In the `## Environment` code block, add this line after
`TELEGRAM_PAYMENT_NUMBER=`:
```
SESSION_SECRET=             # random 32+ byte secret signing customer session JWTs (lib/auth.ts) — generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
```

- [ ] **Step 5: Write the migration file**

Create `supabase/migrations/2026-07-25-auth-clientes.sql`:
```sql
-- public.users already exists (id, email, password_hash, name, created_at).
-- Lock it down completely: password_hash must never be reachable with the
-- anon key. All access goes through the service-role client
-- (lib/supabase-admin.ts), same pattern as codigos_juego.
alter table users enable row level security;
-- Deliberately no policies for anon/authenticated.

create unique index if not exists users_email_lower_idx
  on public.users (lower(email));

-- Links a paid order to the account that was logged in when it was placed.
-- Nullable: anonymous/legacy orders keep working.
alter table compras
  add column if not exists user_id uuid references public.users(id);
```

- [ ] **Step 6: Run the migration in Supabase**

Copy the contents of `supabase/migrations/2026-07-25-auth-clientes.sql` into
the Supabase project's SQL Editor and run it. Confirm in the Supabase
dashboard: Table Editor → `users` → RLS is enabled with 0 policies; `compras`
now has a `user_id` column.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json CLAUDE.md supabase/migrations/2026-07-25-auth-clientes.sql
git commit -m "Agrega dependencias, SESSION_SECRET y migración para cuentas de clientes"
```
(`.env.local` is gitignored — do not add it.)

---

### Task 2: `lib/auth.ts` — session/crypto core utilities

**Files:**
- Create: `lib/auth.ts`

**Interfaces:**
- Consumes: `process.env.SESSION_SECRET` (Task 1); `supabaseAdmin` from
  `lib/supabase-admin.ts` (already exists).
- Produces: `hashPassword(password: string): Promise<string>`;
  `verifyPassword(password: string, hash: string): Promise<boolean>`;
  `createSessionToken(userId: string): Promise<string>`;
  `verifySessionToken(token: string): Promise<{ userId: string } | null>`;
  `setSessionCookie(token: string): Promise<void>`;
  `clearSessionCookie(): Promise<void>`;
  `getSession(): Promise<SessionUser | null>`; `type SessionUser = { id:
  string; email: string; name: string | null }`;
  `isSafeRedirectPath(path: unknown): path is string`. Used by Task 3
  (`lib/auth-actions.ts`), Task 4 (`lib/session-context.tsx` type-only),
  Task 5 (`lib/session-actions.ts`, `app/actions/logout.ts`), Task 7/8/9/11
  (page Server Components), Task 12 (route handlers).

- [ ] **Step 1: Write `lib/auth.ts`**

```ts
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

import { supabaseAdmin } from "@/lib/supabase-admin";

const COOKIE_NAME = "session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 días

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET no está definido en las variables de entorno.");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<{ userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId !== "string") return null;
    return { userId: payload.userId };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
};

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified) return null;

  const { data, error } = await supabaseAdmin
    .from("users")
    .select("id, email, name")
    .eq("id", verified.userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as SessionUser;
}

// Prevents open-redirect: only relative, same-site paths are ever honored
// for the `?redirect=` query param on /ingresar.
export function isSafeRedirectPath(path: unknown): path is string {
  return (
    typeof path === "string" &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("://")
  );
}
```

- [ ] **Step 2: Verify with a throwaway script (no `next/headers` calls)**

Create `/tmp/verify-auth-core.mjs` — plain JS re-implementation calling the
same `bcryptjs`/`jose` APIs, just to sanity-check the hashing/JWT round trip
before wiring it into Next.js (this file is never part of the repo):

```bash
cat > /tmp/verify-auth-core.mjs << 'EOF'
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode("test-secret-at-least-32-bytes-long!!");

const hash = await bcrypt.hash("hunter2", 10);
console.log("hash starts with $2:", hash.startsWith("$2"));
console.log("verify correct:", await bcrypt.compare("hunter2", hash));
console.log("verify wrong:", await bcrypt.compare("wrong", hash));

const token = await new SignJWT({ userId: "abc-123" })
  .setProtectedHeader({ alg: "HS256" })
  .setIssuedAt()
  .setExpirationTime("7d")
  .sign(secret);

const { payload } = await jwtVerify(token, secret);
console.log("payload.userId:", payload.userId);
EOF
node /tmp/verify-auth-core.mjs
```
Expected output:
```
hash starts with $2: true
verify correct: true
verify wrong: false
payload.userId: abc-123
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors mentioning `lib/auth.ts`.

- [ ] **Step 4: Commit**

```bash
git add lib/auth.ts
git commit -m "Agrega lib/auth.ts: hashing de contraseñas y sesión JWT en cookie"
```

---

### Task 3: `lib/auth-actions.ts` — register/login business logic

**Files:**
- Create: `lib/auth-actions.ts`

**Interfaces:**
- Consumes: `hashPassword`, `verifyPassword`, `createSessionToken` from
  `lib/auth.ts` (Task 2); `supabaseAdmin` from `lib/supabase-admin.ts`.
- Produces: `type AuthResult = { ok: true; userId: string; token: string } |
  { ok: false; error: string }`; `registerUser(input: { email: string;
  password: string; confirmPassword: string; usuario: string }):
  Promise<AuthResult>`; `loginUser(input: { email: string; password: string
  }): Promise<AuthResult>`. Consumed by Task 7 (`app/registro/actions.ts`),
  Task 8 (`app/ingresar/actions.ts`), Task 12 (both JSON route handlers).

- [ ] **Step 1: Write `lib/auth-actions.ts`**

```ts
import { supabaseAdmin } from "@/lib/supabase-admin";
import { hashPassword, verifyPassword, createSessionToken } from "@/lib/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_LOGIN_ERROR = "Email o contraseña incorrectos.";

export type AuthResult =
  | { ok: true; userId: string; token: string }
  | { ok: false; error: string };

type UserRow = { id: string; email: string; password_hash: string };

export async function registerUser(input: {
  email: string;
  password: string;
  confirmPassword: string;
  usuario: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const usuario = input.usuario.trim();

  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Ingresa un correo válido." };
  }
  if (usuario === "") {
    return { ok: false, error: "Ingresa un nombre de usuario." };
  }
  if (input.password.length < 8) {
    return { ok: false, error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (input.password !== input.confirmPassword) {
    return { ok: false, error: "Las contraseñas no coinciden." };
  }

  const { data: existing, error: lookupError } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (lookupError) {
    console.error(lookupError);
    return { ok: false, error: "No se pudo crear la cuenta. Intenta de nuevo." };
  }
  if (existing) {
    return { ok: false, error: "Ese correo ya está registrado." };
  }

  const passwordHash = await hashPassword(input.password);

  const { data: created, error: insertError } = await supabaseAdmin
    .from("users")
    .insert({ email, password_hash: passwordHash, name: usuario })
    .select("id")
    .single();

  if (insertError || !created) {
    console.error(insertError);
    return { ok: false, error: "No se pudo crear la cuenta. Intenta de nuevo." };
  }

  const token = await createSessionToken(created.id as string);
  return { ok: true, userId: created.id as string, token };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();

  const { data, error } = await supabaseAdmin
    .from("users")
    .select("id, email, password_hash")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    console.error(error);
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }
  if (!data) {
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }

  const user = data as UserRow;
  const valid = await verifyPassword(input.password, user.password_hash);
  if (!valid) {
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }

  const token = await createSessionToken(user.id);
  return { ok: true, userId: user.id, token };
}
```

- [ ] **Step 2: Verify against the real Supabase project**

Requires Task 1's migration to already be applied. Create a temporary route
to exercise this from the running app (deleted in the last step below):

```bash
mkdir -p app/api/_verify-auth-actions
cat > app/api/_verify-auth-actions/route.ts << 'EOF'
import { NextResponse } from "next/server";
import { registerUser, loginUser } from "@/lib/auth-actions";

export async function GET() {
  const email = `verify-${Date.now()}@example.com`;
  const reg = await registerUser({
    email,
    password: "correcthorse",
    confirmPassword: "correcthorse",
    usuario: "Verificador",
  });
  const loginOk = reg.ok
    ? await loginUser({ email, password: "correcthorse" })
    : null;
  const loginWrong = reg.ok
    ? await loginUser({ email, password: "wrongpass" })
    : null;
  const dupe = reg.ok
    ? await registerUser({
        email,
        password: "correcthorse",
        confirmPassword: "correcthorse",
        usuario: "Otra vez",
      })
    : null;

  return NextResponse.json({ reg, loginOk, loginWrong, dupe });
}
EOF
npm run dev &
sleep 4
curl -s http://localhost:3000/api/_verify-auth-actions | python3 -m json.tool
kill %1
rm -rf app/api/_verify-auth-actions
```
Expected in the JSON: `reg.ok: true`; `loginOk.ok: true` with the same
`userId` as `reg`; `loginWrong.ok: false` with the generic error message;
`dupe.ok: false` with `"Ese correo ya está registrado."`.

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors mentioning `lib/auth-actions.ts`.

- [ ] **Step 4: Commit**

```bash
git add lib/auth-actions.ts
git commit -m "Agrega lib/auth-actions.ts: registerUser y loginUser"
```

---

### Task 4: Session context + wire into root layout

**Files:**
- Create: `lib/session-context.tsx`
- Modify: `app/layout.tsx`

**Interfaces:**
- Consumes: `type SessionUser` and `getSession()` from `lib/auth.ts` (Task
  2).
- Produces: `SessionProvider({ user, children })` (client);
  `useSessionUser(): SessionUser | null` (client hook). Consumed by Task 6
  (`tienda-navbar.tsx`) and Task 13 (`checkout-modal.tsx`).

- [ ] **Step 1: Write `lib/session-context.tsx`**

```tsx
"use client";

import { createContext, useContext } from "react";

import type { SessionUser } from "@/lib/auth";

const SessionContext = createContext<SessionUser | null>(null);

export function SessionProvider({
  user,
  children,
}: {
  user: SessionUser | null;
  children: React.ReactNode;
}) {
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

export function useSessionUser(): SessionUser | null {
  return useContext(SessionContext);
}
```

- [ ] **Step 2: Wire it into `app/layout.tsx`**

Current file:
```tsx
import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "NeoCodes — Tienda de códigos digitales",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${manrope.variable} antialiased`}>
        {children}
        <Analytics />
        <Script id="clarity-script" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "xs3wn78cvn");`}
        </Script>
      </body>
    </html>
  );
}
```

Replace with:
```tsx
import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";

import "./globals.css";
import { getSession } from "@/lib/auth";
import { SessionProvider } from "@/lib/session-context";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "NeoCodes — Tienda de códigos digitales",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSession();

  return (
    <html lang="es">
      <body className={`${manrope.variable} antialiased`}>
        <SessionProvider user={user}>{children}</SessionProvider>
        <Analytics />
        <Script id="clarity-script" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "xs3wn78cvn");`}
        </Script>
      </body>
    </html>
  );
}
```

Note: calling `getSession()` (which uses `cookies()`) in the root layout
opts **every** route into dynamic rendering — `npm run build`'s route list
will show `ƒ` instead of `○` for routes that used to be static (`/`,
`/online`, `/referidos`, `/PANEL_SECRETO`, `/login`). This is expected and
was approved as part of the design (session must be known server-side for
the nav); it is not a regression to "fix" in a later task.

- [ ] **Step 3: Type-check and build**

Run: `npx tsc --noEmit && npm run build`
Expected: both succeed. The build's route table will show `ƒ` for
previously-static routes — expected per the note above.

- [ ] **Step 4: Commit**

```bash
git add lib/session-context.tsx app/layout.tsx
git commit -m "Expone la sesión de cliente al árbol vía SessionProvider"
```

---

### Task 5: Logout action + checkout's session-id helper

**Files:**
- Create: `app/actions/logout.ts`
- Create: `lib/session-actions.ts`

**Interfaces:**
- Consumes: `clearSessionCookie`, `getSession` from `lib/auth.ts` (Task 2).
- Produces: `logoutAction(): Promise<void>` (importable directly from
  Client Components — consumed by Task 6's nav and Task 9's `/cuenta`);
  `getSessionUserId(): Promise<string | null>` (consumed by Task 13's
  `checkout-modal.tsx`).

- [ ] **Step 1: Write `app/actions/logout.ts`**

```ts
"use server";

import { redirect } from "next/navigation";

import { clearSessionCookie } from "@/lib/auth";

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/");
}
```

- [ ] **Step 2: Write `lib/session-actions.ts`**

A dedicated file with the file-level `"use server"` directive is required
for a Server Function to be importable directly into a Client Component
(see `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-server.md`,
"Using Server Functions in a Client Component") — this is why it's not just
another export on `lib/auth.ts`.

```ts
"use server";

import { getSession } from "@/lib/auth";

export async function getSessionUserId(): Promise<string | null> {
  const session = await getSession();
  return session?.id ?? null;
}
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors mentioning either new file.

- [ ] **Step 4: Commit**

```bash
git add app/actions/logout.ts lib/session-actions.ts
git commit -m "Agrega logoutAction y getSessionUserId"
```

---

### Task 6: Session-aware storefront nav

**Files:**
- Modify: `components/tienda/tienda-navbar.tsx`

**Interfaces:**
- Consumes: `useSessionUser()` from `lib/session-context.tsx` (Task 4);
  `logoutAction` from `app/actions/logout.ts` (Task 5).

- [ ] **Step 1: Add the imports and session read**

At the top of `components/tienda/tienda-navbar.tsx`, after the existing
imports, add:
```tsx
import { LogIn, LogOut } from "lucide-react";

import { useSessionUser } from "@/lib/session-context";
import { logoutAction } from "@/app/actions/logout";
```

Inside `TiendaNavbar`, right after `const pathname = usePathname();`, add:
```tsx
const user = useSessionUser();
const isCuenta = pathname?.startsWith("/cuenta");
const isIngresar = pathname?.startsWith("/ingresar");
const loginHref = `/ingresar?redirect=${encodeURIComponent(pathname ?? "/")}`;
```

- [ ] **Step 2: Add the desktop nav links**

Find the desktop `<nav className="hidden shrink-0 items-center gap-1 lg:flex">`
block. Right after the closing `</Link>` of the "Nintendo Switch Online"
link (and before the block's closing `</nav>`), add:
```tsx
            {user ? (
              <>
                <Link href="/cuenta" className={navLinkClass(isCuenta)}>
                  Mi cuenta
                </Link>
                <button
                  onClick={() => logoutAction()}
                  className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium text-white/60 transition hover:text-white"
                >
                  <LogOut size={14} />
                  Cerrar sesión
                </button>
              </>
            ) : (
              <Link
                href={loginHref}
                className={`flex items-center gap-1.5 ${navLinkClass(isIngresar)}`}
              >
                <LogIn size={14} />
                Iniciar sesión
              </Link>
            )}
```

- [ ] **Step 3: Mirror it in the mobile menu**

Find the mobile `<nav className="flex flex-col gap-1">` block. Right after
its "Nintendo Switch Online" `</Link>` (and before the block's closing
`</nav>`), add:
```tsx
              {user ? (
                <>
                  <Link
                    href="/cuenta"
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass(isCuenta)}
                  >
                    Mi cuenta
                  </Link>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      logoutAction();
                    }}
                    className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-left text-sm font-medium text-white/60 transition hover:text-white"
                  >
                    <LogOut size={14} />
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <Link
                  href={loginHref}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-1.5 ${navLinkClass(isIngresar)}`}
                >
                  <LogIn size={14} />
                  Iniciar sesión
                </Link>
              )}
```

- [ ] **Step 4: Type-check and lint**

Run: `npx tsc --noEmit && npm run lint`
Expected: no new errors (the pre-existing 12 errors/5 warnings in unrelated
files are expected — see the route-restructuring task's notes).

- [ ] **Step 5: Commit**

```bash
git add components/tienda/tienda-navbar.tsx
git commit -m "Muestra estado de sesión (Iniciar sesión / Mi cuenta) en el nav de la tienda"
```

---

### Task 7: `/registro`

**Files:**
- Create: `app/registro/actions.ts`
- Create: `components/auth/registro-form.tsx`
- Create: `app/registro/page.tsx`

**Interfaces:**
- Consumes: `registerUser` from `lib/auth-actions.ts` (Task 3);
  `setSessionCookie`, `getSession` from `lib/auth.ts` (Task 2);
  `TiendaNavbar` (existing).
- Produces: `registerAction(prevState, formData)`; page at `/registro`.

- [ ] **Step 1: Write `app/registro/actions.ts`**

```ts
"use server";

import { redirect } from "next/navigation";

import { registerUser } from "@/lib/auth-actions";
import { setSessionCookie } from "@/lib/auth";

export type RegistroState = { error: string } | null;

export async function registerAction(
  _prevState: RegistroState,
  formData: FormData
): Promise<RegistroState> {
  const result = await registerUser({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
    usuario: String(formData.get("usuario") ?? ""),
  });

  if (!result.ok) {
    return { error: result.error };
  }

  await setSessionCookie(result.token);
  redirect("/cuenta");
}
```

- [ ] **Step 2: Write `components/auth/registro-form.tsx`**

```tsx
"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { registerAction, type RegistroState } from "@/app/registro/actions";
import type { Currency } from "@/lib/currency";

const initialState: RegistroState = null;

export function RegistroForm() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState<Currency>("MXN");
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  return (
    <main className="min-h-screen bg-[#07060b] text-white">
      <TiendaNavbar
        search={search}
        onSearchChange={setSearch}
        cartCount={0}
        onOpenCart={() => router.push("/")}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      <div className="flex justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
          <h1 className="text-2xl font-bold text-white">Crear cuenta</h1>
          <p className="mt-1 text-sm text-white/50">
            Regístrate para ver tus compras y comprar más rápido.
          </p>

          <form action={formAction} className="mt-6 space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="email">
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="tu@correo.com"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="usuario">
                Usuario
              </label>
              <input
                id="usuario"
                name="usuario"
                type="text"
                required
                autoComplete="username"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="Cómo quieres que te llamemos"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="password">
                Contraseña
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="Mínimo 8 caracteres"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="confirmPassword">
                Confirmar contraseña
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="Repite tu contraseña"
              />
            </div>

            {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-40"
            >
              {pending ? "Creando cuenta…" : "Crear cuenta"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-white/50">
            ¿Ya tienes cuenta?{" "}
            <Link href="/ingresar" className="font-medium text-white underline">
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Write `app/registro/page.tsx`**

```tsx
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { RegistroForm } from "@/components/auth/registro-form";

export default async function RegistroPage() {
  const user = await getSession();
  if (user) redirect("/cuenta");

  return <RegistroForm />;
}
```

- [ ] **Step 4: Type-check and build**

Run: `npx tsc --noEmit && npm run build`
Expected: both succeed; route table includes `/registro`.

- [ ] **Step 5: Manual verification against the dev server**

Requires Task 1's migration applied.
```bash
npm run dev &
sleep 4
curl -s -c /tmp/cookies.txt -o /dev/null -w "%{http_code}\n" http://localhost:3000/registro
curl -s -c /tmp/cookies.txt -o /dev/null -w "%{http_code} -> %{redirect_url}\n" \
  -X POST http://localhost:3000/registro \
  --data-urlencode "email=plan-verify-$(date +%s)@example.com" \
  --data-urlencode "usuario=Plan Verify" \
  --data-urlencode "password=correcthorse" \
  --data-urlencode "confirmPassword=correcthorse"
kill %1
```
Expected: first `curl` → `200`. Second `curl` → `303` (or `302`/`307`
depending on Next's redirect status for Server Actions) with
`redirect_url` ending in `/cuenta`, and `session=` present in
`/tmp/cookies.txt`.

- [ ] **Step 6: Commit**

```bash
git add app/registro/actions.ts components/auth/registro-form.tsx app/registro/page.tsx
git commit -m "Agrega /registro"
```

---

### Task 8: `/ingresar`

**Files:**
- Create: `app/ingresar/actions.ts`
- Create: `components/auth/ingresar-form.tsx`
- Create: `app/ingresar/page.tsx`

**Interfaces:**
- Consumes: `loginUser` from `lib/auth-actions.ts` (Task 3);
  `setSessionCookie`, `getSession`, `isSafeRedirectPath` from `lib/auth.ts`
  (Task 2); `TiendaNavbar` (existing).
- Produces: `loginAction(prevState, formData)`; page at `/ingresar`,
  honoring `?redirect=`.

- [ ] **Step 1: Write `app/ingresar/actions.ts`**

```ts
"use server";

import { redirect } from "next/navigation";

import { loginUser } from "@/lib/auth-actions";
import { setSessionCookie, isSafeRedirectPath } from "@/lib/auth";

export type IngresarState = { error: string } | null;

export async function loginAction(
  _prevState: IngresarState,
  formData: FormData
): Promise<IngresarState> {
  const result = await loginUser({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (!result.ok) {
    return { error: result.error };
  }

  await setSessionCookie(result.token);

  const redirectTo = formData.get("redirect");
  redirect(isSafeRedirectPath(redirectTo) ? redirectTo : "/cuenta");
}
```

- [ ] **Step 2: Write `components/auth/ingresar-form.tsx`**

```tsx
"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { loginAction, type IngresarState } from "@/app/ingresar/actions";
import type { Currency } from "@/lib/currency";

const initialState: IngresarState = null;

export function IngresarForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState<Currency>("MXN");
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <main className="min-h-screen bg-[#07060b] text-white">
      <TiendaNavbar
        search={search}
        onSearchChange={setSearch}
        cartCount={0}
        onOpenCart={() => router.push("/")}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      <div className="flex justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
          <h1 className="text-2xl font-bold text-white">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-white/50">Entra a tu cuenta para ver tus compras.</p>

          <form action={formAction} className="mt-6 space-y-4">
            <input type="hidden" name="redirect" value={redirectTo} />

            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="email">
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="tu@correo.com"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="password">
                Contraseña
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="••••••••"
              />
            </div>

            {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-40"
            >
              {pending ? "Entrando…" : "Entrar"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-white/50">
            ¿No tienes cuenta?{" "}
            <Link href="/registro" className="font-medium text-white underline">
              Regístrate
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Write `app/ingresar/page.tsx`**

```tsx
import { redirect } from "next/navigation";

import { getSession, isSafeRedirectPath } from "@/lib/auth";
import { IngresarForm } from "@/components/auth/ingresar-form";

export default async function IngresarPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect: redirectParam } = await searchParams;
  const redirectTo = isSafeRedirectPath(redirectParam) ? redirectParam : "/cuenta";

  const user = await getSession();
  if (user) redirect(redirectTo);

  return <IngresarForm redirectTo={redirectTo} />;
}
```

- [ ] **Step 4: Type-check and build**

Run: `npx tsc --noEmit && npm run build`
Expected: both succeed; route table includes `/ingresar`.

- [ ] **Step 5: Manual verification against the dev server**

Requires Task 1's migration applied and reuses the account created in
Task 7 Step 5 (adjust the email below to match one you registered).
```bash
npm run dev &
sleep 4
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/ingresar?redirect=/mis-compras"
curl -s -c /tmp/cookies2.txt -o /dev/null -w "%{http_code} -> %{redirect_url}\n" \
  -X POST http://localhost:3000/ingresar \
  --data-urlencode "email=<el email que registraste en la tarea 7>" \
  --data-urlencode "password=correcthorse" \
  --data-urlencode "redirect=/mis-compras"
kill %1
```
Expected: first `curl` → `200`. Second → redirect status with
`redirect_url` ending in `/mis-compras` (proving the `?redirect=` param is
honored), and a `session=` cookie in `/tmp/cookies2.txt`.

- [ ] **Step 6: Commit**

```bash
git add app/ingresar/actions.ts components/auth/ingresar-form.tsx app/ingresar/page.tsx
git commit -m "Agrega /ingresar con soporte para ?redirect="
```

---

### Task 9: `/cuenta`

**Files:**
- Create: `app/cuenta/page.tsx`
- Create: `components/cuenta/cuenta-client.tsx`

**Interfaces:**
- Consumes: `getSession` from `lib/auth.ts` (Task 2); `logoutAction` from
  `app/actions/logout.ts` (Task 5); `TiendaNavbar` (existing).

- [ ] **Step 1: Write `app/cuenta/page.tsx`**

```tsx
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { CuentaClient } from "@/components/cuenta/cuenta-client";

export default async function CuentaPage() {
  const user = await getSession();
  if (!user) redirect("/ingresar?redirect=/cuenta");

  return <CuentaClient email={user.email} />;
}
```

- [ ] **Step 2: Write `components/cuenta/cuenta-client.tsx`**

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { logoutAction } from "@/app/actions/logout";
import type { Currency } from "@/lib/currency";

export function CuentaClient({ email }: { email: string }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState<Currency>("MXN");

  return (
    <main className="min-h-screen bg-[#07060b] text-white">
      <TiendaNavbar
        search={search}
        onSearchChange={setSearch}
        cartCount={0}
        onOpenCart={() => router.push("/")}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      <div className="mx-auto max-w-md px-6 py-10">
        <h1 className="text-3xl font-bold">Mi cuenta</h1>

        <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
          <p className="text-xs uppercase tracking-wide text-white/40">Correo electrónico</p>
          <p className="mt-1 text-white">{email}</p>

          <Link
            href="/mis-compras"
            className="mt-6 block rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-center text-sm font-medium text-white transition hover:bg-white/10"
          >
            Ver mis compras
          </Link>

          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-2xl bg-white/10 px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/20 hover:text-white"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Type-check and build**

Run: `npx tsc --noEmit && npm run build`
Expected: both succeed; route table includes `/cuenta`.

- [ ] **Step 4: Manual verification**

Requires Task 1's migration applied and the cookie jar from Task 8 Step 5
(`/tmp/cookies2.txt`, from a successful login).
```bash
npm run dev &
sleep 4
curl -s -o /dev/null -w "logueado: %{http_code}\n" -b /tmp/cookies2.txt http://localhost:3000/cuenta
curl -s -o /dev/null -w "sin sesión: %{http_code} -> %{redirect_url}\n" http://localhost:3000/cuenta
kill %1
```
Expected: `logueado: 200`; `sin sesión:` a redirect status with
`redirect_url` ending in `/ingresar?redirect=%2Fcuenta` (or `/cuenta`
unencoded, depending on how curl reports it).

- [ ] **Step 5: Commit**

```bash
git add app/cuenta/page.tsx components/cuenta/cuenta-client.tsx
git commit -m "Agrega /cuenta"
```

---

### Task 10: Link `compras` to `users` in `lib/compras.ts`

**Files:**
- Modify: `lib/compras.ts`

**Interfaces:**
- Consumes: `compras.user_id` column (Task 1).
- Produces: `crearCompra(items, metodoPago, total, contacto, userId: string
  | null)` (signature change — was 4 args, now 5); `getComprasByUserId(
  userId: string): Promise<Compra[]>`. Consumed by Task 11
  (`app/mis-compras/page.tsx`) and Task 13 (`checkout-modal.tsx`).

- [ ] **Step 1: Add `userId` to `crearCompra`'s insert**

In `lib/compras.ts`, change:
```ts
export async function crearCompra(
  items: ItemCompraInput[],
  metodoPago: MetodoPago,
  total: number,
  contacto: { nombre: string; telefono: string }
): Promise<Compra | null> {
  const { data: compraRow, error } = await supabase
    .from("compras")
    .insert({
      metodo_pago: metodoPago,
      total,
      estado: "pendiente_confirmacion",
      contacto_nombre: contacto.nombre,
      contacto_telefono: contacto.telefono,
    })
```
to:
```ts
export async function crearCompra(
  items: ItemCompraInput[],
  metodoPago: MetodoPago,
  total: number,
  contacto: { nombre: string; telefono: string },
  userId: string | null
): Promise<Compra | null> {
  const { data: compraRow, error } = await supabase
    .from("compras")
    .insert({
      metodo_pago: metodoPago,
      total,
      estado: "pendiente_confirmacion",
      contacto_nombre: contacto.nombre,
      contacto_telefono: contacto.telefono,
      user_id: userId,
    })
```

- [ ] **Step 2: Add `getComprasByUserId`**

Right after the existing `getMisCompras` function in `lib/compras.ts`, add:
```ts
export async function getComprasByUserId(userId: string): Promise<Compra[]> {
  const { data, error } = await supabase
    .from("compras")
    .select("*, items_compra(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !data) {
    if (error) console.error(error);
    return [];
  }
  return (data as CompraRow[]).map(mapCompraRow);
}
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: errors pointing at every current call site of `crearCompra` that
still passes only 4 arguments (there is exactly one, in
`components/tienda/checkout-modal.tsx` — fixed in Task 13). This is
expected at this point in the plan; do not fix it here.

- [ ] **Step 4: Commit**

```bash
git add lib/compras.ts
git commit -m "Vincula compras a una cuenta (compras.user_id) y agrega getComprasByUserId"
```

---

### Task 11: Rewrite `/mis-compras` as a Server Component

**Files:**
- Modify: `app/mis-compras/page.tsx` (rewritten from client to Server
  Component)
- Create: `components/tienda/mis-compras-client.tsx`

**Interfaces:**
- Consumes: `getSession` from `lib/auth.ts` (Task 2); `getComprasByUserId`
  from `lib/compras.ts` (Task 10).

- [ ] **Step 1: Create `components/tienda/mis-compras-client.tsx`**

This is the current `app/mis-compras/page.tsx` content, moved verbatim
apart from: the component is renamed `MisComprasClient`, takes
`initialCompras` as a prop instead of calling `getMisCompras()` in a
`useEffect`, and drops the now-unneeded `loading` state.

```tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, XCircle, MessageCircle } from "lucide-react";

import {
  getCompra,
  subscribeToCompra,
  type Compra,
  type ItemCompra,
} from "@/lib/compras";
import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { PurchaseSummaryList } from "@/components/tienda/purchase-summary-card";
import { RedemptionWizardModal } from "@/components/canje/redemption-wizard-modal";
import { formatPrice, type Currency } from "@/lib/currency";
import { SUPPORT_WHATSAPP } from "@/lib/support";

function OrderSection({
  compra,
  onUpdate,
  onCanjear,
}: {
  compra: Compra;
  onUpdate: (compra: Compra) => void;
  onCanjear: (item: ItemCompra) => void;
}) {
  useEffect(() => {
    if (compra.estado !== "pendiente_confirmacion") return;
    return subscribeToCompra(compra.id, async () => {
      const actualizada = await getCompra(compra.id);
      if (actualizada) onUpdate(actualizada);
    });
  }, [compra.id, compra.estado, onUpdate]);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-sm text-white/40">
        <span>
          Orden #{compra.id.slice(0, 8)} · {new Date(compra.createdAt).toLocaleDateString("es-MX")}
        </span>
        <span>{formatPrice(compra.total, "MXN")}</span>
      </div>

      {compra.estado === "pendiente_confirmacion" && (
        <div className="rounded-3xl border border-dashed border-white/15 bg-white/5 p-6 text-center">
          <Clock size={22} className="mx-auto text-amber-300" />
          <p className="mt-3 text-sm text-white/70">Pago pendiente de confirmación</p>
          <p className="mt-1 text-xs text-white/30">
            Esta tarjeta se actualiza sola en cuanto se confirme.
          </p>
        </div>
      )}

      {compra.estado === "rechazada" && (
        <div className="rounded-3xl border border-red-500/20 bg-red-500/5 p-6 text-center">
          <XCircle size={22} className="mx-auto text-red-400" />
          <p className="mt-3 text-sm text-white/70">No pudimos confirmar este pago</p>
          <a
            href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(
              `Hola, mi orden #${compra.id.slice(0, 8)} no se pudo confirmar. ¿Me ayudan?`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 underline"
          >
            <MessageCircle size={12} />
            Contactar soporte por WhatsApp
          </a>
        </div>
      )}

      {compra.estado === "pagada" && (
        <PurchaseSummaryList items={compra.items} onCanjear={onCanjear} />
      )}
    </div>
  );
}

export function MisComprasClient({ initialCompras }: { initialCompras: Compra[] }) {
  const router = useRouter();
  const [compras, setCompras] = useState<Compra[]>(initialCompras);
  const [wizardItem, setWizardItem] = useState<ItemCompra | null>(null);
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState<Currency>("MXN");

  const handleUpdate = (actualizada: Compra) => {
    setCompras((prev) => prev.map((c) => (c.id === actualizada.id ? actualizada : c)));
  };

  return (
    <main className="min-h-screen bg-[#07060b] text-white">
      <TiendaNavbar
        search={search}
        onSearchChange={setSearch}
        cartCount={0}
        onOpenCart={() => router.push("/")}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      <div className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="text-3xl font-bold">Mis compras</h1>
        <p className="mt-2 text-white/50">Tus pedidos y códigos de descarga.</p>

        {compras.length === 0 ? (
          <p className="mt-16 text-center text-white/30">Todavía no tienes compras.</p>
        ) : (
          <div className="mt-8 space-y-8">
            {compras.map((compra) => (
              <OrderSection
                key={compra.id}
                compra={compra}
                onUpdate={handleUpdate}
                onCanjear={setWizardItem}
              />
            ))}
          </div>
        )}
      </div>

      {wizardItem && (
        <RedemptionWizardModal
          juegoNombre={wizardItem.nombre}
          codigo={wizardItem.codigo ?? ""}
          imagenUrl={wizardItem.imagenUrl}
          colorInicio={wizardItem.colorInicio}
          colorFin={wizardItem.colorFin}
          plataforma={wizardItem.plataforma}
          onClose={() => setWizardItem(null)}
        />
      )}
    </main>
  );
}
```

- [ ] **Step 2: Rewrite `app/mis-compras/page.tsx`**

Replace the entire current file with:
```tsx
import Link from "next/link";

import { getSession } from "@/lib/auth";
import { getComprasByUserId } from "@/lib/compras";
import { MisComprasClient } from "@/components/tienda/mis-compras-client";

export default async function MisComprasPage() {
  const user = await getSession();

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#07060b] px-6 text-center text-white">
        <div>
          <h1 className="text-2xl font-bold">Inicia sesión para ver tus compras</h1>
          <p className="mt-2 text-white/50">
            Necesitas una cuenta para ver el historial de tus pedidos.
          </p>
          <Link
            href="/ingresar?redirect=/mis-compras"
            className="mt-6 inline-block rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-6 py-3 text-sm font-semibold transition hover:opacity-90"
          >
            Iniciar sesión
          </Link>
        </div>
      </main>
    );
  }

  const compras = await getComprasByUserId(user.id);
  return <MisComprasClient initialCompras={compras} />;
}
```

- [ ] **Step 3: Type-check and build**

Run: `npx tsc --noEmit && npm run build`
Expected: both succeed.

- [ ] **Step 4: Manual verification**

Requires Task 1's migration applied and the cookie jar from Task 8 Step 5.
```bash
npm run dev &
sleep 4
curl -s -o /dev/null -w "logueado: %{http_code}\n" -b /tmp/cookies2.txt http://localhost:3000/mis-compras
curl -s http://localhost:3000/mis-compras | grep -o "Inicia sesión para ver tus compras" || echo "(no aparece el mensaje de logueado, revisar)"
kill %1
```
Expected: `logueado: 200`; the second `curl` (no cookie) shows the
"Inicia sesión para ver tus compras" message.

- [ ] **Step 5: Commit**

```bash
git add app/mis-compras/page.tsx components/tienda/mis-compras-client.tsx
git commit -m "Convierte /mis-compras en Server Component gateado por sesión"
```

---

### Task 12: Embedded-checkout JSON auth routes

**Files:**
- Create: `app/api/auth/ingresar/route.ts`
- Create: `app/api/auth/registro/route.ts`

**Interfaces:**
- Consumes: `loginUser`, `registerUser` from `lib/auth-actions.ts` (Task
  3); `setSessionCookie` from `lib/auth.ts` (Task 2).
- Produces: `POST /api/auth/ingresar` and `POST /api/auth/registro`, both
  `NextResponse.json({ ok: true } | { ok: false, error })` — no redirect.
  Consumed by Task 13 (`checkout-modal.tsx`).

- [ ] **Step 1: Write `app/api/auth/ingresar/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";

import { loginUser } from "@/lib/auth-actions";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const result = await loginUser({ email, password });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 401 });
  }

  await setSessionCookie(result.token);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Write `app/api/auth/registro/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";

import { registerUser } from "@/lib/auth-actions";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";
  const usuario = typeof body?.usuario === "string" ? body.usuario : "";

  const result = await registerUser({ email, password, confirmPassword, usuario });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  await setSessionCookie(result.token);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors mentioning either new file.

- [ ] **Step 4: Manual verification**

Requires Task 1's migration applied.
```bash
npm run dev &
sleep 4
curl -s -c /tmp/cookies3.txt -X POST http://localhost:3000/api/auth/registro \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"plan-verify-2-$(date +%s)@example.com\",\"password\":\"correcthorse\",\"confirmPassword\":\"correcthorse\",\"usuario\":\"Plan Verify 2\"}"
echo
grep session /tmp/cookies3.txt
kill %1
```
Expected: JSON body `{"ok":true}` printed, and a `session` cookie present
in `/tmp/cookies3.txt`.

- [ ] **Step 5: Commit**

```bash
git add app/api/auth/ingresar/route.ts app/api/auth/registro/route.ts
git commit -m "Agrega rutas JSON de login/registro para el checkout embebido"
```

---

### Task 13: Require login inside `CheckoutModal`

**Files:**
- Modify: `components/tienda/checkout-modal.tsx`

**Interfaces:**
- Consumes: `useSessionUser` from `lib/session-context.tsx` (Task 4);
  `getSessionUserId` from `lib/session-actions.ts` (Task 5); the
  now-5-argument `crearCompra` from `lib/compras.ts` (Task 10); the JSON
  routes from Task 12.

- [ ] **Step 1: Update imports and the `Screen` type**

Change:
```ts
import { useEffect, useState } from "react";
```
to:
```ts
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
```

Add, alongside the other local imports:
```ts
import { useSessionUser } from "@/lib/session-context";
import { getSessionUserId } from "@/lib/session-actions";
```

Change:
```ts
type Screen = "resumen" | "pendiente" | "confirmado" | "rechazada";
```
to:
```ts
type Screen = "auth" | "resumen" | "pendiente" | "confirmado" | "rechazada";
```

- [ ] **Step 2: Gate the initial screen on session state**

Change:
```tsx
export function CheckoutModal({ items, onClose, onOrderPlaced }: CheckoutModalProps) {
  const [screen, setScreen] = useState<Screen>("resumen");
  const [metodo, setMetodo] = useState<MetodoPago | null>(null);
```
to:
```tsx
export function CheckoutModal({ items, onClose, onOrderPlaced }: CheckoutModalProps) {
  const router = useRouter();
  const user = useSessionUser();
  const [screen, setScreen] = useState<Screen>(() => (user ? "resumen" : "auth"));
  const [metodo, setMetodo] = useState<MetodoPago | null>(null);
```

- [ ] **Step 3: Add embedded-auth local state and submit handler**

Right after the existing `const [telefono, setTelefono] = useState("");`
line, add:
```tsx
  const [authMode, setAuthMode] = useState<"login" | "registro">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authUsuario, setAuthUsuario] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuthSubmit = async () => {
    setAuthError("");
    setAuthLoading(true);

    const endpoint = authMode === "login" ? "/api/auth/ingresar" : "/api/auth/registro";
    const body =
      authMode === "login"
        ? { email: authEmail, password: authPassword }
        : {
            email: authEmail,
            password: authPassword,
            confirmPassword: authConfirmPassword,
            usuario: authUsuario,
          };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setAuthLoading(false);

    if (!data.ok) {
      setAuthError(data.error ?? "No se pudo continuar. Intenta de nuevo.");
      return;
    }

    setScreen("resumen");
    router.refresh();
  };
```

- [ ] **Step 4: Pass `userId` into `crearCompra`**

Change:
```tsx
    const contacto = {
      nombre: nombre.trim(),
      telefono: `${telefonoPrefix}${telefono.replace(/\D/g, "")}`,
    };

    const nueva = await crearCompra(
      items.map((i) => ({
        juegoId: i.game.id,
        nombre: i.game.nombre,
        imagenUrl: i.game.imagen_url,
        colorInicio: i.game.color_inicio,
        colorFin: i.game.color_fin,
        plataforma: i.game.plataforma,
        precio: i.game.precio,
        qty: i.qty,
      })),
      metodo,
      total,
      contacto
    );
```
to:
```tsx
    const contacto = {
      nombre: nombre.trim(),
      telefono: `${telefonoPrefix}${telefono.replace(/\D/g, "")}`,
    };

    const userId = await getSessionUserId();

    const nueva = await crearCompra(
      items.map((i) => ({
        juegoId: i.game.id,
        nombre: i.game.nombre,
        imagenUrl: i.game.imagen_url,
        colorInicio: i.game.color_inicio,
        colorFin: i.game.color_fin,
        plataforma: i.game.plataforma,
        precio: i.game.precio,
        qty: i.qty,
      })),
      metodo,
      total,
      contacto,
      userId
    );
```

- [ ] **Step 5: Add the "auth" screen JSX**

Right after the opening
`<div className="relative w-full max-w-2xl rounded-3xl border border-white/10 bg-[#0d0a14] p-6 text-white sm:p-8">`
and its close (`X`) button, and right **before** the existing
`{screen === "resumen" && (`, add:
```tsx
        {screen === "auth" && (
          <>
            <h2 className="text-xl font-bold sm:text-2xl">
              {authMode === "login" ? "Inicia sesión para continuar" : "Crea tu cuenta para continuar"}
            </h2>
            <p className="mt-1 text-sm text-white/50">
              Necesitas una cuenta para completar tu compra y ver tus códigos después.
            </p>

            <div className="mt-6 space-y-3">
              <input
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                type="email"
                placeholder="Correo electrónico"
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />

              {authMode === "registro" && (
                <input
                  value={authUsuario}
                  onChange={(e) => setAuthUsuario(e.target.value)}
                  type="text"
                  placeholder="Usuario"
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
                />
              )}

              <input
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                type="password"
                placeholder="Contraseña"
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />

              {authMode === "registro" && (
                <input
                  value={authConfirmPassword}
                  onChange={(e) => setAuthConfirmPassword(e.target.value)}
                  type="password"
                  placeholder="Confirmar contraseña"
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
                />
              )}
            </div>

            {authError && <p className="mt-3 text-sm text-red-400">{authError}</p>}

            <button
              onClick={handleAuthSubmit}
              disabled={authLoading}
              className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-40"
            >
              {authLoading
                ? "Un momento…"
                : authMode === "login"
                  ? "Iniciar sesión"
                  : "Crear cuenta"}
            </button>

            <button
              onClick={() => {
                setAuthMode(authMode === "login" ? "registro" : "login");
                setAuthError("");
              }}
              className="mt-3 w-full text-center text-xs text-white/50 underline"
            >
              {authMode === "login" ? "¿No tienes cuenta? Crea una" : "¿Ya tienes cuenta? Inicia sesión"}
            </button>
          </>
        )}

        {screen === "resumen" && (
```
(Only the opening of the `"resumen"` block is shown above to anchor the
insertion point — do not duplicate its existing body.)

- [ ] **Step 6: Type-check, lint, and build**

Run: `npx tsc --noEmit && npm run lint && npm run build`
Expected: all three succeed with no errors introduced by this file (the
pre-existing 12 errors/5 warnings in unrelated files are expected).

- [ ] **Step 7: Manual verification**

Requires Task 1's migration applied. Start the dev server, open `/` in a
browser with no `session` cookie (private/incognito window), add a game to
the cart, open the cart drawer, click "Ir a pagar" — the modal should open
directly on the "Inicia sesión para continuar" screen (not the order
summary). Toggle to "Crea una", register with a new email, and confirm the
modal advances to the order summary screen without a page navigation and
without losing the cart items. Then check the nav — it should now say "Mi
cuenta" instead of "Iniciar sesión" (proving `router.refresh()` propagated
the new session into `SessionProvider`).

- [ ] **Step 8: Commit**

```bash
git add components/tienda/checkout-modal.tsx
git commit -m "Exige sesión en el checkout con login/registro embebido en el modal"
```

---

### Task 14: Full end-to-end pass + docs

**Files:**
- Modify: `CLAUDE.md` (routes table)

**Interfaces:** None — this task only verifies and documents.

- [ ] **Step 1: Update the routes table in `CLAUDE.md`**

Add these rows to the `### Routes` table (after the existing `/tienda/online`
row was already replaced by `/tienda/online` → `/online` in the prior
route-restructuring task — adjust the exact insertion point to match
whatever that table currently says):
```
| `/registro` | Public | Customer sign-up (email/password/usuario). Redirects to `/cuenta` if already logged in or on success. |
| `/ingresar` | Public | Customer login. Honors `?redirect=` (validated as a safe relative path) to send the buyer back where they came from — e.g. `/ingresar?redirect=/mis-compras`. |
| `/cuenta` | Auth-gated (customer session) | Minimal account page: email, "Ver mis compras", "Cerrar sesión". Redirects to `/ingresar?redirect=/cuenta` if not logged in. |
```
Also update the `/mis-compras` row to note it now requires a customer
session (not just a localStorage id list).

- [ ] **Step 2: Full static verification**

Run:
```bash
npx tsc --noEmit
npm run lint
npm run build
```
Expected: all three succeed. `npm run lint` shows the same pre-existing
12 errors / 5 warnings as `main` had before this feature (verify with
`git stash && npm run lint 2>&1 | tail -5 && git stash pop` if in doubt —
no new errors should appear).

- [ ] **Step 3: Full manual flow through the dev server**

```bash
npm run dev
```
In a browser, walk through, end to end:
1. `/` with no session → nav shows "Iniciar sesión".
2. `/registro` → create an account → lands on `/cuenta`, shows the email.
3. Nav now shows "Mi cuenta" / "Cerrar sesión".
4. `/mis-compras` → shows the empty state (no purchases yet), since none
   are linked to this account yet.
5. Add a game to the cart on `/`, checkout, pay while already logged in →
   confirm the modal skips straight to the order summary (no "auth"
   screen, since already logged in).
6. `/mis-compras` → the just-created order now appears (proves
   `user_id` was attached and `getComprasByUserId` picks it up).
7. Click "Cerrar sesión" → nav reverts to "Iniciar sesión"; `/mis-compras`
   reverts to the logged-out prompt; `/cuenta` redirects to `/ingresar`.
8. Log back in via `/ingresar?redirect=/mis-compras` → lands on
   `/mis-compras` directly, still logged in, order still visible.
9. Open a fresh incognito window, add something to cart, open checkout →
   confirm the embedded "auth" screen appears before the order summary,
   and that completing it there does not lose the cart or reload the page.

- [ ] **Step 4: Commit**

```bash
git add CLAUDE.md
git commit -m "Documenta las rutas de cuentas de cliente en CLAUDE.md"
```
