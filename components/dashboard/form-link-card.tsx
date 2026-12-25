"use client";

import { useState } from "react";
import { Copy, Check, ExternalLink, Link2 } from "lucide-react";

const url = "https://family-manager-eight.vercel.app/online";

export function FormLinkCard() {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <Link2 size={16} className="text-[#A8DADC]" />
        <h2 className="text-base font-semibold">Link del formulario</h2>
      </div>
      <div className="flex items-center gap-1">
        <span className="flex-1 min-w-0 truncate rounded-xl bg-white/10 px-3 py-2 font-mono text-xs text-white/70">
          {url}
        </span>
        <button
          onClick={handleCopy}
          title="Copiar enlace"
          aria-label="Copiar enlace"
          className="shrink-0 rounded-lg p-2 text-white/40 transition hover:bg-white/10 hover:text-white"
        >
          {copied
            ? <Check size={16} className="text-emerald-400" />
            : <Copy size={16} />}
        </button>
        <a
          href="/online"
          target="_blank"
          rel="noopener noreferrer"
          title="Abrir formulario"
          aria-label="Abrir formulario"
          className="shrink-0 rounded-lg p-2 text-white/40 transition hover:bg-white/10 hover:text-white"
        >
          <ExternalLink size={16} />
        </a>
      </div>
    </div>
  );
}
