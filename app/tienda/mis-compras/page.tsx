"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, XCircle, MessageCircle } from "lucide-react";

import {
  getMisCompras,
  getCompra,
  subscribeToCompra,
  type Compra,
  type ItemCompra,
} from "@/lib/compras";
import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { SolicitudModal } from "@/components/tienda/solicitud-modal";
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
  // Live status: if the admin confirms/rejects this order in Telegram while
  // this tab is open, it updates here without a refresh.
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

export default function MisComprasPage() {
  const router = useRouter();
  const [compras, setCompras] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [wizardItem, setWizardItem] = useState<ItemCompra | null>(null);
  const [search, setSearch] = useState("");
  const [solicitudOpen, setSolicitudOpen] = useState(false);
  const [currency, setCurrency] = useState<Currency>("MXN");

  useEffect(() => {
    getMisCompras().then((data) => {
      setCompras(data);
      setLoading(false);
    });
  }, []);

  const handleUpdate = (actualizada: Compra) => {
    setCompras((prev) => prev.map((c) => (c.id === actualizada.id ? actualizada : c)));
  };

  return (
    <main className="min-h-screen bg-[#07060b] text-white">
      <TiendaNavbar
        search={search}
        onSearchChange={setSearch}
        cartCount={0}
        onOpenCart={() => router.push("/tienda")}
        onOpenSolicitud={() => setSolicitudOpen(true)}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      <div className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="text-3xl font-bold">Mis compras</h1>
        <p className="mt-2 text-white/50">Tus pedidos y códigos de descarga.</p>

        {loading ? (
          <p className="mt-16 text-center text-white/30">Cargando…</p>
        ) : compras.length === 0 ? (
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

      {solicitudOpen && (
        <SolicitudModal onClose={() => setSolicitudOpen(false)} />
      )}
    </main>
  );
}
