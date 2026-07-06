"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Search, ShoppingCart, UserPlus } from "lucide-react";

import logoImg from "@/app/images/Logo.png";
import type { Currency } from "@/lib/currency";

interface TiendaNavbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
}

export function TiendaNavbar({
  search,
  onSearchChange,
  cartCount,
  onOpenCart,
  currency,
  onCurrencyChange,
}: TiendaNavbarProps) {
  const pathname = usePathname();
  const isMisCompras = pathname?.startsWith("/tienda/mis-compras");
  const isOnline = pathname?.startsWith("/tienda/online");
  const isTienda = !isMisCompras && !isOnline;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/60 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-6 py-4 sm:gap-6">
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="relative h-9 w-9 overflow-hidden rounded-xl">
            <Image src={logoImg} alt="NeoCodes" fill sizes="36px" className="object-cover" />
          </div>
          <span className="text-lg font-bold text-white">NeoCodes</span>
        </div>

        <nav className="flex shrink-0 items-center gap-1">
          <Link
            href="/tienda"
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              isTienda ? "bg-white/10 text-white" : "text-white/60 hover:text-white"
            }`}
          >
            Tienda
          </Link>
          <Link
            href="/tienda/mis-compras"
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              isMisCompras ? "bg-white/10 text-white" : "text-white/60 hover:text-white"
            }`}
          >
            Mis compras
          </Link>
          <Link
            href="/tienda/online"
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
              isOnline ? "bg-white/10 text-white" : "text-white/60 hover:text-white"
            }`}
          >
            <UserPlus size={14} />
            Nintendo Switch Online
          </Link>
        </nav>

        <div className="relative min-w-[180px] flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/40"
          />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar juegos..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/40 outline-none focus:border-white/30"
          />
        </div>

        <div className="flex shrink-0 rounded-xl border border-white/10 bg-white/5 p-1 text-xs font-medium">
          {(["MXN", "USD"] as const).map((c) => (
            <button
              key={c}
              onClick={() => onCurrencyChange(c)}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                currency === c
                  ? "bg-white/15 text-white"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <button
          onClick={onOpenCart}
          className="relative shrink-0 rounded-xl bg-white/10 p-2.5 text-white transition hover:bg-white/20"
        >
          <ShoppingCart size={18} />
          {cartCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-fuchsia-500 px-1 text-[11px] font-bold text-white">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
