"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { XCircle } from "lucide-react";

import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import type { Currency } from "@/lib/currency";

export function CancelClient({ compraId }: { compraId: string | null }) {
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

      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15">
          <XCircle size={26} className="text-red-400" />
        </div>
        <h1 className="mt-5 text-2xl font-bold">Pago cancelado</h1>
        <p className="mt-2 text-white/60">
          No se completó el pago. Puedes intentarlo de nuevo cuando quieras.
        </p>
        {compraId && (
          <p className="mt-3 font-mono text-xs text-white/30">
            Orden #{compraId.slice(0, 8)}
          </p>
        )}

        <button
          onClick={() => router.push("/")}
          className="mt-6 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-6 py-3 text-sm font-semibold transition hover:opacity-90"
        >
          Volver a la tienda
        </button>
      </div>
    </main>
  );
}
