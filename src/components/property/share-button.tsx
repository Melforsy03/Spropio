"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // el usuario canceló: se intenta copiar
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copia el enlace:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="flex h-11 items-center gap-2 rounded-full border border-border bg-white px-5 text-sm font-semibold transition hover:border-brand-orange"
    >
      {copied ? <Check className="size-4 text-brand-orange" /> : <Share2 className="size-4" />}
      {copied ? "Enlace copiado" : "Compartir"}
    </button>
  );
}
