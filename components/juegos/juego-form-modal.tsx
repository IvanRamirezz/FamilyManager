"use client";

import { useEffect, useRef, useState } from "react";
import { X, Save, ImageIcon, Trash2, Plus } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { CATEGORIAS, PLATAFORMAS, type Juego } from "@/components/tienda/types";

const CATEGORIAS_JUEGO = CATEGORIAS.filter((c) => c !== "Todos");
const IMAGE_BUCKET = "juegos";

type CodigoJuego = {
  id: string;
  codigo: string;
  usado: boolean;
};

interface JuegoFormModalProps {
  juego: Juego | null; // null = crear, con valor = editar
  onClose: () => void;
  onSaved: () => void;
}

export function JuegoFormModal({ juego, onClose, onSaved }: JuegoFormModalProps) {
  const [nombre, setNombre] = useState(juego?.nombre ?? "");
  const [categoria, setCategoria] = useState(juego?.categoria ?? CATEGORIAS_JUEGO[0]);
  const [descripcion, setDescripcion] = useState(juego?.descripcion ?? "");
  const [precio, setPrecio] = useState(juego ? String(juego.precio) : "");
  const [precioOriginal, setPrecioOriginal] = useState(
    juego?.precio_original != null ? String(juego.precio_original) : ""
  );
  const [plataforma, setPlataforma] = useState(juego?.plataforma ?? PLATAFORMAS[0]);
  const [imagenUrl, setImagenUrl] = useState(juego?.imagen_url ?? "");
  const [colorInicio, setColorInicio] = useState(juego?.color_inicio ?? "#7c3aed");
  const [colorFin, setColorFin] = useState(juego?.color_fin ?? "#1a0f2e");
  const [destacado, setDestacado] = useState(juego?.destacado ?? false);
  const [orden, setOrden] = useState(juego ? String(juego.orden) : "0");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [codigos, setCodigos] = useState<CodigoJuego[]>([]);
  const [nuevosCodigos, setNuevosCodigos] = useState("");
  const [loadingCodigos, setLoadingCodigos] = useState(false);

  useEffect(() => {
    if (juego) fetchCodigos();
  }, [juego?.id]);

  const fetchCodigos = async () => {
    if (!juego) return;
    const { data, error } = await supabase
      .from("codigos_juego")
      .select("*")
      .eq("juego_id", juego.id)
      .order("created_at");

    if (error) { console.error(error); return; }
    setCodigos(data ?? []);
  };

  const addCodigos = async () => {
    if (!juego) return;
    const nuevos = nuevosCodigos
      .split("\n")
      .map((c) => c.trim())
      .filter(Boolean);
    if (nuevos.length === 0) return;

    setLoadingCodigos(true);
    const { error } = await supabase
      .from("codigos_juego")
      .insert(nuevos.map((codigo) => ({ juego_id: juego.id, codigo })));
    setLoadingCodigos(false);

    if (error) {
      console.error(error);
      alert("Error al guardar los códigos");
      return;
    }
    setNuevosCodigos("");
    fetchCodigos();
  };

  const deleteCodigo = async (id: string) => {
    if (!confirm("¿Eliminar este código?")) return;
    const { error } = await supabase.from("codigos_juego").delete().eq("id", id);
    if (error) { console.error(error); return; }
    setCodigos((prev) => prev.filter((c) => c.id !== id));
  };

  const uploadImage = async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setUploading(true);
    setUploadError(null);

    const ext = file.name.split(".").pop();
    const path = `${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(path, file);

    if (error) {
      setUploading(false);
      setUploadError(error.message);
      return;
    }

    const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
    setImagenUrl(data.publicUrl);
    setUploading(false);
  };

  const handleSave = async () => {
    if (!nombre.trim() || !precio) {
      alert("Completa al menos el nombre y el precio");
      return;
    }

    setLoading(true);

    const row = {
      nombre: nombre.trim(),
      categoria,
      descripcion: descripcion.trim() || null,
      precio: Number(precio),
      precio_original: precioOriginal ? Number(precioOriginal) : null,
      plataforma,
      imagen_url: imagenUrl.trim() || null,
      color_inicio: colorInicio,
      color_fin: colorFin,
      destacado,
      orden: Number(orden) || 0,
    };

    const { error } = juego
      ? await supabase.from("juegos").update(row).eq("id", juego.id)
      : await supabase.from("juegos").insert(row);

    setLoading(false);

    if (error) {
      console.error(error);
      alert("Error al guardar el juego");
      return;
    }

    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-3xl border border-white/10 bg-[#071E26] p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold">
            {juego ? "Editar juego" : "Agregar juego"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-xl bg-white/10 p-2 transition hover:bg-white/20"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto pr-1">
          <div>
            <label className="mb-1 block text-xs text-white/40">Nombre</label>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Aurora Drift: Edición Definitiva"
              className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-white/40">Categoría</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white outline-none focus:border-white/30 [color-scheme:dark]"
              >
                {CATEGORIAS_JUEGO.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/40">Plataforma</label>
              <select
                value={plataforma}
                onChange={(e) => setPlataforma(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white outline-none focus:border-white/30 [color-scheme:dark]"
              >
                {PLATAFORMAS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/40">
              Descripción <span className="text-white/25">(solo se muestra si es el juego destacado)</span>
            </label>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              rows={2}
              placeholder="Descripción corta para el banner"
              className="w-full resize-none rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-white/40">
                Precio <span className="text-white/25">(MXN)</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                placeholder="599.00"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/40">
                Precio original <span className="text-white/25">(MXN, opcional, para descuento)</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={precioOriginal}
                onChange={(e) => setPrecioOriginal(e.target.value)}
                placeholder="Sin descuento"
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/40">
              Portada <span className="text-white/25">(opcional; sin ella se usa el degradado de color)</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadImage(f);
              }}
            />

            {imagenUrl ? (
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagenUrl}
                  alt="Portada"
                  className="h-16 w-12 shrink-0 rounded-lg object-cover"
                />
                <span className="min-w-0 flex-1 truncate text-xs text-white/50">
                  {imagenUrl}
                </span>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-xs transition hover:bg-white/20"
                >
                  Cambiar
                </button>
                <button
                  onClick={() => setImagenUrl("")}
                  className="shrink-0 rounded-lg bg-red-500/10 p-1.5 text-red-400 transition hover:bg-red-500/20"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ) : (
              <div
                onClick={() => !uploading && fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const f = e.dataTransfer.files[0];
                  if (f) uploadImage(f);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed py-6 text-center transition ${
                  isDragging
                    ? "border-[#2B6C84] bg-[#2B6C84]/10"
                    : "border-white/10 hover:border-white/25 hover:bg-white/5"
                } ${uploading ? "pointer-events-none opacity-60" : ""}`}
              >
                <ImageIcon size={18} className="text-white/30" />
                <p className="text-sm text-white/50">
                  {uploading ? "Subiendo…" : "Arrastra una imagen o haz clic para subir"}
                </p>
                {uploadError && (
                  <p className="text-xs text-red-400">Error: {uploadError}</p>
                )}
              </div>
            )}

            <input
              value={imagenUrl}
              onChange={(e) => setImagenUrl(e.target.value)}
              placeholder="…o pega una URL ya hosteada"
              className="mt-2 w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-2.5 text-xs text-white placeholder:text-white/30 outline-none focus:border-white/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-white/40">Color inicio</label>
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-3 py-2">
                <input
                  type="color"
                  value={colorInicio}
                  onChange={(e) => setColorInicio(e.target.value)}
                  className="h-7 w-7 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                />
                <input
                  value={colorInicio}
                  onChange={(e) => setColorInicio(e.target.value)}
                  className="w-full bg-transparent text-sm text-white outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/40">Color fin</label>
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-3 py-2">
                <input
                  type="color"
                  value={colorFin}
                  onChange={(e) => setColorFin(e.target.value)}
                  className="h-7 w-7 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                />
                <input
                  value={colorFin}
                  onChange={(e) => setColorFin(e.target.value)}
                  className="w-full bg-transparent text-sm text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-white/40">
                Orden <span className="text-white/25">(menor = primero)</span>
              </label>
              <input
                type="number"
                value={orden}
                onChange={(e) => setOrden(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white outline-none focus:border-white/30"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 self-end pb-3 text-sm text-white/70">
              <input
                type="checkbox"
                checked={destacado}
                onChange={(e) => setDestacado(e.target.checked)}
                className="h-4 w-4 accent-[#2B6C84]"
              />
              Juego destacado (hero de la tienda)
            </label>
          </div>

          <div className="border-t border-white/10 pt-3">
            <label className="mb-1 block text-xs text-white/40">
              Códigos de descarga{" "}
              <span className="text-white/25">(stock disponible para asignar al vender)</span>
            </label>

            {!juego ? (
              <p className="rounded-2xl border border-dashed border-white/10 px-4 py-3 text-xs text-white/30">
                Guarda el juego primero — podrás agregar sus códigos al editarlo.
              </p>
            ) : (
              <>
                <div className="mb-2 flex gap-2">
                  <textarea
                    value={nuevosCodigos}
                    onChange={(e) => setNuevosCodigos(e.target.value)}
                    rows={2}
                    placeholder={"Un código por línea"}
                    className="w-full resize-none rounded-2xl border border-white/10 bg-white/10 px-4 py-3 font-mono text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
                  />
                  <button
                    onClick={addCodigos}
                    disabled={loadingCodigos || !nuevosCodigos.trim()}
                    className="flex shrink-0 items-center gap-1 self-start rounded-xl bg-[#134B5F] px-4 py-3 text-sm transition hover:bg-[#1a6078] disabled:opacity-50"
                  >
                    <Plus size={14} />
                    Agregar
                  </button>
                </div>

                {codigos.length === 0 ? (
                  <p className="text-xs text-white/30">Sin códigos cargados todavía.</p>
                ) : (
                  <div className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                    {codigos.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2"
                      >
                        <span className="truncate font-mono text-xs text-white/80">{c.codigo}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              c.usado
                                ? "bg-white/10 text-white/40"
                                : "bg-emerald-500/15 text-emerald-400"
                            }`}
                          >
                            {c.usado ? "Usado" : "Disponible"}
                          </span>
                          {!c.usado && (
                            <button
                              onClick={() => deleteCodigo(c.id)}
                              className="text-white/30 transition hover:text-red-400"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-2xl border border-white/10 bg-white/5 py-3 text-sm transition hover:bg-white/10"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#2B6C84] py-3 text-sm font-medium transition hover:bg-[#34819d] disabled:opacity-50"
          >
            <Save size={16} />
            {loading ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}
