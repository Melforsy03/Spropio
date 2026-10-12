"use client";

import { useState } from "react";
import { assignPlan } from "@/app/admin/usuarios/actions";
import { useAction } from "@/components/admin/use-action";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function AssignPlan({ userId, name, current, plans }: { userId: string; name: string; current: string; plans: { slug: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState(current);
  const [months, setMonths] = useState(1);
  const { pending, error, run } = useAction();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="h-8 rounded-lg border border-border bg-white px-2.5 text-xs font-medium hover:bg-muted">Plan</DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Plan de {name}</DialogTitle>
          <DialogDescription>Actívalo cuando confirmes el pago. Cancela el plan vigente.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <select value={plan} onChange={(e) => setPlan(e.target.value)} className="h-11 w-full rounded-xl border border-input px-3 text-sm" aria-label="Plan">
            {plans.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
          {plan !== "gratis" && (
            <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className="h-11 w-full rounded-xl border border-input px-3 text-sm" aria-label="Duración">
              {[1, 3, 6, 12].map((m) => (
                <option key={m} value={m}>
                  {m} {m === 1 ? "mes" : "meses"}
                </option>
              ))}
            </select>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              run(async () => {
                const r = await assignPlan(userId, plan, months);
                if (!r.error) setOpen(false);
                return r;
              })
            }
            className="h-11 w-full rounded-full bg-brand-orange text-sm font-semibold text-white hover:bg-brand-orange-hover disabled:opacity-60"
          >
            {pending ? "Guardando…" : "Activar plan"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
