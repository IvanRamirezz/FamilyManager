import Link from "next/link";

import { getSession } from "@/lib/auth";
import { getComprasByUserId } from "@/lib/compras";
import { MisComprasClient } from "@/components/tienda/mis-compras-client";

export default async function MisComprasPage() {
  const user = await getSession();

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#07060b] px-6 text-center text-white">
        <div>
          <h1 className="text-2xl font-bold">Inicia sesión para ver tus compras</h1>
          <p className="mt-2 text-white/50">
            Necesitas una cuenta para ver el historial de tus pedidos.
          </p>
          <Link
            href="/ingresar?redirect=/mis-compras"
            className="mt-6 inline-block rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-6 py-3 text-sm font-semibold transition hover:opacity-90"
          >
            Iniciar sesión
          </Link>
        </div>
      </main>
    );
  }

  const compras = await getComprasByUserId(user.id);
  return <MisComprasClient initialCompras={compras} />;
}
