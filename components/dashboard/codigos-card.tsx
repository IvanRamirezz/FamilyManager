"use client";

import { useEffect, useState } from "react";
import { Copy, Check, CheckCircle2, Plus, Trash2, KeyRound } from "lucide-react";

import { supabase } from "@/lib/supabase";

// Old per-browser storage. Any codes still saved here are moved into the
// `codigos_online` table once, then the key is removed.
const LEGACY_STORAGE_KEY = "fm_codigos_online";

interface Codigo {
  id: string;
  codigo: string;
  canjeado: boolean;
}

async function migrateLegacyCodes() {
  let legacy: { code?: string }[] = [];
  try {
    legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) ?? "[]");
  } catch {
    return;
  }
  const rows = legacy
    .map((c) => (c.code ?? "").trim())
    .filter(Boolean)
    .map((codigo) => ({ codigo }));
  if (rows.length === 0) {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return;
  }
  const { error } = await supabase.from("codigos_online").insert(rows);
  if (!error) localStorage.removeItem(LEGACY_STORAGE_KEY);
}

// select("*") instead of naming `canjeado`, so loading/adding still works
// if 2026-12-25-codigos-online-canjeado.sql hasn't been run yet.
function toCodigo(row: { id: string; codigo: string; canjeado?: boolean | null }): Codigo {
  return { id: row.id, codigo: row.codigo, canjeado: row.canjeado ?? false };
}

async function fetchCodigos() {
  return supabase
    .from("codigos_online")
    .select("*")
    .order("created_at", { ascending: true });
}

export function CodigosCard() {
  const [codigos, setCodigos] = useState<Codigo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    migrateLegacyCodes()
      .then(fetchCodigos)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setError("No se pudieron cargar los códigos.");
        else setCodigos((data ?? []).map(toCodigo));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAdd() {
    const trimmed = code.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("codigos_online")
      .insert({ codigo: trimmed })
      .select("*")
      .single();
    setSaving(false);
    if (error || !data) {
      setError("No se pudo guardar el código.");
      return;
    }
    setError(null);
    setCodigos((prev) => [...prev, toCodigo(data)]);
    setCode("");
    setAdding(false);
  }

  async function handleToggleCanjeado(c: Codigo) {
    const next = !c.canjeado;
    setCodigos((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, canjeado: next } : x))
    );
    const { error } = await supabase
      .from("codigos_online")
      .update({ canjeado: next })
      .eq("id", c.id);
    if (error) {
      setCodigos((prev) =>
        prev.map((x) => (x.id === c.id ? { ...x, canjeado: c.canjeado } : x))
      );
      setError("No se pudo actualizar el código.");
    }
  }

  async function handleDelete(id: string) {
    setConfirmDeleteId(null);
    const prev = codigos;
    setCodigos(prev.filter((c) => c.id !== id));
    const { error } = await supabase.from("codigos_online").delete().eq("id", id);
    if (error) {
      setCodigos(prev);
      setError("No se pudo eliminar el código.");
    }
  }

  function handleCopy(c: Codigo) {
    navigator.clipboard.writeText(c.codigo);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <KeyRound size={16} className="text-[#A8DADC]" />
          <h2 className="text-base font-semibold">Códigos Online</h2>
        </div>
        <button
          onClick={() => setAdding((v) => !v)}
          className="flex items-center gap-1 rounded-xl bg-[#134B5F] px-3 py-2 text-xs transition hover:bg-[#1a6078]"
        >
          <Plus size={12} />
          Agregar
        </button>
      </div>

      {adding && (
        <div className="mb-4 flex gap-2">
          <input
            autoFocus
            placeholder="Código"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            className="flex-1 min-w-0 rounded-xl border border-white/10 bg-white/10 px-3 py-2 font-mono text-base text-white placeholder:text-white/30 outline-none focus:border-white/30 sm:text-sm"
          />
          <button
            onClick={handleAdd}
            disabled={saving}
            className="rounded-xl bg-[#2B6C84] px-3 py-2 text-sm transition hover:bg-[#34819d] disabled:opacity-50"
          >
            {saving ? "…" : "OK"}
          </button>
        </div>
      )}

      {error && (
        <p className="mb-3 rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-xs text-white/30 text-center py-6">
          Cargando…
        </p>
      ) : codigos.length === 0 && error ? null : codigos.length === 0 ? (
        <p className="text-xs text-white/30 text-center py-6">
          Sin códigos guardados.
        </p>
      ) : (
        <div className="divide-y divide-white/5">
          {[...codigos.filter((c) => !c.canjeado), ...codigos.filter((c) => c.canjeado)].map((c) =>
            confirmDeleteId === c.id ? (
              <div key={c.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0 flex-1 truncate text-sm text-white/70">
                  ¿Eliminar <span className="font-mono text-white">{c.codigo}</span>?
                </span>
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="shrink-0 rounded-lg px-3 py-1.5 text-xs text-white/60 transition hover:bg-white/10 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="shrink-0 rounded-lg bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-400 transition hover:bg-red-500/25"
                >
                  Eliminar
                </button>
              </div>
            ) : (
              <div key={c.id} className="flex items-center justify-between gap-1 py-2">
                <span
                  className={`min-w-0 flex-1 truncate rounded-lg px-3 py-1 font-mono text-sm ${
                    c.canjeado
                      ? "bg-white/5 text-white/40 line-through"
                      : "bg-white/10 text-white"
                  }`}
                >
                  {c.codigo}
                </span>
                <button
                  onClick={() => handleToggleCanjeado(c)}
                  title={c.canjeado ? "Marcar como disponible" : "Marcar como canjeado"}
                  aria-pressed={c.canjeado}
                  className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs transition ${
                    c.canjeado
                      ? "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                      : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <CheckCircle2 size={13} />
                  Canjeado
                </button>
                <button
                  onClick={() => handleCopy(c)}
                  className="shrink-0 rounded-lg p-2 text-white/40 transition hover:bg-white/10 hover:text-white"
                  title="Copiar"
                  aria-label="Copiar"
                >
                  {copiedId === c.id
                    ? <Check size={14} className="text-emerald-400" />
                    : <Copy size={14} />}
                </button>
                <button
                  onClick={() => setConfirmDeleteId(c.id)}
                  className="shrink-0 rounded-lg p-2 text-white/30 transition hover:bg-white/10 hover:text-red-400"
                  title="Eliminar"
                  aria-label="Eliminar"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
