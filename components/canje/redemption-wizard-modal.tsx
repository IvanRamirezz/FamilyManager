"use client";

import { X } from "lucide-react";

import { RedemptionWizard } from "@/components/canje/redemption-wizard";

interface RedemptionWizardModalProps {
  juegoNombre: string;
  codigo: string;
  imagenUrl?: string | null;
  colorInicio?: string | null;
  colorFin?: string | null;
  plataforma?: string | null;
  onClose: () => void;
}

export function RedemptionWizardModal({ onClose, ...gameProps }: RedemptionWizardModalProps) {
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-gradient-to-b from-black via-[#1a0a12] to-[#2b0f1a] p-4 pt-16 pb-8 sm:p-6 sm:pt-20">
      <button
        onClick={onClose}
        className="fixed right-4 top-4 z-20 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20 sm:right-6 sm:top-6"
      >
        <X size={18} />
      </button>

      <div className="mx-auto max-w-5xl">
        <RedemptionWizard embedded {...gameProps} />
      </div>
    </div>
  );
}
