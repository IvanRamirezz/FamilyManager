# Login y registro de clientes — diseño

Fecha: 2026-07-25

## Contexto

Hoy `/tienda` (ahora `/`) no tiene ningún concepto de cuenta de cliente. "Mis
compras" se resuelve guardando ids de orden en `localStorage`
(`fm_mis_compra_ids`, ver `lib/compras.ts`) — no hay login, no hay tabla de
usuarios en el código de este repo (aunque el usuario confirma que
`public.users` ya existe en su proyecto de Supabase, con columnas `id`,
`email`, `password_hash`, `name`, `created_at`).

El panel administrativo (`/PANEL_SECRETO`, antes `/`) usa un sistema de auth
completamente distinto (Supabase Auth, email+password, cookie/sesión propia
de `@supabase/supabase-js`). Este diseño no lo toca en absoluto.

## Decisiones ya tomadas con el usuario

1. **Compras ↔ cuenta:** se agrega `compras.user_id` (nullable, FK a
   `public.users`). `crearCompra()` lo graba si hay sesión al pagar.
2. **RLS de `public.users`:** se bloquea por completo (sin políticas para
   `anon`/`authenticated`), igual que `codigos_juego`. Todo acceso pasa por
   `lib/supabase-admin.ts` (service role), nunca por el cliente anónimo.
3. **Página de cuenta:** se crea `/cuenta` (mínima: email, "Cerrar sesión",
   link a "Mis compras"). Es el destino del registro exitoso y del link "Mi
   cuenta" del nav.
4. **Campo `name`:** el formulario de registro sí lo pide, pero se le
   muestra al usuario como "Usuario" (no "Nombre").
5. **Ruta de login de clientes:** `/login` ya es el login del panel admin
   (no se toca). El login de clientes vive en `/ingresar`; el registro en
   `/registro`.
6. **Checkout requiere sesión:** para pagar hace falta estar logueado (así
   toda orden queda vinculada a una cuenta). Como el carrito vive solo en
   estado de React de `/` (se pierde con una navegación de página completa),
   el login/registro necesarios en este punto se resuelven **dentro del
   propio `CheckoutModal`** vía rutas API que devuelven JSON (sin
   `redirect()`), para no perder el carrito. Las páginas `/ingresar` y
   `/registro` siguen existiendo tal cual para quien llega ahí directo
   (por ejemplo desde el nav).

## Variables de entorno

Nueva: `SESSION_SECRET` — string aleatorio (32+ bytes) para firmar el JWT de
sesión con `jose`. Se agrega a `.env.local` (no se sube a git) y se
documenta en `CLAUDE.md`.

## Dependencias nuevas

`bcryptjs`, `jose` (y `@types/bcryptjs` si el paquete no trae sus propios
tipos — se confirma al instalar).

## Esquema (`supabase/migrations/2026-07-25-auth-clientes.sql`, no auto-ejecutada)

```sql
alter table users enable row level security;
-- Sin políticas para anon/authenticated: password_hash nunca debe ser
-- legible con la anon key. Todo acceso pasa por el cliente service-role.

create unique index if not exists users_email_lower_idx
  on public.users (lower(email));

alter table compras
  add column if not exists user_id uuid references public.users(id);
```

## `lib/auth.ts` (módulo server-only)

Funciones de bajo nivel, sin `"use server"` de archivo (no son Server
Actions en sí, son utilidades que usan las Server Actions, Route Handlers y
Server Components):

- `hashPassword(password)` / `verifyPassword(password, hash)` — `bcryptjs`,
  cost 10.
- `createSessionToken(userId)` — JWT HS256 con `jose`,
  `process.env.SESSION_SECRET`, expira en 7 días.
- `verifySessionToken(token)` — valida y regresa `{ userId }` o `null`.
- `setSessionCookie(token)` / `clearSessionCookie()` — cookie `session`,
  `httpOnly`, `secure`, `sameSite: "lax"`, `path: "/"`. Solo invocables
  desde Server Actions / Route Handlers (igual que exige la API de
  `cookies()` de Next.js).
- `getSession()` — lee la cookie, valida el JWT, trae `{ id, email, name }`
  desde `users` vía `supabaseAdmin` (nunca trae `password_hash`). `null` si
  no hay cookie, el JWT es inválido, o el usuario ya no existe.
- `getSessionUserId()` — función server action de una línea
  (`"use server"` a nivel de función) para que `CheckoutModal` obtenga el id
  del usuario logueado sin importar `getSession()` completo al cliente.

## `lib/auth-actions.ts` (lógica de negocio compartida, sin cookies/redirect)

- `registerUser({ email, password, confirmPassword, usuario })` → valida
  formato de email, longitud mínima de contraseña (8), que coincida con la
  confirmación y que `usuario` no esté vacío; normaliza el email a
  minúsculas; rechaza si ya existe; hashea; inserta. Regresa
  `{ ok: true, userId, token }` o `{ ok: false, error }`.
- `loginUser({ email, password })` → busca por email normalizado, compara
  hash; si falla cualquiera de los dos pasos regresa el mismo mensaje
  genérico `"Email o contraseña incorrectos"` (nunca revela cuál falló).
  Regresa `{ ok: true, userId, token }` o `{ ok: false, error }`.

Tanto las Server Actions de página como las rutas API del checkout
reutilizan estas dos funciones — la única diferencia es qué hace cada una
con el resultado (`redirect()` vs `NextResponse.json()`).

## Páginas

- **`app/registro/page.tsx`** (Server Component) — si ya hay sesión,
  `redirect("/cuenta")`; si no, renderiza `<RegistroForm />` (client,
  `useActionState`).
- **`app/registro/actions.ts`** — `registerAction(prevState, formData)`:
  llama a `registerUser`, en éxito `setSessionCookie` + `redirect("/cuenta")`,
  en error regresa `{ error }` para mostrarlo en el form.
- **`app/ingresar/page.tsx`** (Server Component) — lee
  `searchParams.redirect`; si ya hay sesión redirige (al `redirect` si es
  una ruta relativa segura, si no a `/cuenta`); si no, renderiza
  `<IngresarForm redirectTo={...} />`.
- **`app/ingresar/actions.ts`** — `loginAction(prevState, formData)`: valida
  que el `redirect` recibido sea una ruta relativa (empieza con `/`, no con
  `//`, sin `://`) — si no, usa `/cuenta` — para evitar open-redirect;
  llama a `loginUser`; en éxito `setSessionCookie` + `redirect(target)`.
- **`app/actions/logout.ts`** — `logoutAction()`: `clearSessionCookie()` +
  `redirect("/")`.
- **`app/cuenta/page.tsx`** (Server Component) — `getSession()`; sin sesión
  → `redirect("/ingresar?redirect=/cuenta")`; con sesión → renderiza
  `<CuentaClient user={...} />` (client: TiendaNavbar + email + botón
  "Cerrar sesión" que llama a `logoutAction` + link a "Mis compras").
- **`app/mis-compras/page.tsx`** (Server Component, reemplaza la versión
  actual 100% cliente) — `getSession()`; sin sesión → mensaje "Inicia
  sesión para ver tus compras" con link a
  `/ingresar?redirect=/mis-compras`; con sesión → `getComprasByUserId(id)`
  (nueva función en `lib/compras.ts`, usa el cliente normal ya que `compras`
  tiene policy `anon select`) y renderiza
  `<MisComprasClient initialCompras={...} />` (la lógica actual de
  `OrderSection`/Realtime/wizard, movida a
  `components/tienda/mis-compras-client.tsx`).

## Sesión visible en el nav (punto 7)

- **`lib/session-context.tsx`** (client) — `SessionProvider` +
  `useSessionUser()`.
- **`app/layout.tsx`** (root) — `const user = await getSession()`, envuelve
  `{children}` en `<SessionProvider user={user}>`. Se calcula una sola vez
  por request; no hay que tocar cada página de la tienda individualmente.
- **`components/tienda/tienda-navbar.tsx`** — lee `useSessionUser()`;
  muestra "Iniciar sesión" (→ `/ingresar?redirect=<pathname actual>`) o "Mi
  cuenta" + "Cerrar sesión" (llama a `logoutAction` directo desde el botón),
  tanto en el nav de escritorio como en el menú móvil.

## Checkout con login/registro embebido

- **`app/api/auth/ingresar/route.ts`** y **`app/api/auth/registro/route.ts`**
  — `POST`, reusan `loginUser`/`registerUser` + `setSessionCookie`, regresan
  `NextResponse.json({ ok: true })` o `{ ok: false, error }`. Sin
  `redirect()` — nunca navegan.
- **`components/tienda/checkout-modal.tsx`** — nueva pantalla inicial
  `"auth"`, mostrada cuando `useSessionUser()` es `null` al abrir el modal
  (`useState<Screen>(user ? "resumen" : "auth")`). Formulario chico con
  toggle login/registro que hace `fetch` a las rutas de arriba; en éxito:
  `setScreen("resumen")` (respuesta inmediata) y `router.refresh()` (para
  que el contexto global de sesión —y por lo tanto el nav— se entere sin
  recargar la página ni perder el carrito, que vive en el `page.tsx` de `/`,
  un client component no afectado por el refresh).
- Antes de `crearCompra()`, se llama a `getSessionUserId()` (server action)
  para obtener el id canónico del lado servidor y pasarlo como
  `userId` al insert — no se confía en ningún id guardado del lado cliente.

## `lib/compras.ts`

- `crearCompra(items, metodoPago, total, contacto, userId)` — agrega
  `user_id: userId` al insert de `compras`.
- Nueva `getComprasByUserId(userId)` — `select` filtrando por `user_id`,
  igual mapeo que `getMisCompras`.
- Se deja intacto lo existente (`getMisCompraIds`, `addMisCompraId`,
  `getMisCompras`) — ya no lo usa `/mis-compras`, pero no se elimina por si
  se retoma a futuro; no rompe nada dejarlo.

## Fuera de alcance / notas

- El login del panel admin (`/login` → `/PANEL_SECRETO`, Supabase Auth) no
  se toca.
- No se agrega ninguna verificación de email (confirmación por correo) —
  fuera de lo pedido.
- No hay rate-limiting de intentos de login — fuera de lo pedido, se puede
  agregar después si hace falta.
