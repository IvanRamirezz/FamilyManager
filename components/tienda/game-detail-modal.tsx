"use client";

import { X, Globe, ListChecks, KeyRound, Check } from "lucide-react";

import {
  PLATAFORMA_BADGE_CLASS,
  PLATAFORMA_BADGE_DEFAULT,
  type Juego,
} from "@/components/tienda/types";
import { formatPrice, type Currency } from "@/lib/currency";

interface GameDetailModalProps {
  game: Juego;
  currency: Currency;
  isAdded: boolean;
  onAdd: (game: Juego) => void;
  onBuyNow: (game: Juego) => void;
  onClose: () => void;
}

export function GameDetailModal({
  game,
  currency,
  isAdded,
  onAdd,
  onBuyNow,
  onClose,
}: GameDetailModalProps) {
  const hasDiscount =
    game.precio_original != null && game.precio_original > game.precio;
  const discountPct = hasDiscount
    ? Math.round((1 - game.precio / game.precio_original!) * 100)
    : 0;

  const gradient = `linear-gradient(160deg, ${game.color_inicio ?? "#7c3aed"}, ${game.color_fin ?? "#1a0f2e"})`;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-10 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl rounded-3xl border border-white/10 bg-[#0d0a14] p-6 text-white sm:p-8">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 z-10 rounded-xl bg-white/10 p-2 transition hover:bg-white/20"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col gap-6 sm:flex-row">
          <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden rounded-2xl border border-white/10 sm:w-48">
            {game.imagen_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={game.imagen_url}
                alt={game.nombre}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0" style={{ background: gradient }} />
            )}

            {game.plataforma && (
              <span
                className={`absolute right-2.5 top-2.5 rounded-md px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur ${
                  PLATAFORMA_BADGE_CLASS[game.plataforma] ?? PLATAFORMA_BADGE_DEFAULT
                }`}
              >
                {game.plataforma}
              </span>
            )}
            {hasDiscount && (
              <span className="absolute left-2.5 top-2.5 rounded-md bg-emerald-500/90 px-2 py-0.5 text-[11px] font-bold text-[#04150c]">
                -{discountPct}%
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-300">
              {game.categoria}
            </p>
            <h2 className="mt-1 text-2xl font-bold">{game.nombre}</h2>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-xl font-semibold text-white">
                {formatPrice(game.precio, currency)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-white/40 line-through">
                  {formatPrice(game.precio_original!, currency)}
                </span>
              )}
            </div>

            {game.descripcion && (
              <p className="mt-4 text-sm text-white/60">{game.descripcion}</p>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                onClick={() => onBuyNow(game)}
                className="flex-1 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3 text-sm font-semibold transition hover:opacity-90"
              >
                Comprar ahora
              </button>
              <button
                onClick={() => onAdd(game)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl border py-3 text-sm font-semibold transition ${
                  isAdded
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                    : "border-white/10 bg-white/5 text-white hover:bg-white/10"
                }`}
              >
                {isAdded ? <Check size={16} /> : null}
                {isAdded ? "Agregado" : "Agregar al carrito"}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-5 border-t border-white/10 pt-6">
          <div className="flex items-start gap-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-400/40 text-emerald-400">
              <Globe size={17} />
            </span>
            <div>
              <p className="font-semibold text-white">Global</p>
              <p className="text-sm text-white/50">
                Puede ser comprado y activado en cualquier región del mundo.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/70">
              <ListChecks size={17} />
            </span>
            <div>
              <p className="font-semibold text-white">Cómo canjear</p>
              <p className="text-sm text-white/50">
                Para canjearlo es importante seguir los pasos que se muestran
                después de tu compra.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/70">
              <KeyRound size={17} />
            </span>
            <div>
              <p className="font-semibold text-white">Clave digital</p>
              <p className="text-sm text-white/50">
                Es una edición digital del producto (CD-KEY).{" "}
                <span className="text-emerald-400">Entrega instantánea.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
