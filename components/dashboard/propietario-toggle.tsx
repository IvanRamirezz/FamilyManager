"use client";

import { PROPIETARIOS, type Propietario } from "@/lib/ganancias";

const ACTIVE: Record<Propietario, string> = {
  admin: "bg-[#2B6C84] text-white",
  nancy: "bg-fuchsia-600 text-white",
};

export function PropietarioToggle({
  value,
  onChange,
}: {
  value: Propietario;
  onChange: (p: Propietario) => void;
}) {
  return (
    <div className="flex rounded-2xl border border-white/10 bg-white/5 p-1">
      {PROPIETARIOS.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onChange(p.id)}
          aria-pressed={value === p.id}
          className={`flex-1 rounded-xl py-2 text-sm font-medium transition ${
            value === p.id ? ACTIVE[p.id] : "text-white/50 hover:text-white/80"
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
