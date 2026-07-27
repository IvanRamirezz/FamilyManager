"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, ShoppingBag, LogOut } from "lucide-react";

import { logoutAction } from "@/app/actions/logout";

export function AccountSidebar() {
  const pathname = usePathname();
  const isPerfil = pathname === "/cuenta";
  const isCompras = pathname?.startsWith("/mis-compras");

  const itemClass = (active: boolean) =>
    `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
      active
        ? "bg-white/10 text-white"
        : "text-white/60 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <aside className="flex w-full shrink-0 gap-1 overflow-x-auto sm:w-56 sm:flex-col sm:overflow-visible">
      <Link href="/cuenta" className={itemClass(isPerfil)}>
        <User size={18} />
        Mi perfil
      </Link>
      <Link href="/mis-compras" className={itemClass(isCompras)}>
        <ShoppingBag size={18} />
        Mis compras
      </Link>
      <form action={logoutAction} className="sm:mt-4">
        <button
          type="submit"
          className="flex w-full items-center gap-3 whitespace-nowrap rounded-2xl px-4 py-3 text-left text-sm font-medium text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={18} />
          Cerrar sesión
        </button>
      </form>
    </aside>
  );
}
