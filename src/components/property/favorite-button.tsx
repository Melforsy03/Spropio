"use client";

import { Heart } from "lucide-react";
import { toggleFavorite, useFavorites } from "@/components/property/favorites-store";
import { cn } from "@/lib/utils";

export function FavoriteButton({ propertyId, className, withLabel = false }: { propertyId: string; className?: string; withLabel?: boolean }) {
  const saved = useFavorites().includes(propertyId);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void toggleFavorite(propertyId);
      }}
      className={cn(
        "z-10 flex items-center justify-center gap-2 rounded-full transition",
        withLabel
          ? "h-11 border border-border bg-white px-5 text-sm font-semibold hover:border-brand-orange"
          : "size-9 bg-white/90 text-brand-black hover:bg-white hover:text-brand-orange",
        saved && "text-brand-orange",
        className,
      )}
    >
      <Heart className={cn("size-4", saved && "fill-current")} />
      {withLabel && (saved ? "Guardado" : "Guardar")}
    </button>
  );
}
