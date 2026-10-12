"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { processImage } from "@/lib/images";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Sube una imagen suelta (foto de perfil o logo) a `folder` y guarda la URL pública en un input oculto
 * con `name`. El formulario que la contiene la envía al guardar.
 */
export function ImageUpload({ name, folder, defaultUrl, label, round }: { name: string; folder: string; defaultUrl?: string | null; label: string; round?: boolean }) {
  const [url, setUrl] = useState(defaultUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setError(undefined);
    setBusy(true);
    try {
      const img = await processImage(file, false, 600);
      const supabase = getSupabaseBrowser();
      const path = `${folder}/${crypto.randomUUID()}.webp`;
      const { error } = await supabase.storage.from("media").upload(path, img.blob, { contentType: "image/webp", cacheControl: "31536000" });
      if (error) throw new Error(error.message);
      setUrl(supabase.storage.from("media").getPublicUrl(path).data.publicUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir la imagen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <input type="hidden" name={name} value={url} />
      <div className={cn("relative grid size-20 shrink-0 place-items-center overflow-hidden border border-border bg-muted", round ? "rounded-full" : "rounded-2xl")}>
        {url ? <Image src={url} alt={label} fill sizes="80px" className="object-cover" /> : <ImagePlus className="size-6 text-muted-foreground" />}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-white/70">
            <Loader2 className="size-5 animate-spin" />
          </span>
        )}
      </div>
      <div className="space-y-1.5">
        <div className="flex gap-2">
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="h-9 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-muted">
            {url ? "Cambiar" : "Subir"} {label.toLowerCase()}
          </button>
          {url && (
            <button type="button" onClick={() => setUrl("")} aria-label={`Quitar ${label.toLowerCase()}`} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted">
              <X className="size-4" />
            </button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">JPG, PNG o WebP. Se guarda al pulsar «Guardar».</p>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
