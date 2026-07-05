"use client";

import { X } from "lucide-react";

import { SolicitudForm } from "@/components/solicitud/solicitud-form";

interface SolicitudModalProps {
  onClose: () => void;
}

export function SolicitudModal({ onClose }: SolicitudModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-10 backdrop-blur-sm">
      <div className="relative w-full max-w-xl">
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 z-10 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
        >
          <X size={18} />
        </button>
        <SolicitudForm />
      </div>
    </div>
  );
}
