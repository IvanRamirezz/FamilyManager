"use client";

import { useState } from "react";
import { X, Lock, Calendar, Eye, EyeOff } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { normalizeEmail } from "@/lib/email-generator";
import { COSTO_SUSCRIPCION_DEFAULT, type Propietario } from "@/lib/ganancias";
import { PropietarioToggle } from "@/components/dashboard/propietario-toggle";

function today(): string {
  return new Date().toISOString().split("T")[0];
}

function addOneYear(date: string): string {
  const d = new Date(date);
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split("T")[0];
}

function generatePassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(
    { length: 12 },
    () => chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

// Next "Grupo #N": highest existing number + 1, so deleted groups never
// cause a repeated number.
export function nextGroupName(nombres: string[]): string {
  const max = nombres.reduce((acc, n) => {
    const m = n.match(/#\s*(\d+)/);
    return m ? Math.max(acc, Number(m[1])) : acc;
  }, 0);
  return `Grupo #${(max || nombres.length) + 1}`;
}

interface Props {
  defaultNombre: string;
  onClose: () => void;
  onCreated: () => void;
}

const inputBox =
  "flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 focus-within:border-white/30";
const inputClass =
  "min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-white/30 sm:text-sm";
const genButton =
  "flex shrink-0 items-center gap-1.5 rounded-xl bg-[#134B5F] px-3 py-2 text-xs transition hover:bg-[#1a6078]";

export function CreateGroupModal({ defaultNombre, onClose, onCreated }: Props) {
  const [nombre, setNombre] = useState(defaultNombre);
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(true);
  const [fechaInicio, setFechaInicio] = useState(today());
  const [propietario, setPropietario] = useState<Propietario>("admin");
  const [costo, setCosto] = useState(String(COSTO_SUSCRIPCION_DEFAULT));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fechaFin = fechaInicio ? addOneYear(fechaInicio) : "";

  async function handleSave() {
    const n = nombre.trim();
    const c = correo.trim();
    if (!n || !c || !password || !fechaInicio) {
      setError("Completa todos los campos.");
      return;
    }
    if (!c.includes("@")) {
      setError("El correo no es válido.");
      return;
    }
    const costoNum = Number(costo);
    if (costo.trim() === "" || !Number.isFinite(costoNum) || costoNum < 0) {
      setError("El costo de la suscripción no es válido.");
      return;
    }

    setError(null);
    setSaving(true);

    const [{ data: sameName }, { data: sameEmail }] = await Promise.all([
      supabase.from("grupos").select("id").eq("nombre", n).maybeSingle(),
      supabase.from("grupos").select("id").eq("correo", c).maybeSingle(),
    ]);

    if (sameName) {
      setSaving(false);
      setError("Ya existe un grupo con ese nombre.");
      return;
    }
    if (sameEmail) {
      setSaving(false);
      setError("Ese correo ya está en otro grupo.");
      return;
    }

    const { error } = await supabase.from("grupos").insert({
      nombre: n,
      correo: c,
      correo_normalizado: normalizeEmail(c),
      password,
      fecha_inicio: new Date(fechaInicio).toISOString(),
      fecha_fin: new Date(fechaFin).toISOString(),
      propietario,
      costo_suscripcion: costoNum,
    });

    setSaving(false);

    if (error) {
      console.error(error);
      setError("No se pudo crear el grupo.");
      return;
    }

    onCreated();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-[#071E26] p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Agregar grupo</h2>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-xl bg-white/10 p-2 transition hover:bg-white/20"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-white/40">¿De quién es el grupo?</label>
            <PropietarioToggle value={propietario} onChange={setPropietario} />
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/40">Nombre</label>
            <div className={inputBox}>
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/40">Correo del grupo</label>
            <div className={inputBox}>
              <input
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="correo@gmail.com"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/40">Contraseña</label>
            <div className={inputBox}>
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña"
                className={`${inputClass} font-mono`}
              />
              <button
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="shrink-0 p-1 text-white/40 transition hover:text-white"
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button onClick={() => setPassword(generatePassword())} className={genButton}>
                <Lock size={13} />
                Generar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-white/40">Fecha de inicio</label>
              <div className={inputBox}>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className={`${inputClass} [color-scheme:dark]`}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/40">Fecha de fin (auto)</label>
              <div className="flex items-center gap-2 rounded-2xl border border-white/5 px-4 py-3 text-sm text-white/50">
                <Calendar size={14} className="shrink-0" />
                {fechaFin ? new Date(`${fechaFin}T00:00`).toLocaleDateString("es-MX") : "—"}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/40">Costo total de la suscripción (MXN)</label>
            <div className={inputBox}>
              <span className="text-sm text-white/40">$</span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={costo}
                onChange={(e) => setCosto(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-400">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-2xl bg-white/10 py-3 text-sm transition hover:bg-white/20"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-2xl bg-[#2B6C84] py-3 text-sm font-medium transition hover:bg-[#34819d] disabled:opacity-50"
          >
            {saving ? "Guardando…" : "Crear grupo"}
          </button>
        </div>
      </div>
    </div>
  );
}
