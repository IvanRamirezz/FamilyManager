"use client";

import { useEffect, useState } from "react";
import { Pencil, Eye, EyeOff, Plus, Star } from "lucide-react";

import { supabase } from "@/lib/supabase";
import type { Juego } from "@/components/tienda/types";
import { JuegoFormModal } from "@/components/juegos/juego-form-modal";
import { formatPrice } from "@/lib/currency";

export function JuegosTable() {
  const [juegos, setJuegos] = useState<Juego[]>([]);
  const [editing, setEditing] = useState<Juego | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchJuegos();
  }, []);

  const fetchJuegos = async () => {
    const { data, error } = await supabase
      .from("juegos")
      .select("*")
      .order("orden");

    if (error) {
      console.error(error);
      return;
    }
    setJuegos(data ?? []);
  };

  // Games can't be hard-deleted once sold (items_compra references them by
  // id), so "eliminar" toggles `activo` instead — it hides the game from
  // the public /tienda catalog while keeping past orders intact.
  const toggleActivo = async (juego: Juego) => {
    const activating = !juego.activo;
    if (
      !activating &&
      !confirm(
        `¿Desactivar "${juego.nombre}"? Dejará de verse en la tienda pública, pero conservas el historial de compras.`
      )
    )
      return;

    const { error } = await supabase
      .from("juegos")
      .update({ activo: activating })
      .eq("id", juego.id);

    if (error) {
      console.error(error);
      return;
    }
    setJuegos((prev) =>
      prev.map((j) => (j.id === juego.id ? { ...j, activo: activating } : j))
    );
  };

  return (
    <>
      {creating && (
        <JuegoFormModal
          juego={null}
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            fetchJuegos();
          }}
        />
      )}

      {editing && (
        <JuegoFormModal
          juego={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            fetchJuegos();
          }}
        />
      )}

      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold">Juegos</h1>
          <p className="mt-2 text-white/60">
            Catálogo de la tienda pública (
            <a href="/tienda" target="_blank" className="underline hover:text-white">
              /tienda
            </a>
            ).
          </p>
        </div>

        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 rounded-2xl bg-[#2B6C84] px-5 py-3 text-sm font-medium transition hover:bg-[#34819d]"
        >
          <Plus size={16} />
          Agregar juego
        </button>
      </div>

      <div className="space-y-3">
        {juegos.length === 0 && (
          <p className="py-16 text-center text-white/30">
            No hay juegos en el catálogo todavía.
          </p>
        )}

        {juegos.map((juego) => {
          const hasDiscount =
            juego.precio_original != null && juego.precio_original > juego.precio;

          return (
            <div
              key={juego.id}
              className={`flex items-center gap-5 rounded-3xl border border-white/5 bg-white/5 px-6 py-4 ${
                juego.activo ? "" : "opacity-50"
              }`}
            >
              <div
                className="h-16 w-12 shrink-0 overflow-hidden rounded-xl border border-white/10"
                style={
                  juego.imagen_url
                    ? undefined
                    : {
                        background: `linear-gradient(160deg, ${juego.color_inicio ?? "#7c3aed"}, ${juego.color_fin ?? "#1a0f2e"})`,
                      }
                }
              >
                {juego.imagen_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={juego.imagen_url}
                    alt={juego.nombre}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="truncate font-semibold">{juego.nombre}</h3>
                  {juego.destacado && (
                    <span className="flex items-center gap-1 rounded-full bg-violet-500/15 px-2 py-0.5 text-[11px] font-medium text-violet-300">
                      <Star size={10} className="fill-current" />
                      Destacado
                    </span>
                  )}
                  {!juego.activo && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/50">
                      Inactivo
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-white/50">
                  {juego.categoria} · {juego.plataforma ?? "sin plataforma"} · orden {juego.orden}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-semibold text-white">{formatPrice(juego.precio, "MXN")}</p>
                {hasDiscount && (
                  <p className="text-xs text-white/40 line-through">
                    {formatPrice(juego.precio_original!, "MXN")}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => setEditing(juego)}
                  className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400 transition hover:bg-blue-500/20"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => toggleActivo(juego)}
                  title={juego.activo ? "Desactivar" : "Activar"}
                  className={
                    juego.activo
                      ? "rounded-xl bg-red-500/10 p-2.5 text-red-400 transition hover:bg-red-500/20"
                      : "rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400 transition hover:bg-emerald-500/20"
                  }
                >
                  {juego.activo ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
