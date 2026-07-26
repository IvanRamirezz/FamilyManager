"use client";

import { ArrowUpDown } from "lucide-react";

export type SortOrder = "none" | "asc" | "desc";

interface SortSelectProps {
  value: SortOrder;
  onChange: (value: SortOrder) => void;
}

export function SortSelect({ value, onChange }: SortSelectProps) {
  return (
    <div className="relative shrink-0">
      <ArrowUpDown
        size={15}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40"
      />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as SortOrder)}
        className="cursor-pointer appearance-none rounded-full border border-white/10 bg-white/5 py-2.5 pl-9 pr-8 text-sm font-medium text-white/70 outline-none transition hover:bg-white/10 hover:text-white focus:border-white/30 [color-scheme:dark]"
      >
        <option value="none">Ordenar por precio</option>
        <option value="asc">Precio: menor a mayor</option>
        <option value="desc">Precio: mayor a menor</option>
      </select>
    </div>
  );
}
