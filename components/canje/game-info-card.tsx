"use client";

import { useState } from "react";
import { CheckCircle2, Copy, Check } from "lucide-react";

interface GameInfoCardProps {
  nombre: string;
  codigo: string;
  imagenUrl?: string | null;
  colorInicio?: string | null;
  colorFin?: string | null;
  plataforma?: string | null;
}

export function GameInfoCard({
  nombre,
  codigo,
  imagenUrl,
  colorInicio,
  colorFin,
  plataforma,
}: GameInfoCardProps) {
  const [copied, setCopied] = useState(false);
  const gradient = `linear-gradient(160deg, ${colorInicio ?? "#7c3aed"}, ${colorFin ?? "#1a0f2e"})`;

  const handleCopy = () => {
    navigator.clipboard.writeText(codigo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="h-16 w-12 shrink-0 overflow-hidden rounded-xl border border-white/10">
          {imagenUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imagenUrl} alt={nombre} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full" style={{ background: gradient }} />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-white">{nombre}</h3>
          {plataforma && <p className="text-xs text-white/50">{plataforma}</p>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
          <CheckCircle2 size={11} />
          Pagado
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/70">
          Región: Japón
        </span>
      </div>

      <div className="mt-4">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/40">
          Código
        </p>
        <button
          onClick={handleCopy}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 py-2.5 text-left transition hover:bg-violet-500/20"
        >
          <span className="font-mono text-sm tracking-wide text-white">{codigo}</span>
          {copied ? (
            <Check size={14} className="shrink-0 text-emerald-400" />
          ) : (
            <Copy size={14} className="shrink-0 text-white/50" />
          )}
        </button>
      </div>
    </div>
  );
}
