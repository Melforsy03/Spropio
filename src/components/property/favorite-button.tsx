"use client";

import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

// Favoritos guardados en el navegador. En la Fase 5 se sincronizarán con la cuenta del usuario.
const KEY = "spropio:favoritos";
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

function toggle(id: string) {
  const ids = new Set(read());
  if (ids.has(id)) ids.delete(id);
  else ids.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...ids]));
  } catch {
    // almacenamiento no disponible (modo privado): se ignora
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function FavoriteButton({ propertyId, className, withLabel = false }: { propertyId: string; className?: string; withLabel?: boolean }) {
  const saved = useSyncExternalStore(
    subscribe,
    () => read().includes(propertyId),
    () => false,
  );

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(propertyId);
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
