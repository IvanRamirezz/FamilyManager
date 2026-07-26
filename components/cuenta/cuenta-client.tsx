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
