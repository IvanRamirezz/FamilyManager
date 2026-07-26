"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Building2,
  Store,
  Wallet,
  Copy,
  Check,
  QrCode,
  Clock,
  XCircle,
  MessageCircle,
} from "lucide-react";

import type { CartItem } from "@/components/tienda/cart-drawer";
import { PurchaseSummaryList } from "@/components/tienda/purchase-summary-card";
import { RedemptionWizardModal } from "@/components/canje/redemption-wizard-modal";
import { formatPrice } from "@/lib/currency";
import { SUPPORT_WHATSAPP } from "@/lib/support";
import { COUNTRY_CODES } from "@/lib/country-codes";
import { useSessionUser } from "@/lib/session-context";
import { getSessionUserId } from "@/lib/session-actions";
import {
  crearCompra,
  getCompra,
  subscribeToCompra,
  type Compra,
  type ItemCompra,
  type MetodoPago,
} from "@/lib/compras";

type Screen = "auth" | "resumen" | "pendiente" | "confirmado" | "rechazada";

const METODOS: { id: MetodoPago; label: string; icon: typeof Building2 }[] = [
  { id: "transferencia", label: "Transferencia bancaria", icon: Building2 },
  { id: "oxxo", label: "Pago en efectivo en OXXO", icon: Store },
  { id: "bbva", label: "Pago con BBVA", icon: Wallet },
];

// Real business payment info. Not read from an env var since it's meant to
// be shown to every buyer — it's not a secret, just the account details
// customers need to pay into.
const DATOS_TRANSFERENCIA = {
  banco: "NU",
  clabe: "638180010162263999",
  titular: "Ivan Ramirez",
};
const DATOS_OXXO = {
  referencia: "2242 1704 2049 9423",
};
const DATOS_BBVA = {
  cuenta: "159 327 7280",
  clabe: "012180015932772804",
  titular: "Ivan Martin Ramirez Rodriguez",
};

interface CheckoutModalProps {
  items: CartItem[];
  onClose: () => void;
  onOrderPlaced: () => void;
}

export function CheckoutModal({ items, onClose, onOrderPlaced }: CheckoutModalProps) {
  const router = useRouter();
  const user = useSessionUser();
  const hasStoredContact = Boolean(user?.name && user?.telefono);
  const [screen, setScreen] = useState<Screen>(() => (user ? "resumen" : "auth"));
  const [metodo, setMetodo] = useState<MetodoPago | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [compra, setCompra] = useState<Compra | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [wizardItem, setWizardItem] = useState<ItemCompra | null>(null);
  const [nombre, setNombre] = useState("");
  const [telefonoPrefix, setTelefonoPrefix] = useState("+52");
  const [telefono, setTelefono] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "registro">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authUsuario, setAuthUsuario] = useState("");
  const [authTelefonoPrefix, setAuthTelefonoPrefix] = useState("+52");
  const [authTelefono, setAuthTelefono] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuthSubmit = async () => {
    setAuthError("");
    setAuthLoading(true);

    const endpoint = authMode === "login" ? "/api/auth/ingresar" : "/api/auth/registro";
    const body =
      authMode === "login"
        ? { email: authEmail, password: authPassword }
        : {
            email: authEmail,
            password: authPassword,
            confirmPassword: authConfirmPassword,
            usuario: authUsuario,
            telefono: `${authTelefonoPrefix}${authTelefono.replace(/\D/g, "")}`,
          };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setAuthLoading(false);

    if (!data.ok) {
      setAuthError(data.error ?? "No se pudo continuar. Intenta de nuevo.");
      return;
    }

    setScreen("resumen");
    router.refresh();
  };

  const puedeConfirmar =
    Boolean(metodo) &&
    (hasStoredContact || (nombre.trim() !== "" && telefono.trim() !== ""));

  const total = items.reduce((sum, i) => sum + i.game.precio * i.qty, 0);

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Listen for the admin's "✅ Pago exitoso" / "❌ Pago erróneo" tap in
  // Telegram (app/api/telegram-webhook/route.ts) while this order sits
  // pending — no polling, no manual refresh needed.
  useEffect(() => {
    if (screen !== "pendiente" || !compra) return;

    return subscribeToCompra(compra.id, async (estado) => {
      if (estado === "pagada") {
        const actualizada = await getCompra(compra.id);
        if (actualizada) setCompra(actualizada);
        setScreen("confirmado");
      } else if (estado === "rechazada") {
        setScreen("rechazada");
      }
    });
  }, [screen, compra]);

  // TODO(real): this is where checkout would call a payment provider
  // (Stripe/Conekta/etc.) or generate a real transfer/OXXO reference tied to
  // the order, instead of just creating a "pendiente" row and notifying the
  // admin manually over Telegram.
  const handleConfirmarPago = async () => {
    if (!puedeConfirmar || !metodo) return;
    setPlacingOrder(true);

    const contacto = hasStoredContact
      ? { nombre: user!.name!, telefono: user!.telefono! }
      : {
          nombre: nombre.trim(),
          telefono: `${telefonoPrefix}${telefono.replace(/\D/g, "")}`,
        };

    const userId = await getSessionUserId();

    if (!userId) {
      setPlacingOrder(false);
      setScreen("auth");
      setAuthError("Tu sesión expiró. Inicia sesión de nuevo para continuar.");
      return;
    }

    const nueva = await crearCompra(
      items.map((i) => ({
        juegoId: i.game.id,
        nombre: i.game.nombre,
        imagenUrl: i.game.imagen_url,
        colorInicio: i.game.color_inicio,
        colorFin: i.game.color_fin,
        plataforma: i.game.plataforma,
        precio: i.game.precio,
        qty: i.qty,
      })),
      metodo,
      total,
      contacto,
      userId
    );

    setPlacingOrder(false);

    if (!nueva) {
      alert("No se pudo crear tu orden. Intenta de nuevo.");
      return;
    }

    setCompra(nueva);
    onOrderPlaced();
    setScreen("pendiente");

    // Fire-and-forget — the order already exists in Supabase even if the
    // Telegram notification fails to send for some reason.
    fetch("/api/notify-telegram-compra", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        compraId: nueva.id,
        items: nueva.items.map((i) => ({ nombre: i.nombre, qty: i.qty, precio: i.precio })),
        total: nueva.total,
        metodoPago: METODOS.find((m) => m.id === nueva.metodoPago)?.label ?? nueva.metodoPago,
        contactoNombre: nueva.contactoNombre,
        contactoTelefono: nueva.contactoTelefono,
      }),
    }).catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-10 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl rounded-3xl border border-white/10 bg-[#0d0a14] p-6 text-white sm:p-8">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 rounded-xl bg-white/10 p-2 transition hover:bg-white/20"
        >
          <X size={18} />
        </button>

        {screen === "auth" && (
          <>
            <h2 className="text-xl font-bold sm:text-2xl">
              {authMode === "login" ? "Inicia sesión para continuar" : "Crea tu cuenta para continuar"}
            </h2>
            <p className="mt-1 text-sm text-white/50">
              Necesitas una cuenta para completar tu compra y ver tus códigos después.
            </p>

            <div className="mt-6 space-y-3">
              <input
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                type="email"
                placeholder="Correo electrónico"
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />

              {authMode === "registro" && (
                <input
                  value={authUsuario}
                  onChange={(e) => setAuthUsuario(e.target.value)}
                  type="text"
                  placeholder="Usuario"
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
                />
              )}

              {authMode === "registro" && (
                <div className="flex gap-2">
                  <select
                    value={authTelefonoPrefix}
                    onChange={(e) => setAuthTelefonoPrefix(e.target.value)}
                    className="w-24 shrink-0 rounded-2xl border border-white/10 bg-white/5 px-2 py-3 text-sm text-white outline-none focus:border-white/30 [color-scheme:dark]"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                  <input
                    value={authTelefono}
                    onChange={(e) => setAuthTelefono(e.target.value)}
                    type="tel"
                    placeholder="Número de WhatsApp"
                    className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
                  />
                </div>
              )}

              {authMode === "registro" && (
                <p className="text-xs text-white/40">
                  Solo lo usaremos para contactarte sobre tus compras. No lo compartimos
                  con nadie.
                </p>
              )}

              <input
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                type="password"
                placeholder="Contraseña"
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />

              {authMode === "registro" && (
                <input
                  value={authConfirmPassword}
                  onChange={(e) => setAuthConfirmPassword(e.target.value)}
                  type="password"
                  placeholder="Confirmar contraseña"
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
                />
              )}
            </div>

            {authError && <p className="mt-3 text-sm text-red-400">{authError}</p>}

            <button
              onClick={handleAuthSubmit}
              disabled={authLoading}
              className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-40"
            >
              {authLoading
                ? "Un momento…"
                : authMode === "login"
                  ? "Iniciar sesión"
                  : "Crear cuenta"}
            </button>

            <button
              onClick={() => {
                setAuthMode(authMode === "login" ? "registro" : "login");
                setAuthError("");
              }}
              className="mt-3 w-full text-center text-xs text-white/50 underline"
            >
              {authMode === "login" ? "¿No tienes cuenta? Crea una" : "¿Ya tienes cuenta? Inicia sesión"}
            </button>
          </>
        )}

        {screen === "resumen" && (
          <>
            <h2 className="text-xl font-bold sm:text-2xl">Checkout</h2>
            <p className="mt-1 text-sm text-white/50">Revisa tu pedido y elige cómo pagar.</p>

            <div className="mt-6 space-y-3">
              {items.map(({ game, qty }) => (
                <div key={game.id} className="flex items-center gap-3">
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg border border-white/10">
                    {game.imagen_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={game.imagen_url} alt={game.nombre} className="h-full w-full object-cover" />
                    ) : (
                      <div
                        className="h-full w-full"
                        style={{
                          background: `linear-gradient(160deg, ${game.color_inicio ?? "#7c3aed"}, ${game.color_fin ?? "#1a0f2e"})`,
                        }}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{game.nombre}</p>
                    <p className="text-xs text-white/40">Cantidad: {qty}</p>
                  </div>
                  <p className="shrink-0 text-sm font-medium">
                    {formatPrice(game.precio * qty, "MXN")}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-sm">
              <span className="text-white/60">Total</span>
              <span className="text-lg font-semibold">{formatPrice(total, "MXN")}</span>
            </div>

            {!hasStoredContact && (
              <>
                <p className="mt-6 mb-3 text-xs font-semibold uppercase tracking-wide text-white/40">
                  Tus datos de contacto
                </p>
                <div className="space-y-3">
                  <input
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    type="text"
                    placeholder="Tu nombre"
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
                  />
                  <div className="flex gap-2">
                    <select
                      value={telefonoPrefix}
                      onChange={(e) => setTelefonoPrefix(e.target.value)}
                      className="w-28 shrink-0 rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none focus:border-white/30 [color-scheme:dark]"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.code}
                        </option>
                      ))}
                    </select>
                    <input
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      type="tel"
                      placeholder="Número de WhatsApp"
                      className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30"
                    />
                  </div>
                </div>
              </>
            )}

            <p className="mt-6 mb-3 text-xs font-semibold uppercase tracking-wide text-white/40">
              Método de pago
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {METODOS.map((m) => {
                const Icon = m.icon;
                const active = metodo === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setMetodo(m.id)}
                    className={`flex flex-col items-center gap-2 rounded-2xl border px-4 py-4 text-center text-xs font-medium transition ${
                      active
                        ? "border-violet-400/60 bg-violet-500/15 text-white"
                        : "border-white/10 bg-white/5 text-white/60 hover:bg-white/10"
                    }`}
                  >
                    <Icon size={18} className={active ? "text-violet-300" : "text-white/40"} />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {metodo === "transferencia" && (
              <div className="mt-4 space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
                <Row label="Banco" value={DATOS_TRANSFERENCIA.banco} />
                <Row label="Titular" value={DATOS_TRANSFERENCIA.titular} />
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-white/40">CLABE</p>
                    <p className="font-mono">{DATOS_TRANSFERENCIA.clabe}</p>
                  </div>
                  <CopyButton
                    copied={copiedKey === "clabe"}
                    onClick={() => copy(DATOS_TRANSFERENCIA.clabe, "clabe")}
                    label="Copiar CLABE"
                  />
                </div>
              </div>
            )}

            {metodo === "oxxo" && (
              <div className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
                <div className="flex flex-col items-center gap-2 py-2">
                  <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-dashed border-white/20 bg-black/20">
                    <QrCode size={40} className="text-white/30" />
                  </div>
                  <p className="text-xs text-white/40">Código QR (próximamente)</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-white/40">Referencia</p>
                    <p className="font-mono">{DATOS_OXXO.referencia}</p>
                  </div>
                  <CopyButton
                    copied={copiedKey === "oxxo"}
                    onClick={() => copy(DATOS_OXXO.referencia, "oxxo")}
                    label="Copiar referencia"
                  />
                </div>
                <p className="text-xs text-white/40">
                  Muestra esta referencia en caja en cualquier tienda OXXO.
                </p>
              </div>
            )}

            {metodo === "bbva" && (
              <div className="mt-4 space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
                <Row label="Titular" value={DATOS_BBVA.titular} />
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-white/40">Cuenta BBVA</p>
                    <p className="font-mono">{DATOS_BBVA.cuenta}</p>
                  </div>
                  <CopyButton
                    copied={copiedKey === "bbva-cuenta"}
                    onClick={() => copy(DATOS_BBVA.cuenta, "bbva-cuenta")}
                    label="Copiar cuenta"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-white/40">CLABE</p>
                    <p className="font-mono">{DATOS_BBVA.clabe}</p>
                  </div>
                  <CopyButton
                    copied={copiedKey === "bbva-clabe"}
                    onClick={() => copy(DATOS_BBVA.clabe, "bbva-clabe")}
                    label="Copiar CLABE"
                  />
                </div>
              </div>
            )}

            <p className="mt-5 text-center text-xs text-white/30">
              Por el momento no aceptamos tarjetas de crédito o débito.
            </p>

            <button
              onClick={handleConfirmarPago}
              disabled={!puedeConfirmar || placingOrder}
              className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-40"
            >
              {placingOrder ? "Creando tu orden…" : "Continuar con la compra"}
            </button>
          </>
        )}

        {screen === "pendiente" && compra && (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-400/15">
              <Clock size={26} className="text-amber-300" />
            </div>
            <h2 className="mt-5 text-xl font-bold">Pago pendiente de confirmación</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-white/60">
              Por favor no recargues la página y espera un momento — alguien se pondrá en
              contacto contigo al número que nos brindaste para continuar con el proceso.
            </p>
            <p className="mt-3 font-mono text-xs text-white/30">Orden #{compra.id.slice(0, 8)}</p>
          </div>
        )}

        {screen === "rechazada" && compra && (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15">
              <XCircle size={26} className="text-red-400" />
            </div>
            <h2 className="mt-5 text-xl font-bold">No pudimos confirmar tu pago</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-white/60">
              Revisamos tu aviso de pago y no logramos confirmarlo. Contáctanos por WhatsApp y te
              ayudamos a resolverlo.
            </p>
            <p className="mt-3 font-mono text-xs text-white/30">Orden #{compra.id.slice(0, 8)}</p>

            <a
              href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(
                `Hola, mi orden #${compra.id.slice(0, 8)} no se pudo confirmar. ¿Me ayudan?`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle size={16} />
              Contactar soporte por WhatsApp
            </a>
          </div>
        )}

        {screen === "confirmado" && compra && (
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">¡Pago confirmado! 🎉</h2>
            <p className="mt-1 mb-6 text-sm text-white/50">
              Aquí está el resumen de tu compra y tu código.
            </p>
            <PurchaseSummaryList items={compra.items} onCanjear={setWizardItem} />
          </div>
        )}
      </div>

      {wizardItem && (
        <RedemptionWizardModal
          juegoNombre={wizardItem.nombre}
          // "confirmado" only renders once items have real codes assigned
          // by confirmarCompra() — see lib/compras-admin.ts.
          codigo={wizardItem.codigo ?? ""}
          imagenUrl={wizardItem.imagenUrl}
          colorInicio={wizardItem.colorInicio}
          colorFin={wizardItem.colorFin}
          plataforma={wizardItem.plataforma}
          onClose={() => setWizardItem(null)}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-white/40">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function CopyButton({
  copied,
  onClick,
  label,
}: {
  copied: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium transition hover:bg-white/20"
    >
      {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
      {copied ? "Copiado" : label}
    </button>
  );
}
