"use client";

import { motion } from "framer-motion";
import { Plus, Check } from "lucide-react";

import {
  PLATAFORMA_BADGE_CLASS,
  PLATAFORMA_BADGE_DEFAULT,
  type Juego,
} from "@/components/tienda/types";
import { formatPrice, type Currency } from "@/lib/currency";

interface GameCardProps {
  game: Juego;
  isAdded: boolean;
  onAdd: (game: Juego) => void;
  onViewDetail: (game: Juego) => void;
  currency: Currency;
}

export function GameCard({ game, isAdded, onAdd, onViewDetail, currency }: GameCardProps) {
  const hasDiscount =
    game.precio_original != null && game.precio_original > game.precio;
  const discountPct = hasDiscount
    ? Math.round((1 - game.precio / game.precio_original!) * 100)
    : 0;

  const gradient = `linear-gradient(160deg, ${game.color_inicio ?? "#7c3aed"}, ${game.color_fin ?? "#1a0f2e"})`;

  return (
    <motion.div
      onClick={() => onViewDetail(game)}
      className="cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-white/5"
      whileHover={{
        scale: 1.03,
        boxShadow: "0 14px 32px -8px rgba(168,85,247,0.45)",
      }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <div className="relative aspect-[3/4]">
        {/* Plain <img> for now — swap to next/image once cover art has a
            fixed host and next.config.ts allows that domain. */}
        {game.imagen_url ? (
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

      <div className="p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-300">
          {game.categoria}
        </p>
        <h3 className="mt-1 truncate font-semibold text-white">{game.nombre}</h3>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-semibold text-white">
            {formatPrice(game.precio, currency)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-white/40 line-through">
              {formatPrice(game.precio_original!, currency)}
            </span>
          )}
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onAdd(game);
          }}
          className={`mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            isAdded
              ? "bg-emerald-500 text-white"
              : "bg-gradient-to-r from-violet-400 to-fuchsia-400 text-[#1a0f2e] hover:opacity-90 hover:shadow-lg hover:shadow-fuchsia-500/30"
          }`}
        >
          {isAdded ? <Check size={14} /> : <Plus size={14} />}
          {isAdded ? "Agregado" : "Agregar al carrito"}
        </button>
      </div>
    </motion.div>
  );
}
