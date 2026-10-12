"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { X } from "lucide-react";
import { compareList } from "@/components/property/local-list";

/** Sin ?ids= en la URL, usa la lista guardada en el navegador. */
export function CompareFromStorage() {
  const router = useRouter();
  const ids = compareList.use();
  useEffect(() => {
    if (ids.length) router.replace(`/comparar?ids=${ids.join(",")}`);
  }, [ids, router]);
  return null;
}

/** Mantiene el comparador del navegador igual a lo que se está viendo (p. ej. si llegó por un enlace compartido). */
export function SyncCompare({ ids }: { ids: string[] }) {
  useEffect(() => {
    compareList.set(ids);
  }, [ids]);
  return null;
}

export function RemoveFromCompare({ id, ids }: { id: string; ids: string[] }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Quitar de la comparación"
      onClick={() => {
        const next = ids.filter((x) => x !== id);
        compareList.set(next);
        router.replace(next.length ? `/comparar?ids=${next.join(",")}` : "/comparar");
      }}
      className="absolute top-2 right-2 z-10 grid size-8 place-items-center rounded-full bg-white/90 text-brand-black shadow hover:bg-white"
    >
      <X className="size-4" />
    </button>
  );
}
