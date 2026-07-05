"use client";

import { useState } from "react";
import { Star, Check } from "lucide-react";

import type { Juego } from "@/components/tienda/types";
import { formatPrice, type Currency } from "@/lib/currency";

interface HeroBannerProps {
  game: Juego;
  onAdd: (game: Juego) => void;
  currency: Currency;
}

export function HeroBanner({ game, onAdd, currency }: HeroBannerProps) {
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    onAdd(game);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const gradient = `linear-gradient(135deg, ${game.color_inicio ?? "#7c3aed"}, ${game.color_fin ?? "#db2777"})`;

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-white/10 p-10"
      style={{
        background: `linear-gradient(120deg, ${game.color_inicio ?? "#3a1a5c"}33, ${game.color_fin ?? "#db2777"}22), #0d0a14`,
      }}
    >
      <div className="grid gap-10 md:grid-cols-2 md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80">
            <Star size={12} className="fill-current" />
            JUEGO DESTACADO
          </span>

          <h1 className="mt-5 text-4xl font-bold leading-tight text-white sm:text-5xl">
            {game.nombre}
          </h1>

          {game.descripcion && (
            <p className="mt-4 max-w-md text-white/60">{game.descripcion}</p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              onClick={handleAdd}
              className="rounded-2xl bg-gradient-to-r from-violet-400 to-fuchsia-400 px-6 py-3.5 font-semibold text-[#1a0f2e] transition hover:opacity-90"
            >
              {added ? "¡Agregado! ✓" : `Comprar código — ${formatPrice(game.precio, currency)}`}
            </button>
            <span className="flex items-center gap-1.5 text-sm text-emerald-400">
              <Check size={16} />
              Entrega instantánea
            </span>
          </div>
        </div>

        <div className="relative mx-auto aspect-[3/4] w-full max-w-[280px] overflow-hidden rounded-2xl border border-white/10">
          {game.imagen_url ? (
            <img
              src={game.imagen_url}
              alt={game.nombre}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <>
              <div className="absolute inset-0" style={{ background: gradient }} />
              <span className="absolute bottom-3 left-3 rounded-lg bg-black/40 px-2.5 py-1 font-mono text-[11px] text-white/80 backdrop-blur">
                portada — {game.nombre}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
