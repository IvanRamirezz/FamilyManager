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
