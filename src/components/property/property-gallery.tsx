"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Photo = { url: string; caption?: string | null };

export function PropertyGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const count = photos.length;

  const prev = useCallback(() => setOpen((i) => (i === null ? i : (i - 1 + count) % count)), [count]);
  const next = useCallback(() => setOpen((i) => (i === null ? i : (i + 1) % count)), [count]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, prev, next]);

  if (count === 0) {
    return <div className="grid aspect-[16/7] place-items-center rounded-3xl bg-muted text-muted-foreground">Sin fotos</div>;
  }

  const thumbs = photos.slice(1, 5);
  // La cuadrícula se adapta a 1–4 miniaturas para no dejar huecos.
  const grid = ["", "md:grid-cols-3", "md:grid-cols-3 md:grid-rows-2", "md:grid-cols-4 md:grid-rows-2", "md:grid-cols-4 md:grid-rows-2"][thumbs.length];

  return (
    <>
      <div className={cn("grid gap-2 overflow-hidden rounded-3xl", grid)}>
        <button
          type="button"
          onClick={() => setOpen(0)}
          className={cn("group relative aspect-[4/3] overflow-hidden md:aspect-auto", thumbs.length > 0 ? "md:col-span-2 md:row-span-2 md:min-h-[440px]" : "md:aspect-[16/7]")}
        >
          <Image src={photos[0].url} alt={title} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-[1.02]" />
        </button>
        {thumbs.map((p, i) => (
          <button
            key={p.url}
            type="button"
            onClick={() => setOpen(i + 1)}
            className={cn("group relative hidden overflow-hidden md:block", thumbs.length === 3 && i === 2 && "md:col-span-2")}
          >
            <Image src={p.url} alt={p.caption ?? `${title} — foto ${i + 2}`} fill sizes="25vw" className="object-cover transition duration-500 group-hover:scale-105" />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setOpen(0)}
        className="relative -mt-14 ml-4 flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold shadow-lg hover:bg-white"
      >
        <Images className="size-4" />
        Ver {count} {count === 1 ? "foto" : "fotos"}
      </button>

      {open !== null && (
        <div role="dialog" aria-modal="true" aria-label="Galería de fotos" className="fixed inset-0 z-[60] flex flex-col bg-black/95">
          <div className="flex items-center justify-between p-4 text-white">
            <span className="text-sm text-white/70">
              {open + 1} / {count}
            </span>
            <button type="button" onClick={() => setOpen(null)} aria-label="Cerrar" className="grid size-11 place-items-center rounded-full hover:bg-white/10">
              <X className="size-6" />
            </button>
          </div>
          <div className="relative flex-1">
            <Image src={photos[open].url} alt={photos[open].caption ?? title} fill sizes="100vw" className="object-contain" />
            {count > 1 && (
              <>
                <button type="button" onClick={prev} aria-label="Foto anterior" className="absolute top-1/2 left-3 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/25">
                  <ChevronLeft className="size-6" />
                </button>
                <button type="button" onClick={next} aria-label="Foto siguiente" className="absolute top-1/2 right-3 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/25">
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}
          </div>
          {photos[open].caption && <p className="p-4 text-center text-sm text-white/80">{photos[open].caption}</p>}
        </div>
      )}
    </>
  );
}
