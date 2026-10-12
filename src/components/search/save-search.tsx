"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BellPlus, Check } from "lucide-react";
import { saveSearch } from "@/app/actions/alerts";
import { useAction } from "@/components/admin/use-action";
import { useSessionName } from "@/components/layout/use-session";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inputClass } from "@/components/forms/field";
import type { AlertFrequency } from "@/generated/prisma/enums";

export const FREQUENCIES: { value: AlertFrequency; label: string; hint: string }[] = [
  { value: "INMEDIATA", label: "Al instante", hint: "Apenas se publique algo que coincida" },
  { value: "DIARIA", label: "Resumen diario", hint: "Un correo al día con lo nuevo" },
  { value: "SEMANAL", label: "Resumen semanal", hint: "Un correo a la semana" },
  { value: "NUNCA", label: "Solo guardar", hint: "Sin avisos; la abres cuando quieras" },
];

/** Botón "Crear alerta" de los resultados de búsqueda. */
export function SaveSearchButton({ title }: { title: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const url = `${pathname}${params.size ? `?${params}` : ""}`;
  const session = useSessionName();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(title);
  const [frequency, setFrequency] = useState<AlertFrequency>("DIARIA");
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useAction();

  const cls = "inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:border-brand-orange";

  if (!session) {
    return (
      <Link href={`/ingresar?next=${encodeURIComponent(url)}`} className={cls} title="Ingresa para recibir alertas">
        <BellPlus className="size-4 text-brand-orange" /> Crear alerta
      </Link>
    );
  }

  return (
    <>
      <button type="button" onClick={() => (setSaved(false), setName(title), setOpen(true))} className={cls}>
        <BellPlus className="size-4 text-brand-orange" /> Crear alerta
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{saved ? "¡Alerta creada!" : "Crear alerta"}</DialogTitle>
            <DialogDescription>
              {saved ? "Te avisaremos cuando se publique algo nuevo. Puedes cambiarla en Mi cuenta → Alertas." : "Guarda esta búsqueda con sus filtros y te avisamos cuando haya avisos nuevos."}
            </DialogDescription>
          </DialogHeader>
          {saved ? (
            <div className="flex gap-2">
              <Link href="/cuenta/alertas" className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-border text-sm font-semibold hover:bg-muted">
                Ver mis alertas
              </Link>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-orange text-sm font-semibold text-white">
                <Check className="size-4" /> Listo
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <label className="block space-y-1.5 text-sm">
                <span className="font-medium">Nombre</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputClass} />
              </label>
              <fieldset className="space-y-2">
                <legend className="mb-1.5 text-sm font-medium">¿Cada cuánto te avisamos?</legend>
                {FREQUENCIES.map((f) => (
                  <label key={f.value} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-sm has-[:checked]:border-brand-orange has-[:checked]:bg-brand-orange-soft">
                    <input type="radio" name="frequency" value={f.value} checked={frequency === f.value} onChange={() => setFrequency(f.value)} className="mt-0.5 accent-brand-orange" />
                    <span>
                      <span className="font-semibold">{f.label}</span>
                      <span className="block text-xs text-muted-foreground">{f.hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  run(async () => {
                    const r = await saveSearch(url, name, frequency);
                    if (!r.error) setSaved(true);
                    return r;
                  })
                }
                className="h-11 w-full rounded-full bg-brand-orange text-sm font-semibold text-white hover:bg-brand-orange-hover disabled:opacity-60"
              >
                {pending ? "Guardando…" : "Guardar alerta"}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
