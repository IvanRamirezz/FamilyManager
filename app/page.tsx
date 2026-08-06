"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { supabase } from "@/lib/supabase";
import { TiendaNavbar } from "@/components/tienda/tienda-navbar";
import { HeroBanner } from "@/components/tienda/hero-banner";
import { CategoryFilters } from "@/components/tienda/category-filters";
import { SortSelect, type SortOrder } from "@/components/tienda/sort-select";
import { GameGrid } from "@/components/tienda/game-grid";
import { Pagination } from "@/components/tienda/pagination";
import { CartDrawer, type CartItem } from "@/components/tienda/cart-drawer";
import { CheckoutModal } from "@/components/tienda/checkout-modal";
import { GameDetailModal } from "@/components/tienda/game-detail-modal";
import { OnlineSubscriptionCard } from "@/components/tienda/online-subscription-card";
import type { Juego } from "@/components/tienda/types";
import type { Currency } from "@/lib/currency";

const PAGE_SIZE = 15;

export default function TiendaPage() {
  const [games, setGames] = useState<Juego[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("none");
  const [page, setPage] = useState(1);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [addedId, setAddedId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null);
  const [detailGame, setDetailGame] = useState<Juego | null>(null);
  const [currency, setCurrency] = useState<Currency>("MXN");
  const catalogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase
      .from("juegos")
      .select("*")
      .eq("activo", true)
      .order("orden")
      .then(({ data, error }) => {
        if (error) console.error(error);
        setGames(data ?? []);
        setLoading(false);
      });
  }, []);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = games.filter((g) => {
      const matchesCategory = category === "Todos" || g.categoria === category;
      const matchesSearch = !q || g.nombre.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sortOrder === "none") return filtered;
    return [...filtered].sort((a, b) =>
      sortOrder === "asc" ? a.precio - b.precio : b.precio - a.precio
    );
  }, [games, category, search, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredGames.length / PAGE_SIZE));
  const paginatedGames = filteredGames.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const changePage = (next: number) => {
    setPage(next);
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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

  const handleAddFromDetail = (game: Juego) => {
    addToCart(game);
    setDetailGame(null);
  };

  const handleBuyNow = (game: Juego) => {
    setDetailGame(null);
    setBuyNowItem({ game, qty: 1 });
    setCheckoutOpen(true);
  };

  const closeCheckout = () => {
    setCheckoutOpen(false);
    setBuyNowItem(null);
  };

  const handleOrderPlaced = () => {
    if (!buyNowItem) setCart({});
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
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        currency={currency}
        onCurrencyChange={setCurrency}
      />

      {/* Extra bottom padding so pagination controls always have room to
          scroll clear of the fixed cookie-consent banner (components/cookie-consent-banner.tsx)
          on short pages — otherwise the last row can render stuck behind it
          with no further scroll available to reach it. */}
      <div className="mx-auto max-w-7xl px-6 pt-8 pb-40 sm:pb-24">
        {featuredGame && (
          <div className="mb-10">
            <HeroBanner game={featuredGame} onAdd={addToCart} currency={currency} />
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <CategoryFilters
            active={category}
            onChange={(c) => {
              setCategory(c);
              setPage(1);
            }}
          />
          <SortSelect
            value={sortOrder}
            onChange={(order) => {
              setSortOrder(order);
              setPage(1);
            }}
          />
        </div>

        <div ref={catalogRef} className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Catálogo completo</h2>
          <span className="text-sm text-white/40">
            {filteredGames.length} juego{filteredGames.length !== 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <p className="py-16 text-center text-white/30">Cargando catálogo…</p>
        ) : (
          <>
            <GameGrid
              games={paginatedGames}
              addedId={addedId}
              onAdd={addToCart}
              onViewDetail={setDetailGame}
              currency={currency}
              leadingItem={
                category === "Todos" && !search.trim() && page === 1 ? (
                  <OnlineSubscriptionCard currency={currency} />
                ) : undefined
              }
            />
            <Pagination currentPage={page} totalPages={totalPages} onChange={changePage} />
          </>
        )}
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

      {detailGame && (
        <GameDetailModal
          game={detailGame}
          currency={currency}
          isAdded={addedId === detailGame.id}
          onAdd={handleAddFromDetail}
          onBuyNow={handleBuyNow}
          onClose={() => setDetailGame(null)}
        />
      )}

      {checkoutOpen && (
        <CheckoutModal
          items={buyNowItem ? [buyNowItem] : cartItems}
          onClose={closeCheckout}
          onOrderPlaced={handleOrderPlaced}
        />
      )}
    </main>
  );
}
