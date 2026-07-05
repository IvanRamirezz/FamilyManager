"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ExternalLink,
  Globe,
  AlertTriangle,
  ChevronDown,
  Smartphone,
  Copy,
  Check,
  Download,
  PartyPopper,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Home,
} from "lucide-react";

import { GameInfoCard } from "@/components/canje/game-info-card";
import { FaqAccordion } from "@/components/canje/faq-accordion";
import { SupportCard } from "@/components/canje/support-card";

const TOTAL_STEPS = 6;

interface RedemptionWizardProps {
  juegoNombre: string;
  codigo: string;
  imagenUrl?: string | null;
  colorInicio?: string | null;
  colorFin?: string | null;
  plataforma?: string | null;
  // When true, renders without its own full-page background/padding so it
  // can be dropped inside another screen's chrome (a modal, a tab, etc.).
  embedded?: boolean;
}

// ── Confetti (step 6) ─────────────────────────────

type ConfettiPiece = {
  id: number;
  x: number;
  y: number;
  rotate: number;
  color: string;
  delay: number;
};

function Confetti() {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  // Randomized once on mount — kept out of render (which must stay pure) and
  // out of useMemo, since memoizing an impure call doesn't make it pure.
  useEffect(() => {
    setPieces(
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        x: (Math.random() - 0.5) * 340,
        y: Math.random() * -60 - 40,
        rotate: Math.random() * 360,
        color: ["#a78bfa", "#f472b6", "#c084fc", "#34d399"][i % 4],
        delay: Math.random() * 0.25,
      }))
    );
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
          animate={{ opacity: 0, x: p.x, y: p.y + 280, rotate: p.rotate }}
          transition={{ duration: 1.6, delay: p.delay, ease: "easeOut" }}
          className="absolute left-1/2 top-0 h-2.5 w-1.5 rounded-sm"
          style={{ background: p.color }}
        />
      ))}
    </div>
  );
}

// ── Step chrome helpers ───────────────────────────

function StepCheckbox({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      className={`flex items-center gap-2.5 text-sm ${disabled ? "text-white/30" : "cursor-pointer text-white/80"}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-violet-400 disabled:opacity-40"
      />
      {label}
    </label>
  );
}

function Illustration({ icon: Icon }: { icon: typeof Smartphone }) {
  return (
    <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 ring-1 ring-white/10">
      <Icon size={44} className="text-violet-300" />
    </div>
  );
}

export function RedemptionWizard({
  juegoNombre,
  codigo,
  imagenUrl,
  colorInicio,
  colorFin,
  plataforma,
  embedded = false,
}: RedemptionWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState<Record<number, boolean>>({});
  const [cuentaJaponesaOpen, setCuentaJaponesaOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [descargando, setDescargando] = useState(false);
  const [descargaProgress, setDescargaProgress] = useState(0);
  const [descargaCompleta, setDescargaCompleta] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  const iniciarDescarga = () => {
    if (descargando || descargaCompleta) return;
    setDescargando(true);
    intervalRef.current = setInterval(() => {
      setDescargaProgress((prev) => {
        const next = prev + Math.random() * 18 + 7;
        if (next >= 100) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setDescargando(false);
          setDescargaCompleta(true);
          setCompleted((c) => ({ ...c, 5: true }));
          return 100;
        }
        return next;
      });
    }, 350);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(codigo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleContinuar = () => setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  const handleAtras = () => setStep((s) => Math.max(1, s - 1));

  const canContinue = step <= 5 ? Boolean(completed[step]) : false;

  const content = (
    <>
      {/* Progress bar */}
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-xs text-white/50">
          <span>
            Paso {step} de {TOTAL_STEPS}
          </span>
          <span>{Math.round((step / TOTAL_STEPS) * 100)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400"
            animate={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px] lg:items-start">
        {/* Main step card */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {step === 1 && (
                <div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Inicia sesión en tu cuenta Nintendo
                  </h2>
                  <p className="mt-2 text-sm text-white/60">
                    Usa la cuenta con la que jugarás — la misma que vas a cambiar a la región
                    japonesa en el siguiente paso.
                  </p>

                  <a
                    href="https://accounts.nintendo.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto sm:px-6"
                  >
                    Abrir cuenta Nintendo
                    <ExternalLink size={15} />
                  </a>

                  <div className="mt-8">
                    <StepCheckbox
                      checked={Boolean(completed[1])}
                      onChange={(v) => setCompleted((c) => ({ ...c, 1: v }))}
                      label="Ya completé este paso"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Cambia la región de tu cuenta a Japón
                  </h2>
                  <p className="mt-2 text-sm text-white/60">
                    Tu código solo funciona en una cuenta con región japonesa.
                  </p>

                  <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3.5">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-300" />
                    <div className="text-xs text-amber-100/90">
                      <p className="font-semibold text-amber-200">Antes de cambiar, verifica que:</p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4">
                        <li>No tengas saldo pendiente en el eShop de tu región actual.</li>
                        <li>No tengas una suscripción activa (Nintendo Switch Online) sin usar.</li>
                      </ul>
                    </div>
                  </div>

                  <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
                    <button
                      onClick={() => setCuentaJaponesaOpen((v) => !v)}
                      className="flex w-full items-center justify-between gap-3 bg-white/5 px-4 py-3 text-left text-sm font-medium text-white/90"
                    >
                      ¿No tienes cuenta japonesa? Créala aquí
                      <ChevronDown
                        size={15}
                        className={`shrink-0 text-white/40 transition-transform ${cuentaJaponesaOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                    {cuentaJaponesaOpen && (
                      <ol className="list-decimal space-y-1.5 bg-black/20 px-4 py-3 pl-9 text-xs text-white/60">
                        <li>Entra a accounts.nintendo.com y elige &quot;Crear cuenta&quot;.</li>
                        <li>Selecciona Japón como país al registrarte.</li>
                        <li>Usa un correo que no esté ya asociado a otra cuenta Nintendo.</li>
                        <li>Confirma tu correo y guarda tu usuario y contraseña.</li>
                      </ol>
                    )}
                  </div>

                  <div className="mt-5">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/40">
                      Cómo cambiar tu región
                    </p>
                    <ol className="list-decimal space-y-1.5 pl-5 text-sm text-white/70">
                      <li>Ve a Ajustes de la consola → Cuenta Nintendo.</li>
                      <li>Entra a &quot;Configuración de usuario&quot; en tu perfil.</li>
                      <li>Selecciona &quot;País/Región&quot; y elige Japón.</li>
                      <li>Confirma el cambio — puede pedirte reiniciar sesión.</li>
                    </ol>
                  </div>

                  <div className="mt-8">
                    <StepCheckbox
                      checked={Boolean(completed[2])}
                      onChange={(v) => setCompleted((c) => ({ ...c, 2: v }))}
                      label="Ya completé este paso"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Abre Nintendo eShop
                  </h2>
                  <p className="mt-2 text-sm text-white/60">
                    Desde tu consola, con la cuenta ya en región japonesa activa, entra al
                    ícono naranja de Nintendo eShop en el menú principal.
                  </p>

                  <div className="my-6">
                    <Illustration icon={Smartphone} />
                  </div>

                  <ol className="list-decimal space-y-1.5 pl-5 text-sm text-white/70">
                    <li>Abre el eShop desde el menú de tu consola.</li>
                    <li>Confirma que la cuenta activa sea la japonesa.</li>
                    <li>Busca el ícono de perfil / menú lateral.</li>
                  </ol>

                  <div className="mt-8">
                    <StepCheckbox
                      checked={Boolean(completed[3])}
                      onChange={(v) => setCompleted((c) => ({ ...c, 3: v }))}
                      label="Ya completé este paso"
                    />
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Canjea tu código
                  </h2>
                  <p className="mt-2 text-sm text-white/60">
                    En el menú del eShop selecciona &quot;Ingresar código&quot; (código de
                    descarga) y pega exactamente lo siguiente:
                  </p>

                  <button
                    onClick={copyCode}
                    className="mt-5 flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-400/30 bg-violet-500/10 px-5 py-4 text-left transition hover:bg-violet-500/20"
                  >
                    <span className="font-mono text-lg tracking-wide text-white sm:text-xl">
                      {codigo}
                    </span>
                    {copied ? (
                      <Check size={18} className="shrink-0 text-emerald-400" />
                    ) : (
                      <Copy size={18} className="shrink-0 text-white/60" />
                    )}
                  </button>
                  <p className="mt-2 text-xs text-white/40">
                    {copied ? "¡Copiado!" : "Toca para copiar el código."}
                  </p>

                  <div className="mt-8">
                    <StepCheckbox
                      checked={Boolean(completed[4])}
                      onChange={(v) => setCompleted((c) => ({ ...c, 4: v }))}
                      label="Ya completé este paso"
                    />
                  </div>
                </div>
              )}

              {step === 5 && (
                <div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Descarga tu juego
                  </h2>
                  <p className="mt-2 text-sm text-white/60">
                    Una vez canjeado el código, la descarga comienza automáticamente. Aquí
                    simulamos el progreso.
                  </p>

                  <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
                    <div className="mb-2 flex items-center justify-between text-xs text-white/60">
                      <span>{juegoNombre}</span>
                      <span>{Math.round(descargaProgress)}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400"
                        animate={{ width: `${descargaProgress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>

                    {!descargaCompleta ? (
                      <button
                        onClick={iniciarDescarga}
                        disabled={descargando}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-2.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-50"
                      >
                        <Download size={15} />
                        {descargando ? "Descargando…" : "Iniciar descarga (simulada)"}
                      </button>
                    ) : (
                      <p className="mt-4 flex items-center gap-1.5 text-sm text-emerald-400">
                        <Check size={15} />
                        Descarga completa
                      </p>
                    )}
                  </div>

                  <div className="mt-8">
                    <StepCheckbox
                      checked={Boolean(completed[5])}
                      disabled={!descargaCompleta}
                      onChange={(v) => setCompleted((c) => ({ ...c, 5: v }))}
                      label={descargaCompleta ? "Descarga completa" : "Ya completé este paso"}
                    />
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="relative py-4 text-center">
                  <Confetti />
                  <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500">
                    <PartyPopper size={32} className="text-white" />
                  </div>
                  <h2 className="mt-5 text-2xl font-bold text-white">¡Todo listo! 🎮</h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-white/60">
                    {juegoNombre} ya está instalado y listo para jugar. Disfrútalo.
                  </p>

                  <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                    <button
                      onClick={() => router.push("/tienda/mis-compras")}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-3 text-sm font-semibold transition hover:opacity-90"
                    >
                      <ShoppingBag size={15} />
                      Ver mis compras
                    </button>
                    <button
                      onClick={() => router.push("/tienda")}
                      className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-white/80 transition hover:bg-white/10"
                    >
                      Comprar otro juego
                    </button>
                    <button
                      onClick={() => router.push("/tienda")}
                      className="flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm text-white/50 transition hover:text-white"
                    >
                      <Home size={15} />
                      Volver al inicio
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {step < 6 && (
            <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
              <button
                onClick={handleAtras}
                disabled={step === 1}
                className="flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm text-white/60 transition hover:text-white disabled:opacity-30"
              >
                <ArrowLeft size={15} />
                Atrás
              </button>
              <button
                onClick={handleContinuar}
                disabled={!canContinue}
                className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-30"
              >
                Continuar
                <ArrowRight size={15} />
              </button>
            </div>
          )}
        </div>

        {/* Sidebar / bottom-on-mobile game info card */}
        <div className="lg:sticky lg:top-6">
          <GameInfoCard
            nombre={juegoNombre}
            codigo={codigo}
            imagenUrl={imagenUrl}
            colorInicio={colorInicio}
            colorFin={colorFin}
            plataforma={plataforma}
          />
        </div>
      </div>

      <div className="mt-10">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white/70">
          <Globe size={14} />
          Preguntas frecuentes
        </h3>
        <FaqAccordion />
      </div>

      <div className="mt-4">
        <SupportCard />
      </div>
    </>
  );

  if (embedded) {
    return <div className="text-white">{content}</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-[#1a0a12] to-[#2b0f1a] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">{content}</div>
    </div>
  );
}
