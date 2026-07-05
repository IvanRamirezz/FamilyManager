"use client";

import { X, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";

import type { Juego } from "@/components/tienda/types";
import { formatPrice, type Currency } from "@/lib/currency";

export type CartItem = {
  game: Juego;
  qty: number;
};

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onIncrease: (gameId: string) => void;
  onDecrease: (gameId: string) => void;
  onRemove: (gameId: string) => void;
  onCheckout: () => void;
  currency: Currency;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onIncrease,
  onDecrease,
  onRemove,
  onCheckout,
  currency,
}: CartDrawerProps) {
  if (!open) return null;

  const total = items.reduce((sum, i) => sum + i.game.precio * i.qty, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div
        className="absolute inset-0"
        onClick={onClose}
      />

      <div className="relative flex h-full w-full max-w-sm flex-col border-l border-white/10 bg-[#0d0a14] p-6 text-white">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tu carrito</h2>
          <button
            onClick={onClose}
            className="rounded-xl bg-white/10 p-2 transition hover:bg-white/20"
          >
            <X size={18} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-white/30">
            <ShoppingCart size={32} />
            <p className="text-sm">Tu carrito está vacío.</p>
          </div>
        ) : (
          <div className="flex-1 space-y-3 overflow-y-auto">
            {items.map(({ game, qty }) => (
              <div
                key={game.id}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3"
              >
                <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg">
                  {game.imagen_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={game.imagen_url}
                      alt={game.nombre}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="h-full w-full"
                      style={{
                        background: `linear-gradient(160deg, ${game.color_inicio ?? "#7c3aed"}, ${game.color_fin ?? "#1a0f2e"})`,
                      }}
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{game.nombre}</p>
                  <p className="text-xs text-white/40">{formatPrice(game.precio, currency)}</p>

                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      onClick={() => onDecrease(game.id)}
                      className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 transition hover:bg-white/20"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-4 text-center text-xs">{qty}</span>
                    <button
                      onClick={() => onIncrease(game.id)}
                      className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 transition hover:bg-white/20"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => onRemove(game.id)}
                  className="shrink-0 text-white/30 transition hover:text-red-400"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <div className="mt-6 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-white/60">Total</span>
              <span className="text-lg font-semibold">{formatPrice(total, currency)}</span>
            </div>

            <button
              onClick={onCheckout}
              className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3 text-sm font-semibold transition hover:opacity-90"
            >
              Ir a pagar
            </button>

            <p className="mt-2 text-center text-xs text-white/30">
              Prototipo — no se procesan pagos reales todavía.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
