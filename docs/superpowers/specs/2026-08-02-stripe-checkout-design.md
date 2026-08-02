# Stripe Checkout — diseño

Fecha: 2026-08-02

## Contexto

El checkout actual (`components/tienda/checkout-modal.tsx`) crea una orden en
`compras`/`items_compra` (ver `supabase/migrations/2026-07-06-compras.sql`) con
tres métodos de pago (`transferencia`, `oxxo`, `bbva`), todos "manuales": el
comprador transfiere/paga por su cuenta, y un humano (el admin) confirma o
rechaza el pago desde Telegram (`app/api/telegram-webhook/route.ts` →
`confirmarCompra`/`rechazarCompra` en `lib/compras-admin.ts`). Esto está
documentado en `CLAUDE.md` como un hueco explícito (`TODO(real): ... no hay
Stripe/Conekta charge`).

El usuario pidió Stripe Checkout siguiendo un spec genérico (tabla `orders`
nueva, rutas `pages/api/*.js`) que no encaja con este repo: ya existe
`compras`/`items_compra`, ya existe asignación real de códigos desde
`codigos_juego`, y el proyecto es Next.js 16 App Router puro (no hay carpeta
`pages/`).

## Decisiones ya tomadas con el usuario

1. **Alcance:** Stripe **reemplaza únicamente** el método "Pago con BBVA".
   `transferencia` y `oxxo` siguen exactamente igual (confirmación manual del
   admin por Telegram). `MetodoPago` pasa de
   `"transferencia" | "oxxo" | "bbva"` a `"transferencia" | "oxxo" | "stripe"`.
2. **Sin tabla `orders` nueva.** Se reutiliza `compras`/`items_compra` para
   todos los métodos de pago, incluido Stripe. Se agrega una sola columna:
   `compras.stripe_session_id text unique` (nullable — solo se llena para
   pagos con tarjeta). `confirmarCompra`/`rechazarCompra`
   (`lib/compras-admin.ts`) se reutilizan sin cambios: son las mismas
   funciones que ya usa el flujo de Telegram, así que la asignación de código
   real desde `codigos_juego` funciona igual sin importar el método de pago.
3. **El webhook es la única fuente de verdad.** Ni `/success` ni el
   redirect de Stripe confirman nada por sí solos — solo muestran el estado
   real de la orden y reaccionan cuando el webhook la marca `pagada`.

## Flujo de pago con Stripe

A diferencia de transferencia/OXXO (que se quedan dentro del modal), Stripe
Checkout es una página hospedada por Stripe — implica salir de la SPA.
Al elegir "Tarjeta (Stripe)" y dar clic en pagar:

1. El navegador llama a `POST /api/create-checkout-session`
   (`app/api/create-checkout-session/route.ts`).
2. El endpoint valida la sesión del comprador (`getSession()` de
   `lib/auth.ts`; responde 401 si no hay sesión), crea la orden en
   `compras`/`items_compra` como `pendiente_confirmacion` (mismo
   `crearCompra` de siempre, con `metodo_pago: "stripe"`), crea una Stripe
   Checkout Session (`mode: "payment"`, moneda `mxn`, un line item por
   artículo del carrito, `metadata: { compraId }`, `success_url:
   .../success?compra=<id>`, `cancel_url: .../cancel?compra=<id>`), guarda
   `stripe_session_id` en la orden recién creada, y devuelve `{ url }`.
3. El cliente navega con `window.location.href = url` (redirección completa,
   no `router.push`).
4. Stripe redirige de vuelta a `/success?compra=<id>` (pago completado en
   Stripe) o `/cancel?compra=<id>` (el comprador canceló/cerró el checkout).

## `/success` y `/cancel`

- **`/success`** (`app/success/page.tsx`): recibe `?compra=<id>` por query
  string, obtiene la orden (`getCompra`) y renderiza un componente cliente
  que reutiliza el mismo patrón que ya usa `CheckoutModal` para la pantalla
  "pendiente" (`subscribeToCompra` vía Realtime): si la orden ya está
  `pagada`, muestra el resumen con el código (reutilizando
  `PurchaseSummaryList`); si sigue `pendiente_confirmacion`, muestra
  "Confirmando tu pago…" y se actualiza sola en cuanto el webhook la marque
  `pagada` — sin polling, sin necesidad de recargar.
- **`/cancel`** (`app/cancel/page.tsx`): página simple, "Pago cancelado",
  enlace de regreso a la tienda. La orden asociada queda
  `pendiente_confirmacion` sin código asignado — igual que un aviso de
  transferencia que nunca se confirma; no se agrega limpieza automática de
  órdenes abandonadas (fuera de alcance).

## Webhook (`app/api/stripe-webhook/route.ts`)

- Lee el body crudo con `await req.text()`. En App Router los Route Handlers
  nunca parsean el body automáticamente, así que esto ya cumple "raw body
  sin bodyParser" sin configuración especial (esa configuración era propia
  del Pages Router antiguo, no aplica aquí).
- Verifica la firma con `stripe.webhooks.constructEvent(rawBody, sig,
  STRIPE_WEBHOOK_SECRET)`; responde 400 si falla.
- En `checkout.session.completed`: busca la `compra` por
  `stripe_session_id` (con `supabaseAdmin`, igual que el resto del código
  server-only que toca `codigos_juego`). Idempotencia: si esa orden ya está
  `pagada` (reintento de Stripe), responde 200 sin hacer nada más; si no,
  llama a `confirmarCompra(compraId)`.
- Otros tipos de evento: responde 200 sin acción (ack silencioso).
- Usa `supabaseAdmin`, nunca el cliente anónimo — mismo patrón que
  `lib/compras-admin.ts`.

## Cambios en `CheckoutModal`

- `METODOS`: se reemplaza la entrada `bbva` (icono `Wallet`, `DATOS_BBVA`)
  por `stripe` (nuevo icono, ej. `CreditCard` de `lucide-react`). Se elimina
  el bloque `DATOS_BBVA` y su UI de "Cuenta BBVA/CLABE".
  El texto "Por el momento no aceptamos tarjetas de crédito o débito." se
  elimina (ya se aceptan).
- `handleConfirmarPago`: si `metodo === "stripe"`, en vez de llamar
  `crearCompra` directo desde el cliente, llama a
  `POST /api/create-checkout-session` con los items + `contacto` (nombre/
  teléfono de la cuenta, igual que los otros métodos) y redirige con
  `window.location.href`. Para `transferencia`/`oxxo` el código no cambia.

## Esquema (`supabase/migrations/2026-08-02-compras-stripe.sql`, no auto-ejecutada)

```sql
alter table compras add column stripe_session_id text unique;
```

Sin cambios de RLS: la columna se lee/escribe únicamente por
`supabaseAdmin` (creación en `create-checkout-session`, confirmación en el
webhook) y por el buyer's browser vía `crearCompra`/`getCompra` existentes
(que ya tienen permiso `anon` sobre `compras`).

## Variables de entorno nuevas

```
STRIPE_SECRET_KEY=          # server-only, usado en create-checkout-session y el webhook
STRIPE_WEBHOOK_SECRET=      # server-only, para verificar la firma del webhook
```

`STRIPE_PUBLISHABLE_KEY` **no se agrega**: con Stripe Checkout hospedado y
redirect por `url` de la sesión no hace falta inicializar Stripe.js en el
cliente. Si en el futuro se agrega Payment Element embebido, se agregaría
entonces.

## Dependencias nuevas

Solo `stripe` (SDK de servidor). **No** se instala `@stripe/stripe-js`: esa
librería es para el flujo cliente `redirectToCheckout`, que Stripe ya no
recomienda para integraciones nuevas; como el backend regresa directamente
la `url` de la sesión, basta con `window.location.href`.

## Fuera de alcance / limitaciones conocidas

- No hay notificación a Telegram para pagos con Stripe (a diferencia de
  transferencia/OXXO). El admin ve la orden confirmada directamente en
  `compras`/`/PANEL_SECRETO` — no hace falta que apruebe nada porque Stripe
  ya confirmó el cobro. Se puede agregar un aviso informativo (sin botones)
  después si se quiere, pero no es necesario para que el flujo funcione.
- Órdenes de Stripe abandonadas (el comprador cierra la pestaña de Stripe
  sin pagar) quedan `pendiente_confirmacion` para siempre, sin limpieza
  automática — mismo comportamiento que una transferencia nunca confirmada.
- El fallback de `generarCodigoMock()` en `confirmarCompra` (cuando
  `codigos_juego` no tiene stock) sigue aplicando igual para pagos con
  Stripe — sigue siendo el mismo `TODO(real)` ya documentado en
  `CLAUDE.md`, no se resuelve aquí.

## Configuración del webhook en el dashboard de Stripe

Se documenta como paso final de la implementación (no requiere código):
registrar `https://<dominio>/api/stripe-webhook` como endpoint en Stripe
Dashboard → Developers → Webhooks, suscrito al evento
`checkout.session.completed`, y copiar el "Signing secret" resultante a
`STRIPE_WEBHOOK_SECRET`.
