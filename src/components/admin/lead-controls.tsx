"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { addLeadActivity, assignLead, scheduleVisit, setLeadStatus, setVisitStatus, type ActivityFormState } from "@/app/admin/leads/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useAction } from "@/components/admin/use-action";
import { inputClass, textareaClass } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { LEAD_STATUS, VISIT_STATUS } from "@/lib/labels";
import { LeadStatus, VisitStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export function LeadStatusSelect({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const [pending, startTransition] = useTransition();
  const [lost, setLost] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <select
          aria-label="Estado del lead"
          value={status}
          disabled={pending}
          onChange={(e) => {
            const s = e.target.value as LeadStatus;
            if (s === "CERRADO_PERDIDO") return setLost(true);
            setError(undefined);
            startTransition(async () => {
              const r = await setLeadStatus(leadId, s);
              if (r.error) setError(r.error);
            });
          }}
          className={inputClass}
        >
          {Object.values(LeadStatus).map((s) => (
            <option key={s} value={s}>
              {LEAD_STATUS[s]}
            </option>
          ))}
        </select>
        {pending && <Loader2 className="absolute top-1/2 right-8 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <ConfirmDialog
        open={lost}
        onOpenChange={setLost}
        title="Marcar como perdido"
        reasonLabel="¿Por qué se perdió?"
        confirmLabel="Marcar perdido"
        destructive
        onConfirm={(reason) => setLeadStatus(leadId, "CERRADO_PERDIDO", reason)}
      />
    </div>
  );
}

export function AssigneeSelect({ leadId, assigneeId, staff }: { leadId: string; assigneeId: string | null; staff: { id: string; fullName: string | null; email: string }[] }) {
  const { pending, error, run } = useAction();
  return (
    <>
    {error && <p className="mb-1 text-xs text-destructive">{error}</p>}
    <select
      aria-label="Asesor asignado"
      value={assigneeId ?? ""}
      disabled={pending}
      onChange={(e) => run(() => assignLead(leadId, e.target.value || null))}
      className={inputClass}
    >
      <option value="">Sin asignar</option>
      {staff.map((s) => (
        <option key={s.id} value={s.id}>
          {s.fullName ?? s.email}
        </option>
      ))}
    </select>
    </>
  );
}

const ACTIVITY_TYPES = [
  ["NOTA", "Nota"],
  ["LLAMADA", "Llamada"],
  ["WHATSAPP", "WhatsApp"],
  ["EMAIL", "Correo"],
] as const;

export function ActivityForm({ leadId }: { leadId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [type, setType] = useState<string>("NOTA");
  const [state, action] = useActionState(async (prev: ActivityFormState, fd: FormData) => {
    const r = await addLeadActivity(leadId, prev, fd);
    if (r.ok) formRef.current?.reset();
    return r;
  }, {});
  return (
    <form ref={formRef} action={action} className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tipo de actividad">
        {ACTIVITY_TYPES.map(([v, label]) => (
          <label key={v} className={cn("cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition", type === v ? "border-brand-black bg-brand-black text-white" : "border-border bg-white hover:border-foreground/30")}>
            <input type="radio" name="type" value={v} checked={type === v} onChange={() => setType(v)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      <textarea name="content" rows={3} placeholder={type === "NOTA" ? "Escribe una nota interna…" : "¿Qué se habló?"} className={textareaClass} aria-label="Detalle" />
      {state.error && <p className="text-xs font-medium text-destructive">{state.error}</p>}
      <SubmitButton variant="dark" className="h-10" pendingText="Guardando…">
        Registrar
      </SubmitButton>
    </form>
  );
}

export function VisitForm({ leadId }: { leadId: string }) {
  const [state, action] = useActionState((prev: ActivityFormState, fd: FormData) => scheduleVisit(leadId, prev, fd), {});
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });
  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <input type="date" name="date" min={today} aria-label="Fecha" className={inputClass} required />
        <input type="time" name="time" step={900} aria-label="Hora" defaultValue="10:00" className={inputClass} required />
        <select name="durationMin" aria-label="Duración" defaultValue="60" className={cn(inputClass, "col-span-2")}>
          <option value="30">30 min</option>
          <option value="60">1 hora</option>
          <option value="90">1 h 30</option>
          <option value="120">2 horas</option>
        </select>
      </div>
      <input name="notes" placeholder="Punto de encuentro, indicaciones…" aria-label="Notas" className={inputClass} />
      {state.error && <p className="text-xs font-medium text-destructive">{state.error}</p>}
      {state.ok && <p className="text-xs font-medium text-green-700">Visita agendada.</p>}
      <SubmitButton variant="dark" className="h-10" pendingText="Agendando…">
        Agendar visita
      </SubmitButton>
    </form>
  );
}

export function VisitStatusSelect({ visitId, status }: { visitId: string; status: VisitStatus }) {
  const { pending, run } = useAction();
  return (
    <select
      aria-label="Estado de la visita"
      value={status}
      disabled={pending}
      onChange={(e) => run(() => setVisitStatus(visitId, e.target.value as VisitStatus))}
      className="h-8 rounded-lg border border-border bg-white px-2 text-xs"
    >
      {Object.values(VisitStatus).map((s) => (
        <option key={s} value={s}>
          {VISIT_STATUS[s]}
        </option>
      ))}
    </select>
  );
}
