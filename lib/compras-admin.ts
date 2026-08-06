// Server-only order operations — only ever called from
// app/api/telegram-webhook/route.ts. Uses the service-role client
// (lib/supabase-admin.ts) specifically so it can read/write `codigos_juego`,
// which has no `anon` policy at all (see supabase/storage-juegos.sql /
// the codigos_juego migration) — the buyer's browser must never be able to
// read or consume a code directly.

import { supabaseAdmin } from "@/lib/supabase-admin";
import { generarCodigoMock } from "@/lib/compras";

// Called when the admin taps "✅ Pago exitoso" in Telegram, or when
// app/api/stripe-webhook/route.ts receives a confirmed
// checkout.session.completed: assigns a real code from `codigos_juego` to
// each item (falling back to a mock one if that game has no stock left),
// marks those codes used, then flips the order to "pagada". Idempotent —
// safe to call more than once for the same order (Stripe retries webhooks,
// and an admin could double-tap the Telegram button).
export async function confirmarCompra(compraId: string): Promise<void> {
  const { data: existing } = await supabaseAdmin
    .from("compras")
    .select("estado")
    .eq("id", compraId)
    .maybeSingle();

  if (existing?.estado === "pagada") return;

  const { data: items, error } = await supabaseAdmin
    .from("items_compra")
    .select("id, juego_id")
    .eq("compra_id", compraId);

  if (error) {
    console.error(error);
    return;
  }

  for (const item of items ?? []) {
    const { data: disponible } = await supabaseAdmin
      .from("codigos_juego")
      .select("id, codigo")
      .eq("juego_id", item.juego_id)
      .eq("usado", false)
      .limit(1)
      .maybeSingle();

    const codigo = disponible?.codigo ?? generarCodigoMock();

    if (disponible) {
      await supabaseAdmin.from("codigos_juego").update({ usado: true }).eq("id", disponible.id);
    }

    await supabaseAdmin.from("items_compra").update({ codigo }).eq("id", item.id);
  }

  await supabaseAdmin.from("compras").update({ estado: "pagada" }).eq("id", compraId);
}

// Called when the admin taps "❌ Pago erróneo" in Telegram.
export async function rechazarCompra(compraId: string): Promise<void> {
  await supabaseAdmin.from("compras").update({ estado: "rechazada" }).eq("id", compraId);
}
