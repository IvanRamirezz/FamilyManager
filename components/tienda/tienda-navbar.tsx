"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Search, ShoppingCart, UserPlus, Menu, X, User } from "lucide-react";

import logoImg from "@/app/images/Logo.png";
import type { Currency } from "@/lib/currency";
import { useSessionUser } from "@/lib/session-context";
import { logoutAction } from "@/app/actions/logout";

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
  const user = useSessionUser();
  const isCuenta = pathname?.startsWith("/cuenta");
  const isIngresar = pathname?.startsWith("/ingresar");
  const loginHref = `/ingresar?redirect=${encodeURIComponent(pathname ?? "/")}`;
  const isMisCompras = pathname?.startsWith("/mis-compras");
  const isOnline = pathname?.startsWith("/online");
  const isTienda = !isMisCompras && !isOnline && !isCuenta && !isIngresar;
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = (active: boolean) =>
    `rounded-xl px-4 py-2 text-sm font-medium transition ${
      active ? "bg-white/10 text-white" : "text-white/60 hover:text-white"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-4 sm:gap-6">
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="relative h-9 w-9 overflow-hidden rounded-xl">
              <Image src={logoImg} alt="NeoCodes" fill sizes="36px" className="object-cover" />
            </div>
            <span className="text-lg font-bold text-white">NeoCodes</span>
          </div>

          <nav className="hidden shrink-0 items-center gap-1 lg:flex">
            <Link href="/" className={navLinkClass(isTienda)}>
              Tienda
            </Link>
            <Link href="/mis-compras" className={navLinkClass(isMisCompras)}>
              Mis compras
            </Link>
            <Link
              href="/online"
              className={`flex items-center gap-1.5 ${navLinkClass(isOnline)}`}
            >
              <UserPlus size={14} />
              Nintendo Switch Online
            </Link>
          </nav>

          <div className="relative hidden min-w-[180px] flex-1 lg:block">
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

          <div className="hidden shrink-0 rounded-xl border border-white/10 bg-white/5 p-1 text-xs font-medium lg:flex">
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

          <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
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

            <div className="hidden shrink-0 items-center gap-1.5 text-sm font-medium text-white/80 lg:flex">
              <User size={16} />
              {user ? (
                <>
                  <Link href="/cuenta" className={isCuenta ? "text-white" : "hover:text-white"}>
                    Mi cuenta
                  </Link>
                  <span className="text-white/30">|</span>
                  <button onClick={() => logoutAction()} className="hover:text-white">
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <Link href={loginHref} className={isIngresar ? "text-white" : "hover:text-white"}>
                    Iniciar sesión
                  </Link>
                  <span className="text-white/30">|</span>
                  <Link href="/registro" className="hover:text-white">
                    Registrarse
                  </Link>
                </>
              )}
            </div>

            <button
              onClick={() => setMobileOpen(true)}
              className="shrink-0 rounded-xl bg-white/10 p-2.5 text-white transition hover:bg-white/20 lg:hidden"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] overflow-y-auto border-l border-white/10 bg-[#0b0a10] p-6">
            <div className="mb-6 flex items-center justify-between">
              <span className="text-sm font-semibold text-white/50">Menú</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="text-white/60 transition hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="flex flex-col gap-1">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(isTienda)}
              >
                Tienda
              </Link>
              <Link
                href="/mis-compras"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(isMisCompras)}
              >
                Mis compras
              </Link>
              <Link
                href="/online"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-1.5 ${navLinkClass(isOnline)}`}
              >
                <UserPlus size={14} />
                Nintendo Switch Online
              </Link>
            </nav>

            <div className="mt-4 flex items-center gap-1.5 px-4 text-sm font-medium text-white/80">
              <User size={16} />
              {user ? (
                <>
                  <Link href="/cuenta" onClick={() => setMobileOpen(false)} className={isCuenta ? "text-white" : "hover:text-white"}>
                    Mi cuenta
                  </Link>
                  <span className="text-white/30">|</span>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      logoutAction();
                    }}
                    className="hover:text-white"
                  >
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <Link href={loginHref} onClick={() => setMobileOpen(false)} className={isIngresar ? "text-white" : "hover:text-white"}>
                    Iniciar sesión
                  </Link>
                  <span className="text-white/30">|</span>
                  <Link href="/registro" onClick={() => setMobileOpen(false)} className="hover:text-white">
                    Registrarse
                  </Link>
                </>
              )}
            </div>

            <div className="relative mt-6">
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

            <div className="mt-6 flex rounded-xl border border-white/10 bg-white/5 p-1 text-xs font-medium">
              {(["MXN", "USD"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => onCurrencyChange(c)}
                  className={`flex-1 rounded-lg px-2.5 py-1.5 transition ${
                    currency === c
                      ? "bg-white/15 text-white"
                      : "text-white/50 hover:text-white/80"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
