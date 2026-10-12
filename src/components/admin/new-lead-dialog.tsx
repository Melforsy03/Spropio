"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { createManualLead } from "@/app/admin/leads/actions";
import { Field, inputClass, textareaClass } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { LEAD_SOURCE } from "@/lib/labels";

export function NewLeadDialog() {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(createManualLead, {});
  const router = useRouter();

  useEffect(() => {
    if (state.ok && state.id) router.push(`/admin/leads/${state.id}`);
  }, [state, router]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-5 text-sm font-semibold text-white hover:bg-brand-orange-hover">
          <Plus className="size-4" /> Nuevo lead
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Registrar lead</DialogTitle>
          <DialogDescription>Para consultas que llegan por teléfono, WhatsApp directo, ferias o referidos.</DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4">
          <Field id="name" label="Nombre">
            <input id="name" name="name" required className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="phone" label="Teléfono">
              <input id="phone" name="phone" type="tel" className={inputClass} placeholder="0991234567" />
            </Field>
            <Field id="email" label="Correo" optional>
              <input id="email" name="email" type="email" className={inputClass} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="source" label="Origen">
              <select id="source" name="source" defaultValue="WHATSAPP" className={inputClass}>
                {Object.entries(LEAD_SOURCE).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="propertyCode" label="Código del aviso" optional>
              <input id="propertyCode" name="propertyCode" className={inputClass} placeholder="SP-000123" />
            </Field>
          </div>
          <Field id="message" label="Qué busca" optional>
            <textarea id="message" name="message" rows={3} className={textareaClass} />
          </Field>
          {state.error && <p className="text-sm font-medium text-destructive">{state.error}</p>}
          <SubmitButton className="w-full" pendingText="Guardando…">
            Registrar lead
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
