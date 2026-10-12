"use client";

import { useState } from "react";
import { GitCompareArrows } from "lucide-react";
import { compareList, toggleCompare } from "@/components/property/local-list";
import { cn } from "@/lib/utils";

/** Agrega o quita el inmueble del comparador (máx. 4). */
export function CompareButton({ propertyId, className, withLabel = false }: { propertyId: string; className?: string; withLabel?: boolean }) {
  const active = compareList.use().includes(propertyId);
  const [full, setFull] = useState(false);

  return (
    <span className={cn("relative z-10", className)}>
      <button
        type="button"
        aria-pressed={active}
        aria-label={active ? "Quitar del comparador" : "Agregar al comparador"}
        title={active ? "Quitar del comparador" : "Comparar"}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const ok = toggleCompare(propertyId);
          setFull(!ok);
          if (!ok) setTimeout(() => setFull(false), 3000);
        }}
        className={cn(
          "flex items-center justify-center gap-2 rounded-full transition",
          withLabel
            ? "h-11 border border-border bg-white px-5 text-sm font-semibold hover:border-brand-orange"
            : "size-9 bg-white/90 text-brand-black hover:bg-white hover:text-brand-orange",
          active && "bg-brand-orange text-white hover:bg-brand-orange-hover hover:text-white",
          active && withLabel && "border-brand-orange",
        )}
      >
        <GitCompareArrows className="size-4" />
        {withLabel && (active ? "En el comparador" : "Comparar")}
      </button>
      {full && (
        <span role="status" className="absolute top-full right-0 z-20 mt-1 w-52 rounded-lg bg-brand-black px-3 py-2 text-xs text-white shadow-lg">
          Puedes comparar hasta 4 inmuebles. Quita alguno primero.
        </span>
      )}
    </span>
  );
}
