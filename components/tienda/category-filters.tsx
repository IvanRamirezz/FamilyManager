"use client";

import { CATEGORIAS } from "@/components/tienda/types";

interface CategoryFiltersProps {
  active: string;
  onChange: (category: string) => void;
}

export function CategoryFilters({ active, onChange }: CategoryFiltersProps) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {CATEGORIAS.map((cat) => {
        const isActive = cat === active;
        return (
          <button
            key={cat}
            onClick={() => onChange(cat)}
            className={`rounded-full px-5 py-2.5 text-sm font-medium transition ${
              isActive
                ? "bg-gradient-to-r from-violet-400 to-fuchsia-400 text-[#1a0f2e]"
                : "border border-white/10 bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
            }`}
          >
            {cat}
          </button>
        );
      })}
    </div>
  );
}
