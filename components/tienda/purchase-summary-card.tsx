"use client";

import { useState } from "react";
import { CheckCircle2, Copy, Check } from "lucide-react";

import type { ItemCompra } from "@/lib/compras";

interface PurchaseSummaryCardProps {
  item: ItemCompra;
  onCanjear: () => void;
}

// "Región: Japón" is fixed copy for now, matching how this business actually
// operates (accounts get their region switched to Japan for cheaper family
// plans) — not derived from any DB column. If that ever varies per game,
// promote it to a real field on `juegos`/`codigos_juego`.
export function PurchaseSummaryCard({ item, onCanjear }: PurchaseSummaryCardProps) {
  const [copied, setCopied] = useState(false);
  const gradient = `linear-gradient(160deg, ${item.colorInicio ?? "#7c3aed"}, ${item.colorFin ?? "#1a0f2e"})`;

  const handleCopy = () => {
    if (!item.codigo) return;
    navigator.clipboard.writeText(item.codigo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5">
      <div className="flex gap-4 p-5">
        <div className="h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-xl border border-white/10">
          {item.imagenUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.imagenUrl} alt={item.nombre} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full" style={{ background: gradient }} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold">{item.nombre}</h3>
          {item.plataforma && <p className="text-sm text-white/50">{item.plataforma}</p>}
          {item.qty > 1 && <p className="text-xs text-white/30">Cantidad: {item.qty}</p>}

          <div className="mt-2 flex flex-wrap gap-2">
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-400">
              <CheckCircle2 size={12} />
              Pagado
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/70">
              Región: Japón
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-5 py-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/40">
          Tu código
        </p>
        <button
          onClick={handleCopy}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-400/30 bg-violet-500/10 px-4 py-3 text-left transition hover:bg-violet-500/20"
        >
          <span className="font-mono text-sm tracking-wide text-white">
            {item.codigo ?? "Código no disponible — contáctanos"}
          </span>
          {copied ? (
            <Check size={16} className="shrink-0 text-emerald-400" />
          ) : (
            <Copy size={16} className="shrink-0 text-white/50" />
          )}
        </button>

        <button
          onClick={onCanjear}
          className="mt-3 w-full rounded-2xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-white/80 transition hover:bg-white/10"
        >
          Ver cómo canjear el código (opcional)
        </button>
      </div>
    </div>
  );
}

export function PurchaseSummaryList({
  items,
  onCanjear,
}: {
  items: ItemCompra[];
  onCanjear: (item: ItemCompra) => void;
}) {
  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <PurchaseSummaryCard key={`${item.juegoId}-${i}`} item={item} onCanjear={() => onCanjear(item)} />
      ))}
    </div>
  );
}
