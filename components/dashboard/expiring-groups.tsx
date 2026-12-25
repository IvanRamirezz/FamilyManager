"use client";

import { useEffect, useState } from "react";

import { ChevronRight } from "lucide-react";

import { supabase } from "@/lib/supabase";

const SLOTS = 7;

type Grupo = {
  id: string;
  nombre: string;
  correo: string;
  fecha_fin: string;
  miembros: number;
};

function daysUntil(dateStr: string): number {
  const diff =
    new Date(dateStr).getTime() -
    new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}


function statusBadge(days: number): {
  label: string;
  className: string;
} {
  if (days <= 7)
    return {
      label: "Atención",
      className:
        "bg-red-500/15 text-red-400 border border-red-500/20",
    };
  if (days <= 15)
    return {
      label: "Próximo a vencer",
      className:
        "bg-orange-500/15 text-orange-400 border border-orange-500/20",
    };
  return {
    label: "Próximo a vencer",
    className:
      "bg-yellow-500/15 text-yellow-400 border border-yellow-500/20",
  };
}

interface Props {
  onNavigate: (view: string) => void;
}

export function ExpiringGroups({ onNavigate }: Props) {
  const [groups, setGroups] = useState<Grupo[]>(
    []
  );

  useEffect(() => {
    const now = new Date();
    const in30 = new Date();
    in30.setDate(in30.getDate() + 30);

    supabase
      .from("grupos")
      .select("id, nombre, correo, fecha_fin, miembros")
      .gte("fecha_fin", now.toISOString())
      .lte("fecha_fin", in30.toISOString())
      .order("fecha_fin", { ascending: true })
      .limit(10)
      .then(({ data }) => {
        if (data) setGroups(data);
      });
  }, []);

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Grupos próximos a vencer
        </h2>
        {groups.length > 0 && (
          <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/60">
            {groups.length}
          </span>
        )}
      </div>

      {groups.length === 0 ? (
        <p className="py-8 text-center text-sm text-white/40">
          Ningún grupo vence en los próximos 30 días.
        </p>
      ) : (
        <>
          {/* Mobile: one card per group */}
          <div className="space-y-3 md:hidden">
            {groups.map((g) => {
              const days = daysUntil(g.fecha_fin);
              const pct = Math.round((g.miembros / SLOTS) * 100);
              const badge = statusBadge(days);

              return (
                <div
                  key={g.id}
                  className="rounded-2xl border border-white/5 bg-white/5 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{g.nombre}</p>
                      <p className="truncate text-xs text-white/50">
                        {g.correo}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                    <span className={days <= 7 ? "text-red-400" : "text-orange-400"}>
                      {new Date(g.fecha_fin).toLocaleDateString("es-MX")}{" "}
                      <span className="text-xs">({days} días)</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-white/50">
                        {g.miembros} / {SLOTS}
                      </span>
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-amber-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tablet/desktop: table */}
          <table className="hidden w-full table-fixed text-sm md:table">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs text-white/40">
                <th className="w-[18%] pb-3 font-normal">Grupo</th>
                <th className="w-[30%] pb-3 font-normal">Correo</th>
                <th className="w-[20%] pb-3 font-normal">Fin</th>
                <th className="w-[16%] pb-3 font-normal">Miembros</th>
                <th className="w-[16%] pb-3 font-normal">Estado</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">
              {groups.map((g) => {
                const days = daysUntil(g.fecha_fin);
                const pct = Math.round((g.miembros / SLOTS) * 100);
                const badge = statusBadge(days);

                return (
                  <tr key={g.id}>
                    <td className="truncate py-3 pr-3 font-medium">
                      {g.nombre}
                    </td>

                    <td className="truncate py-3 pr-3 text-white/50" title={g.correo}>
                      {g.correo}
                    </td>

                    <td className="py-3 pr-3">
                      <span className={days <= 7 ? "text-red-400" : "text-orange-400"}>
                        {new Date(g.fecha_fin).toLocaleDateString("es-MX")}
                        <span className="block text-xs">({days} días)</span>
                      </span>
                    </td>

                    <td className="py-3 pr-3">
                      <span className="text-white/50">
                        {g.miembros} / {SLOTS}
                      </span>
                      <div className="mt-1.5 h-1.5 w-full max-w-20 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-amber-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <button
            onClick={() => onNavigate("Grupos")}
            className="mt-5 flex w-full items-center justify-center gap-1 py-2 text-sm text-white/40 transition hover:text-white/70"
          >
            Ver todos los grupos
            <ChevronRight size={14} />
          </button>
        </>
      )}
    </div>
  );
}
