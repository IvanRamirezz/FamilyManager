"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { registerAction, type RegistroState } from "@/app/registro/actions";
import type { Currency } from "@/lib/currency";
import { COUNTRY_CODES } from "@/lib/country-codes";

const initialState: RegistroState = null;

export function RegistroForm() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState<Currency>("MXN");
  const [state, formAction, pending] = useActionState(registerAction, initialState);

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
          <h1 className="text-2xl font-bold text-white">Crear cuenta</h1>
          <p className="mt-1 text-sm text-white/50">
            Regístrate para ver tus compras y comprar más rápido.
          </p>

          <form action={formAction} className="mt-6 space-y-4">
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
              <label className="text-sm text-white/60" htmlFor="usuario">
                Usuario
              </label>
              <input
                id="usuario"
                name="usuario"
                type="text"
                required
                autoComplete="username"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="Cómo quieres que te llamemos"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="telefonoNumero">
                Número de WhatsApp
              </label>
              <div className="flex gap-2">
                <select
                  id="telefonoPrefix"
                  name="telefonoPrefix"
                  defaultValue="+52"
                  className="w-28 shrink-0 rounded-2xl border border-white/10 bg-white/10 px-3 py-3 text-sm text-white outline-none focus:border-white/30 [color-scheme:dark]"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  id="telefonoNumero"
                  name="telefonoNumero"
                  type="tel"
                  required
                  autoComplete="tel"
                  className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                  placeholder="Número sin lada"
                />
              </div>
              <p className="text-xs text-white/40">
                Solo lo usaremos para contactarte sobre tus compras. No lo compartimos con
                nadie.
              </p>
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
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="Mínimo 8 caracteres"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="confirmPassword">
                Confirmar contraseña
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
                placeholder="Repite tu contraseña"
              />
            </div>

            {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-40"
            >
              {pending ? "Creando cuenta…" : "Crear cuenta"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-white/50">
            ¿Ya tienes cuenta?{" "}
            <Link href="/ingresar" className="font-medium text-white underline">
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
