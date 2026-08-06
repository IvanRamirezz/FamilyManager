"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, XCircle, MessageCircle } from "lucide-react";

import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { PurchaseSummaryList } from "@/components/tienda/purchase-summary-card";
import { RedemptionWizardModal } from "@/components/canje/redemption-wizard-modal";
import {
  getCompra,
  subscribeToCompra,
  type Compra,
  type ItemCompra,
} from "@/lib/compras";
import { SUPPORT_WHATSAPP } from "@/lib/support";
import type { Currency } from "@/lib/currency";

export function SuccessClient({ initialCompra }: { initialCompra: Compra | null }) {
  const router = useRouter();
  const [compra, setCompra] = useState<Compra | null>(initialCompra);
  const [wizardItem, setWizardItem] = useState<ItemCompra | null>(null);
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState<Currency>("MXN");

  // Stripe's redirect back here proves nothing by itself — the webhook
  // (app/api/stripe-webhook/route.ts) is the sole source of truth. While
  // the order still sits "pendiente_confirmacion" we just wait for it to
  // flip, same pattern as CheckoutModal's "pendiente" screen.
  useEffect(() => {
    const id = compra?.id;
    const estado = compra?.estado;
    if (!id || estado !== "pendiente_confirmacion") return;

    return subscribeToCompra(id, async () => {
      const actualizada = await getCompra(id);
      if (actualizada) setCompra(actualizada);
    });
  }, [compra?.id, compra?.estado]);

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

      <div className="mx-auto max-w-2xl px-6 py-16">
        {!compra && (
          <div className="text-center">
            <XCircle size={26} className="mx-auto text-red-400" />
            <h1 className="mt-5 text-2xl font-bold">No encontramos esa orden</h1>
            <p className="mt-2 text-white/50">
              Revisa el enlace o contáctanos si el problema continúa.
            </p>
          </div>
        )}

        {compra?.estado === "pendiente_confirmacion" && (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-400/15">
              <Clock size={26} className="text-amber-300" />
            </div>
            <h1 className="mt-5 text-2xl font-bold">Confirmando tu pago…</h1>
            <p className="mx-auto mt-2 max-w-sm text-white/60">
              Esto solo toma un momento. No cierres ni recargues la página.
            </p>
            <p className="mt-3 font-mono text-xs text-white/30">
              Orden #{compra.id.slice(0, 8)}
            </p>
          </div>
        )}

        {compra?.estado === "rechazada" && (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15">
              <XCircle size={26} className="text-red-400" />
            </div>
            <h1 className="mt-5 text-2xl font-bold">No pudimos confirmar tu pago</h1>
            <p className="mx-auto mt-2 max-w-sm text-white/60">
              Contáctanos por WhatsApp y te ayudamos a resolverlo.
            </p>
            <p className="mt-3 font-mono text-xs text-white/30">
              Orden #{compra.id.slice(0, 8)}
            </p>
            <a
              href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(
                `Hola, mi orden #${compra.id.slice(0, 8)} no se pudo confirmar. ¿Me ayudan?`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle size={16} />
              Contactar soporte por WhatsApp
            </a>
          </div>
        )}

        {compra?.estado === "pagada" && (
          <div>
            <h1 className="text-center text-2xl font-bold">¡Pago confirmado! 🎉</h1>
            <p className="mt-1 mb-6 text-center text-white/50">
              Aquí está el resumen de tu compra y tu código.
            </p>
            <PurchaseSummaryList items={compra.items} onCanjear={setWizardItem} />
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
