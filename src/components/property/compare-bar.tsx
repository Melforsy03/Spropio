"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, X } from "lucide-react";
import { compareList } from "@/components/property/local-list";

/** Barra flotante con los inmuebles elegidos para comparar. */
export function CompareBar() {
  const ids = compareList.use();
  const pathname = usePathname();
  if (ids.length === 0 || pathname.startsWith("/comparar")) return null;

  return (
    // En móvil se alinea a la izquierda para no tapar el botón flotante de WhatsApp.
    <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 max-sm:justify-start max-sm:pr-24 max-lg:[body:has(#barra-contacto)_&]:bottom-24">
      <div role="region" aria-label="Comparador" className="flex items-center gap-3 rounded-full bg-brand-black py-2 pr-2 pl-5 text-white shadow-2xl shadow-black/30">
        <GitCompareArrows className="size-4 text-brand-orange" />
        <span className="text-sm">
          <strong>{ids.length}</strong> de 4 para comparar
        </span>
        <button type="button" onClick={() => compareList.set([])} aria-label="Vaciar el comparador" className="grid size-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
          <X className="size-4" />
        </button>
        <Link
          href={`/comparar?ids=${ids.join(",")}`}
          aria-disabled={ids.length < 2}
          className={ids.length < 2 ? "pointer-events-none rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white/50" : "rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold hover:bg-brand-orange-hover"}
        >
          {ids.length < 2 ? "Elige otro" : "Comparar"}
        </Link>
      </div>
    </div>
  );
}
