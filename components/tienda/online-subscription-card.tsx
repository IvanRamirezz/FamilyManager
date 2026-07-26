"use client";

import { useRouter } from "next/navigation";
import { UserPlus, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

export function OnlineSubscriptionCard() {
  const router = useRouter();

  return (
    <motion.div
      onClick={() => router.push("/online")}
      className="cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-white/5"
      whileHover={{
        scale: 1.03,
        boxShadow: "0 14px 32px -8px rgba(168,85,247,0.45)",
      }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <div
        className="relative flex aspect-[3/4] items-center justify-center"
        style={{ background: "linear-gradient(160deg, #e60012, #7c0a12)" }}
      >
        <UserPlus size={56} className="text-white/90" />
        <span className="absolute right-2.5 top-2.5 rounded-md bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
          Membresía
        </span>
      </div>

      <div className="p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-300">
          Suscripción
        </p>
        <h3 className="mt-1 font-semibold text-white">
          Nintendo Switch Online + Paquete de Expansión
        </h3>

        <div className="mt-3 flex items-center gap-2 text-sm text-white/60">
          <span>Duración: 1 año</span>
        </div>

        <div className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-400 to-fuchsia-400 py-2 text-xs font-semibold text-[#1a0f2e] transition hover:opacity-90">
          Solicitar acceso
          <ArrowRight size={14} />
        </div>
      </div>
    </motion.div>
  );
}
