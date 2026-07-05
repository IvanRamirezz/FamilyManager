"use client";

import { MessageCircle, Mail, Headset } from "lucide-react";

import { SUPPORT_WHATSAPP, SUPPORT_EMAIL } from "@/lib/support";

export function SupportCard() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
      <p className="mb-1 text-sm font-semibold text-white/90">¿Necesitas ayuda?</p>
      <p className="mb-4 text-xs text-white/50">
        Si algo no cuadra en cualquier paso, estamos para ayudarte.
      </p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          disabled
          title="Próximamente"
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-medium text-white/30"
        >
          <Headset size={14} />
          Chat en vivo
        </button>

        <a
          href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent("Hola, necesito ayuda para canjear mi código.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2.5 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
        >
          <MessageCircle size={14} />
          WhatsApp
        </a>

        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Ayuda con mi código")}`}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-medium text-white/70 transition hover:bg-white/10"
        >
          <Mail size={14} />
          Correo
        </a>
      </div>
    </div>
  );
}
