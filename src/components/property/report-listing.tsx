"use client";

import { useActionState, useState } from "react";
import { Flag } from "lucide-react";
import { submitReport, type ReportState } from "@/app/actions/reports";
import { Field, FormAlert, inputClass, textareaClass } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useSessionUser } from "@/components/layout/use-session";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { REPORT_REASON } from "@/lib/labels";

export function ReportListing({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<ReportState, FormData>(submitReport.bind(null, propertyId), {});
  const session = useSessionUser();
  const e = state.errors ?? {};

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-destructive hover:underline">
        <Flag className="size-3.5" /> Denunciar este aviso
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Denunciar aviso</DialogTitle>
          <DialogDescription>¿Algo no está bien? Nuestro equipo lo revisa y, si corresponde, lo retira.</DialogDescription>
        </DialogHeader>
        {state.ok ? (
          <FormAlert tone="success">{state.message}</FormAlert>
        ) : (
          <form action={action} className="space-y-4" noValidate>
            {state.message && <FormAlert>{state.message}</FormAlert>}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 text-sm font-medium">Motivo</legend>
              {Object.entries(REPORT_REASON).map(([k, label]) => (
                <label key={k} className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <input type="radio" name="reason" value={k} className="accent-brand-orange" required /> {label}
                </label>
              ))}
              {e.reason && <p className="text-xs font-medium text-destructive">{e.reason}</p>}
            </fieldset>
            <Field id="details" label="Detalle" error={e.details} optional>
              <textarea id="details" name="details" rows={3} maxLength={1000} className={textareaClass} />
            </Field>
            {!session && (
              <Field id="report-email" label="Tu correo" error={e.email}>
                <input id="report-email" name="email" type="email" className={inputClass} />
              </Field>
            )}
            <SubmitButton variant="dark" className="w-full" pendingText="Enviando…">
              Enviar denuncia
            </SubmitButton>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
