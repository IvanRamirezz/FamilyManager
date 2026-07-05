"use client";

import { useEffect, useMemo, useState } from "react";
import { KeyRound, Download, Gamepad2 } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { HeroBanner } from "@/components/tienda/hero-banner";
import { CategoryFilters } from "@/components/tienda/category-filters";
import { GameGrid } from "@/components/tienda/game-grid";
import { CartDrawer, type CartItem } from "@/components/tienda/cart-drawer";
import { CheckoutModal } from "@/components/tienda/checkout-modal";
import { SolicitudModal } from "@/components/tienda/solicitud-modal";
import type { Juego } from "@/components/tienda/types";
import type { Currency } from "@/lib/currency";

export default function TiendaPage() {
  const [games, setGames] = useState<Juego[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [addedId, setAddedId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [solicitudOpen, setSolicitudOpen] = useState(false);
  const [currency, setCurrency] = useState<Currency>("MXN");

  useEffect(() => {
    supabase
      .from("juegos")
      .select("*")
      .order("orden")
      .then(({ data, error }) => {
        if (error) console.error(error);
        setGames(data ?? []);
        setLoading(false);
      });
  }, []);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return games.filter((g) => {
      const matchesCategory = category === "Todos" || g.categoria === category;
      const matchesSearch = !q || g.nombre.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [games, category, search]);

  const featuredGame = games.find((g) => g.destacado) ?? games[0];

  const cartItems: CartItem[] = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => {
          const game = games.find((g) => g.id === id);
          return game ? { game, qty } : null;
        })
        .filter((item): item is CartItem => item !== null),
    [cart, games]
  );

  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  const addToCart = (game: Juego) => {
    setCart((prev) => ({ ...prev, [game.id]: (prev[game.id] ?? 0) + 1 }));
    setAddedId(game.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  const increaseQty = (gameId: string) =>
    setCart((prev) => ({ ...prev, [gameId]: (prev[gameId] ?? 0) + 1 }));

  const decreaseQty = (gameId: string) =>
    setCart((prev) => {
      const next = { ...prev };
      const qty = (next[gameId] ?? 0) - 1;
      if (qty <= 0) delete next[gameId];
      else next[gameId] = qty;
      return next;
    });

  const removeFromCart = (gameId: string) =>
    setCart((prev) => {
      const next = { ...prev };
      delete next[gameId];
      return next;
    });

  return (
    <main className="min-h-screen bg-[#07060b] text-white">
      <TiendaNavbar
        search={search}
        onSearchChange={setSearch}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenSolicitud={() => setSolicitudOpen(true)}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      <div className="mx-auto max-w-7xl px-6 py-8">
        {featuredGame && (
          <div className="mb-10">
            <HeroBanner game={featuredGame} onAdd={addToCart} currency={currency} />
          </div>
        )}

        <div className="mb-6">
          <CategoryFilters active={category} onChange={setCategory} />
        </div>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Catálogo completo</h2>
          <span className="text-sm text-white/40">
            {filteredGames.length} juego{filteredGames.length !== 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <p className="py-16 text-center text-white/30">Cargando catálogo…</p>
        ) : games.length === 0 ? (
          <p className="py-16 text-center text-white/30">
            Aún no hay juegos cargados en la tabla &quot;juegos&quot;.
          </p>
        ) : (
          <GameGrid games={filteredGames} addedId={addedId} onAdd={addToCart} currency={currency} />
        )}

        <section
          id="como-canjear"
          className="mt-16 scroll-mt-24 rounded-3xl border border-white/10 bg-white/5 p-8"
        >
          <h2 className="text-2xl font-bold">Cómo canjear tu código</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            <div className="flex flex-col items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <KeyRound size={18} className="text-violet-300" />
              </span>
              <p className="text-sm font-semibold">1. Recibe tu código</p>
              <p className="text-sm text-white/50">
                Al confirmar tu compra, te enviamos el código digital al instante.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Gamepad2 size={18} className="text-violet-300" />
              </span>
              <p className="text-sm font-semibold">2. Ingresa a eShop</p>
              <p className="text-sm text-white/50">
                Desde tu consola, entra a Nintendo eShop y selecciona &quot;Canjear código&quot;.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Download size={18} className="text-violet-300" />
              </span>
              <p className="text-sm font-semibold">3. Descarga y juega</p>
              <p className="text-sm text-white/50">
                Escribe el código, confirma y comienza la descarga de tu juego.
              </p>
            </div>
          </div>
        </section>
      </div>

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onIncrease={increaseQty}
        onDecrease={decreaseQty}
        onRemove={removeFromCart}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
        currency={currency}
      />

      {checkoutOpen && (
        <CheckoutModal
          items={cartItems}
          onClose={() => setCheckoutOpen(false)}
          onOrderPlaced={() => setCart({})}
        />
      )}

      {solicitudOpen && (
        <SolicitudModal onClose={() => setSolicitudOpen(false)} />
      )}
    </main>
  );
}
