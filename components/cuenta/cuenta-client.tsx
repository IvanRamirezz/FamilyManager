"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { logoutAction } from "@/app/actions/logout";
import { updateProfileAction, type CuentaState } from "@/app/cuenta/actions";
import type { Currency } from "@/lib/currency";

const initialState: CuentaState = null;

interface CuentaClientProps {
  email: string;
  name: string | null;
  codigoAmigo: string | null;
}

export function CuentaClient({ email, name, codigoAmigo }: CuentaClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState<Currency>("MXN");
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);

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

          <form action={formAction} className="mt-6 space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="usuario">
                Usuario
              </label>
              <input
                id="usuario"
                name="usuario"
                type="text"
                required
                defaultValue={name ?? ""}
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-white/60" htmlFor="codigoAmigo">
                Código de amigo (Nintendo Switch){" "}
                <span className="text-white/30">— opcional</span>
              </label>
              <input
                id="codigoAmigo"
                name="codigoAmigo"
                type="text"
                defaultValue={codigoAmigo ?? ""}
                placeholder="SW-1234-5678-9012"
                pattern="SW-\d{4}-\d{4}-\d{4}"
                title="Formato: SW-1234-5678-9012"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />
              <p className="text-xs text-white/40">
                Solo si quieres compartirlo — lo usamos para torneos o eventos donde
                necesitemos agregarte como amigo.
              </p>
            </div>

            {state && "error" in state && (
              <p className="text-sm text-red-400">{state.error}</p>
            )}
            {state && "success" in state && (
              <p className="text-sm text-emerald-400">Cambios guardados.</p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3 text-sm font-semibold transition hover:opacity-90 disabled:opacity-40"
            >
              {pending ? "Guardando…" : "Guardar cambios"}
            </button>
          </form>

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
