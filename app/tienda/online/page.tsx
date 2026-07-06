"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { SolicitudForm } from "@/components/solicitud/solicitud-form";
import type { Currency } from "@/lib/currency";

export default function TiendaOnlinePage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState<Currency>("MXN");

  return (
    <main className="min-h-screen bg-[#07060b] text-white">
      <TiendaNavbar
        search={search}
        onSearchChange={setSearch}
        cartCount={0}
        onOpenCart={() => router.push("/tienda")}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      <div className="flex justify-center px-6 py-10">
        <SolicitudForm />
      </div>
    </main>
  );
}
