"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, CircleCheck, Lock, Save, Send } from "lucide-react";
import type { PropertyFormState } from "@/app/admin/propiedades/actions";
import { FormAlert } from "@/components/forms/field";
import { ListingStatusBadge } from "@/components/admin/status-badge";
import type { PropertyForEdit } from "@/lib/queries/admin-properties";
import { cn } from "@/lib/utils";

type Step = { key: string; label: string; content: React.ReactNode };

// Campos obligatorios por paso (comprobación rápida antes de avanzar; el servidor valida todo).
const REQUIRED: Record<string, { id: string; label: string }[]> = {
  ubicacion: [
    { id: "provinceId", label: "provincia" },
    { id: "cantonId", label: "cantón" },
  ],
  caracteristicas: [
    { id: "landArea|builtArea", label: "superficie" },
  ],
  precio: [{ id: "price", label: "precio" }],
  descripcion: [
    { id: "title", label: "título" },
    { id: "description", label: "descripción" },
  ],
};

const PHOTOS_STEP = 5;

export function ListingWizard({
  formRef,
  onSubmit,
  pending,
  state,
  isNew,
  initialStep,
  steps,
}: {
  formRef: React.RefObject<HTMLFormElement | null>;
  onSubmit: (ev: React.FormEvent<HTMLFormElement>) => void;
  pending: boolean;
  state: PropertyFormState;
  isNew: boolean;
  initialStep: number;
  steps: Step[];
}) {
  const [step, setStep] = useState(Math.min(initialStep, isNew ? PHOTOS_STEP - 1 : steps.length - 1));
  const [missing, setMissing] = useState<string>();
  const last = steps.length - 1;
  const available = (i: number) => !isNew || i < PHOTOS_STEP;

  const go = (i: number) => {
    setMissing(undefined);
    setStep(i);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** Comprueba los obligatorios del paso actual; devuelve true si se puede avanzar. */
  const check = () => {
    const form = formRef.current;
    if (!form) return true;
    const absent = (REQUIRED[steps[step].key] ?? []).filter(({ id }) =>
      id.split("|").every((name) => {
        const el = form.elements.namedItem(name) as HTMLInputElement | null;
        return !el || !el.value.trim();
      }),
    );
    if (absent.length) {
      setMissing(`Completa: ${absent.map((a) => a.label).join(", ")}.`);
      return false;
    }
    return true;
  };

  // Si el servidor devuelve errores, ir al paso del primer campo inválido.
  useEffect(() => {
    if (!state.errors || !Object.keys(state.errors).length) return;
    const el = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    const at = Number(el?.closest<HTMLElement>("[data-step]")?.dataset.step);
    if (Number.isInteger(at)) setStep(at);
    setTimeout(() => {
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }, [state, formRef]);

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} onChange={() => missing && setMissing(undefined)} className="mx-auto max-w-4xl">
      {/* Pasos */}
      <ol className="mb-8 flex gap-1 pb-1 sm:overflow-x-auto" aria-label="Pasos del aviso">
        {steps.map((s, i) => {
          const done = i < step;
          const ok = available(i);
          return (
            <li key={s.key} className="flex-1 sm:min-w-24">
              <button
                type="button"
                disabled={!ok || (isNew && i > step)}
                onClick={() => go(i)}
                aria-current={i === step ? "step" : undefined}
                className="group flex w-full flex-col gap-2 text-left disabled:cursor-not-allowed"
              >
                <span className={cn("h-1.5 rounded-full transition", i <= step ? "bg-brand-orange" : "bg-border")} />
                <span
                  className={cn(
                    // En móvil solo se ven las barras; el nombre del paso va debajo.
                    "hidden items-center gap-1.5 text-xs font-semibold whitespace-nowrap sm:flex",
                    i === step ? "text-foreground" : "text-muted-foreground",
                    ok && !(isNew && i > step) && "group-hover:text-foreground",
                  )}
                >
                  {!ok ? <Lock className="size-3" /> : done ? <Check className="size-3 text-brand-orange" /> : <span className="tabular-nums">{i + 1}.</span>}
                  {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <p className="-mt-6 mb-6 text-sm font-semibold sm:hidden">
        Paso {step + 1} de {steps.length}: {steps[step].label}
      </p>

      {state.message && <div className="mb-6"><FormAlert tone={state.ok ? "success" : "error"}>{state.message}</FormAlert></div>}

      {steps.map((s, i) => (
        <div key={s.key} data-step={i} hidden={i !== step} className="space-y-6">
          {s.content ?? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center text-muted-foreground">
              Guarda el aviso para continuar con este paso.
            </div>
          )}
        </div>
      ))}

      {/* Navegación */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:bg-white/95 sm:px-5">
        <button
          type="button"
          onClick={() => go(step - 1)}
          disabled={step === 0}
          className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:invisible"
        >
          <ArrowLeft className="size-4" /> Atrás
        </button>
        {missing && <p className="order-last w-full text-sm font-medium text-destructive sm:order-none sm:w-auto">{missing}</p>}
        <div className="flex gap-2">
          {!isNew && step !== last && (
            <button type="submit" name="intent" value="guardar" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-5 text-sm font-semibold hover:bg-muted disabled:opacity-60">
              <Save className="size-4" /> {pending ? "Guardando…" : "Guardar"}
            </button>
          )}
          {isNew && step === PHOTOS_STEP - 1 ? (
            <button
              type="submit"
              name="intent"
              value="borrador"
              disabled={pending}
              onClick={(e) => !check() && e.preventDefault()}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-6 text-sm font-semibold text-white hover:bg-brand-orange-hover disabled:opacity-60"
            >
              {pending ? "Guardando…" : "Guardar y subir fotos"} <ArrowRight className="size-4" />
            </button>
          ) : (
            step !== last && (
              <button
                type="button"
                onClick={() => check() && go(step + 1)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-black px-6 text-sm font-semibold text-white hover:bg-brand-graphite"
              >
                Siguiente <ArrowRight className="size-4" />
              </button>
            )
          )}
        </div>
      </div>
    </form>
  );
}

/** Último paso: lista de comprobación y envío a revisión o publicación. */
export function ListingReview({ property: p, moderationRequired, pending }: { property: PropertyForEdit; moderationRequired: boolean; pending: boolean }) {
  const photos = p.media.filter((m) => m.type === "FOTO").length;
  const checks = [
    { ok: photos >= 1, required: true, text: photos >= 1 ? `${photos} ${photos === 1 ? "foto" : "fotos"}` : "Sube al menos una foto" },
    { ok: photos >= 8, required: false, text: "8 fotos o más (los avisos con más fotos reciben más consultas)" },
    { ok: p.latitude != null, required: false, text: "Ubicación marcada en el mapa" },
    { ok: p.description.length >= 200, required: false, text: "Descripción detallada (200 caracteres o más)" },
  ];
  const blocked = checks.some((c) => c.required && !c.ok);
  const live = ["PUBLICADO", "RESERVADO"].includes(p.status);
  const inReview = p.status === "EN_REVISION";

  return (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Revisar y publicar</h2>
        <ListingStatusBadge status={p.status} />
      </div>
      {p.status === "RECHAZADO" && p.rejectionReason && (
        <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          <strong>Necesita cambios:</strong> {p.rejectionReason}
        </p>
      )}
      <ul className="mt-5 space-y-2.5">
        {checks.map((c) => (
          <li key={c.text} className="flex items-start gap-2.5 text-sm">
            {c.ok ? (
              <CircleCheck className="mt-0.5 size-4.5 shrink-0 text-green-600" />
            ) : (
              <CircleAlert className={cn("mt-0.5 size-4.5 shrink-0", c.required ? "text-destructive" : "text-amber-500")} />
            )}
            <span className={cn(!c.ok && c.required && "font-medium text-destructive")}>{c.text}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-6">
        {live || inReview ? (
          <button type="submit" name="intent" value="guardar" disabled={pending} className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-orange px-6 text-sm font-semibold text-white hover:bg-brand-orange-hover disabled:opacity-60">
            <Save className="size-4" /> {pending ? "Guardando…" : "Guardar cambios"}
          </button>
        ) : (
          <>
            <button
              type="submit"
              name="intent"
              value="enviar"
              disabled={pending || blocked}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-orange px-6 text-sm font-semibold text-white hover:bg-brand-orange-hover disabled:opacity-60"
            >
              <Send className="size-4" /> {pending ? "Enviando…" : moderationRequired ? "Enviar a revisión" : "Publicar aviso"}
            </button>
            <button type="submit" name="intent" value="guardar" disabled={pending} className="inline-flex h-12 items-center gap-2 rounded-full border border-border bg-white px-5 text-sm font-semibold hover:bg-muted disabled:opacity-60">
              Guardar como borrador
            </button>
          </>
        )}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {live
          ? "Tu aviso está publicado. Si cambias el título, la descripción, el tipo o la ubicación, volverá a revisión."
          : inReview
            ? "Nuestro equipo está revisando tu aviso; normalmente en menos de 24 horas hábiles."
            : moderationRequired
              ? "Revisamos cada aviso para evitar fraudes. Te avisaremos cuando esté publicado."
              : "Tu aviso se publicará de inmediato."}
      </p>
    </section>
  );
}
