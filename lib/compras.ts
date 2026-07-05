// Order/checkout persistence for /tienda. Orders live in Supabase
// (`compras` + `items_compra`, see supabase/migrations/2026-07-06-compras.sql)
// so the Telegram "✅ Pago exitoso" / "❌ Pago erróneo" buttons the admin
// gets (app/api/notify-telegram-compra/route.ts) can actually flip an
// order's status server-side (app/api/telegram-webhook/route.ts), and the
// buyer's screen reacts to that live via Supabase Realtime
// (`subscribeToCompra` below) — no polling, no manual refresh.
//
// There is still no buyer login. "Which orders are mine" is tracked as a
// small list of compra ids in localStorage (`fm_mis_compra_ids`) — the
// order data and status themselves always come from Supabase; only "is
// this order mine" is client-side.

import { supabase } from "@/lib/supabase";

export type MetodoPago = "transferencia" | "oxxo" | "bbva";
export type EstadoCompra = "pendiente_confirmacion" | "pagada" | "rechazada";

export type ItemCompra = {
  id: string;
  juegoId: string;
  nombre: string;
  imagenUrl: string | null;
  colorInicio: string | null;
  colorFin: string | null;
  plataforma: string | null;
  precio: number; // MXN
  qty: number;
  codigo: string | null; // null until the order is confirmed
};

export type Compra = {
  id: string;
  items: ItemCompra[];
  total: number;
  metodoPago: MetodoPago;
  estado: EstadoCompra;
  createdAt: string;
};

export type ItemCompraInput = {
  juegoId: string;
  nombre: string;
  imagenUrl: string | null;
  colorInicio: string | null;
  colorFin: string | null;
  plataforma: string | null;
  precio: number;
  qty: number;
};

// ── "Which orders are mine" (localStorage only) ───────────────────

const MIS_COMPRAS_KEY = "fm_mis_compra_ids";

function getMisCompraIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(MIS_COMPRAS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function addMisCompraId(id: string) {
  localStorage.setItem(MIS_COMPRAS_KEY, JSON.stringify([id, ...getMisCompraIds()]));
}

// ── Row shape from Supabase → app types ───────────────────────────

type CompraRow = {
  id: string;
  metodo_pago: MetodoPago;
  total: number;
  estado: EstadoCompra;
  created_at: string;
  items_compra?: ItemCompraRow[];
};

type ItemCompraRow = {
  id: string;
  juego_id: string;
  nombre: string;
  imagen_url: string | null;
  color_inicio: string | null;
  color_fin: string | null;
  plataforma: string | null;
  precio: number;
  qty: number;
  codigo: string | null;
};

function mapCompraRow(row: CompraRow): Compra {
  return {
    id: row.id,
    total: row.total,
    metodoPago: row.metodo_pago,
    estado: row.estado,
    createdAt: row.created_at,
    items: (row.items_compra ?? []).map((i) => ({
      id: i.id,
      juegoId: i.juego_id,
      nombre: i.nombre,
      imagenUrl: i.imagen_url,
      colorInicio: i.color_inicio,
      colorFin: i.color_fin,
      plataforma: i.plataforma,
      precio: i.precio,
      qty: i.qty,
      codigo: i.codigo,
    })),
  };
}

// ── Buyer-facing operations ────────────────────────────────────────

export async function crearCompra(
  items: ItemCompraInput[],
  metodoPago: MetodoPago,
  total: number
): Promise<Compra | null> {
  const { data: compraRow, error } = await supabase
    .from("compras")
    .insert({ metodo_pago: metodoPago, total, estado: "pendiente_confirmacion" })
    .select()
    .single();

  if (error || !compraRow) {
    console.error(error);
    return null;
  }

  const { error: itemsError } = await supabase.from("items_compra").insert(
    items.map((i) => ({
      compra_id: compraRow.id,
      juego_id: i.juegoId,
      nombre: i.nombre,
      imagen_url: i.imagenUrl,
      color_inicio: i.colorInicio,
      color_fin: i.colorFin,
      plataforma: i.plataforma,
      precio: i.precio,
      qty: i.qty,
    }))
  );

  if (itemsError) {
    console.error(itemsError);
    return null;
  }

  addMisCompraId(compraRow.id as string);
  return getCompra(compraRow.id as string);
}

export async function getCompra(id: string): Promise<Compra | null> {
  const { data, error } = await supabase
    .from("compras")
    .select("*, items_compra(*)")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    if (error) console.error(error);
    return null;
  }
  return mapCompraRow(data as CompraRow);
}

export async function getMisCompras(): Promise<Compra[]> {
  const ids = getMisCompraIds();
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("compras")
    .select("*, items_compra(*)")
    .in("id", ids)
    .order("created_at", { ascending: false });

  if (error || !data) {
    if (error) console.error(error);
    return [];
  }
  return (data as CompraRow[]).map(mapCompraRow);
}

// Live status updates for a single order — powers both the checkout
// "pago pendiente" screen and the pending orders on /tienda/mis-compras.
// Requires the `compras` table to be added to the supabase_realtime
// publication (see the migration file).
export function subscribeToCompra(
  compraId: string,
  onChange: (estado: EstadoCompra) => void
): () => void {
  const channel = supabase
    .channel(`compra-${compraId}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "compras", filter: `id=eq.${compraId}` },
      (payload) => onChange((payload.new as CompraRow).estado)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ── Server-side operations (called from the Telegram webhook) ─────

// Cosmetic fallback in the shape of a real Nintendo eShop download code,
// used only if `codigos_juego` has no unused row for a game at the moment
// an order is confirmed. TODO(real): once inventory pressure is a real
// concern, decide what should happen instead (block confirmation, alert
// the admin to restock, etc.) rather than silently faking a code.
export function generarCodigoMock(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const group = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${group()}-${group()}-${group()}-${group()}`;
}

// Called when the admin taps "✅ Pago exitoso" in Telegram: assigns a real
// code from `codigos_juego` to each item (falling back to a mock one if
// that game has no stock left), marks those codes used, then flips the
// order to "pagada".
export async function confirmarCompra(compraId: string): Promise<void> {
  const { data: items, error } = await supabase
    .from("items_compra")
    .select("id, juego_id")
    .eq("compra_id", compraId);

  if (error) {
    console.error(error);
    return;
  }

  for (const item of items ?? []) {
    const { data: disponible } = await supabase
      .from("codigos_juego")
      .select("id, codigo")
      .eq("juego_id", item.juego_id)
      .eq("usado", false)
      .limit(1)
      .maybeSingle();

    const codigo = disponible?.codigo ?? generarCodigoMock();

    if (disponible) {
      await supabase.from("codigos_juego").update({ usado: true }).eq("id", disponible.id);
    }

    await supabase.from("items_compra").update({ codigo }).eq("id", item.id);
  }

  await supabase.from("compras").update({ estado: "pagada" }).eq("id", compraId);
}

// Called when the admin taps "❌ Pago erróneo" in Telegram.
export async function rechazarCompra(compraId: string): Promise<void> {
  await supabase.from("compras").update({ estado: "rechazada" }).eq("id", compraId);
}
