"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, GripVertical, ImagePlus, Loader2, Star, Trash2, UploadCloud } from "lucide-react";
import { addPropertyMedia, deletePropertyMedia, reorderPropertyMedia, setPropertyCover } from "@/app/admin/propiedades/actions";
import { processImage } from "@/lib/images";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Media = { id: string; url: string; isCover: boolean };
type Upload = { name: string; status: "procesando" | "subiendo" | "listo" | "error"; error?: string };

const MAX_FILES = 40;
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif";

export function MediaManager({ propertyId, media, maxPhotos = MAX_FILES }: { propertyId: string; media: Media[]; maxPhotos?: number }) {
  const [items, setItems] = useState(media);
  const [prevMedia, setPrevMedia] = useState(media);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [watermark, setWatermark] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [dragId, setDragId] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);

  // Si el servidor devuelve otra lista (tras guardar), se adopta.
  if (media !== prevMedia) {
    setPrevMedia(media);
    setItems(media);
  }

  const uploading = uploads.some((u) => u.status === "procesando" || u.status === "subiendo");

  async function handleFiles(fileList: FileList | File[]) {
    setError(undefined);
    const files = [...fileList].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    if (items.length + files.length > maxPhotos) {
      setError(`Máximo ${maxPhotos} fotos por aviso (te quedan ${Math.max(0, maxPhotos - items.length)}).`);
      return;
    }
    setUploads(files.map((f) => ({ name: f.name, status: "procesando" })));
    const supabase = getSupabaseBrowser();
    const done: { i: number; path: string; width: number; height: number }[] = [];
    const update = (i: number, patch: Partial<Upload>) => setUploads((u) => u.map((x, j) => (j === i ? { ...x, ...patch } : x)));

    // De 3 en 3 para no saturar la conexión.
    let next = 0;
    const worker = async () => {
      while (next < files.length) {
        const i = next++;
        try {
          const img = await processImage(files[i], watermark);
          update(i, { status: "subiendo" });
          const path = `properties/${propertyId}/${crypto.randomUUID()}.webp`;
          const { error } = await supabase.storage.from("media").upload(path, img.blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
          if (error) throw new Error(error.message);
          done.push({ i, path, width: img.width, height: img.height });
          update(i, { status: "listo" });
        } catch (e) {
          update(i, { status: "error", error: e instanceof Error ? e.message : "Error" });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);

    if (done.length) {
      startTransition(async () => {
        const r = await addPropertyMedia(propertyId, done.sort((a, b) => a.i - b.i).map(({ path, width, height }) => ({ path, width, height })));
        if (r.error) {
          setError(r.error);
          // El registro falló: se borran los archivos ya subidos para no dejar huérfanos.
          await supabase.storage.from("media").remove(done.map((d) => d.path));
        }
      });
    }
    setTimeout(() => setUploads((u) => u.filter((x) => x.status === "error")), 2500);
  }

  const persistOrder = (next: Media[]) => {
    setItems(next);
    startTransition(async () => {
      const r = await reorderPropertyMedia(propertyId, next.map((m) => m.id));
      if (r.error) setError(r.error);
    });
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m);
    persistOrder(next);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          setDragOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition",
          dragOver ? "border-brand-orange bg-brand-orange-soft" : "border-border bg-muted/30",
        )}
      >
        <UploadCloud className="size-10 text-brand-orange" />
        <div>
          <p className="font-semibold">Arrastra las fotos aquí</p>
          <p className="text-sm text-muted-foreground">JPG, PNG o WebP · se optimizan automáticamente (máx. 2048 px)</p>
        </div>
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-black px-5 text-sm font-semibold text-white hover:bg-brand-graphite disabled:opacity-50"
        >
          <ImagePlus className="size-4" /> Elegir fotos
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={watermark} onChange={(e) => setWatermark(e.target.checked)} className="accent-brand-orange" />
          Agregar marca de agua de Spropio
        </label>
      </div>

      {error && <p className="text-sm font-medium text-destructive">{error}</p>}

      {uploads.length > 0 && (
        <ul className="space-y-1.5 text-sm">
          {uploads.map((u, i) => (
            <li key={i} className="flex items-center gap-2">
              {u.status === "error" ? (
                <span className="size-2 rounded-full bg-destructive" />
              ) : u.status === "listo" ? (
                <span className="size-2 rounded-full bg-green-600" />
              ) : (
                <Loader2 className="size-3.5 animate-spin text-brand-orange" />
              )}
              <span className="truncate">{u.name}</span>
              <span className="text-muted-foreground">· {u.status === "error" ? u.error : u.status}</span>
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 ? (
        <>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            {items.length} {items.length === 1 ? "foto" : "fotos"} · arrastra para ordenar; la portada es la que se muestra en los listados.
            {pending && <Loader2 className="size-3.5 animate-spin" />}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((m, i) => (
              <li
                key={m.id}
                draggable
                onDragStart={(e) => {
                  setDragId(m.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (dragId) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragId) move(items.findIndex((x) => x.id === dragId), i);
                  setDragId(undefined);
                }}
                onDragEnd={() => setDragId(undefined)}
                className={cn(
                  "group relative aspect-[4/3] overflow-hidden rounded-xl border-2 bg-muted",
                  m.isCover ? "border-brand-orange" : "border-transparent",
                  dragId === m.id && "opacity-40",
                )}
              >
                <Image src={m.url} alt={`Foto ${i + 1}`} fill sizes="(min-width: 1024px) 220px, 45vw" className="pointer-events-none object-cover" />
                <span className="absolute top-2 left-2 grid size-7 cursor-grab place-items-center rounded-md bg-black/50 text-white" aria-hidden>
                  <GripVertical className="size-4" />
                </span>
                {m.isCover && (
                  <span className="absolute top-2 right-2 rounded-full bg-brand-orange px-2 py-0.5 text-[11px] font-bold text-white">Portada</span>
                )}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                  <div className="flex gap-1">
                    <IconBtn label="Mover a la izquierda" onClick={() => move(i, i - 1)} disabled={i === 0}>
                      <ArrowLeft className="size-3.5" />
                    </IconBtn>
                    <IconBtn label="Mover a la derecha" onClick={() => move(i, i + 1)} disabled={i === items.length - 1}>
                      <ArrowRight className="size-3.5" />
                    </IconBtn>
                  </div>
                  <div className="flex gap-1">
                    {!m.isCover && (
                      <IconBtn
                        label="Usar como portada"
                        onClick={() => {
                          setItems(items.map((x) => ({ ...x, isCover: x.id === m.id })));
                          startTransition(async () => {
                            const r = await setPropertyCover(propertyId, m.id);
                            if (r.error) setError(r.error);
                          });
                        }}
                      >
                        <Star className="size-3.5" />
                      </IconBtn>
                    )}
                    <IconBtn
                      label="Eliminar foto"
                      danger
                      onClick={() => {
                        if (!confirm("¿Eliminar esta foto?")) return;
                        setItems(items.filter((x) => x.id !== m.id));
                        startTransition(async () => {
                          const r = await deletePropertyMedia(propertyId, m.id);
                          if (r.error) setError(r.error);
                        });
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </IconBtn>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Aún no hay fotos. Un aviso con 8 fotos o más recibe muchas más consultas.</p>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn("grid size-7 place-items-center rounded-md bg-white/90 text-foreground transition disabled:opacity-30", danger ? "hover:bg-destructive hover:text-white" : "hover:bg-white")}
    >
      {children}
    </button>
  );
}
