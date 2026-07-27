"use client";

import { useState, useSyncExternalStore } from "react";

const STORAGE_KEY = "fm_cookie_consent";

const emptySubscribe = () => () => {};

export function CookieConsentBanner() {
  // Reads localStorage safely across server/client without a hydration
  // mismatch or an effect-driven setState — assume consent server-side
  // (nothing renders) until the client snapshot confirms otherwise.
  const hasStoredConsent = useSyncExternalStore(
    emptySubscribe,
    () => localStorage.getItem(STORAGE_KEY) !== null,
    () => true
  );
  const [justAccepted, setJustAccepted] = useState(false);

  const accept = () => {
    localStorage.setItem(STORAGE_KEY, "accepted");
    setJustAccepted(true);
  };

  if (hasStoredConsent || justAccepted) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0a10]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-6 py-4 text-sm sm:flex-row sm:justify-between">
        <p className="text-center text-white/70 sm:text-left">
          Usamos cookies para mantener tu sesión iniciada y mejorar tu experiencia en el
          sitio. Al continuar navegando, aceptas su uso.
        </p>
        <button
          onClick={accept}
          className="shrink-0 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Aceptar
        </button>
      </div>
    </div>
  );
}
