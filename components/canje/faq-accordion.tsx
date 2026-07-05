"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "¿Perderé mis juegos o partidas guardadas?",
    a: "No. Cambiar la región de tu cuenta Nintendo no borra tus juegos, guardados en la nube ni tu historial — todo permanece asociado a tu cuenta sin importar la región activa.",
  },
  {
    q: "¿Puedo volver a mi región después?",
    a: "Sí, puedes cambiar de región las veces que quieras desde los ajustes de tu cuenta. Solo ten en cuenta que el saldo de eShop y algunas suscripciones son específicos de cada región.",
  },
  {
    q: "¿Necesito quedarme en la región japonesa para siempre?",
    a: "No es obligatorio. Puedes canjear tu código, descargar el juego y luego regresar a tu región original — el juego se queda instalado y disponible.",
  },
  {
    q: "¿Qué hago si el código me da error al canjearlo?",
    a: "Verifica que la cuenta esté en la región correcta y que el código se haya escrito sin espacios extra. Si el error persiste, contáctanos por WhatsApp o correo desde la tarjeta de soporte de abajo — te ayudamos a resolverlo.",
  },
];

export function FaqAccordion() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="space-y-2">
      {FAQS.map((faq, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl"
        >
          <button
            onClick={() => setOpen((prev) => (prev === i ? null : i))}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-medium text-white/90"
          >
            {faq.q}
            <ChevronDown
              size={16}
              className={`shrink-0 text-white/40 transition-transform ${open === i ? "rotate-180" : ""}`}
            />
          </button>
          {open === i && (
            <p className="px-5 pb-4 text-sm text-white/60">{faq.a}</p>
          )}
        </div>
      ))}
    </div>
  );
}
