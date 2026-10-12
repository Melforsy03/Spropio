"use client";

import { Briefcase, Home, Loader2 } from "lucide-react";
import { becomeAdvertiser } from "@/app/panel/avisos/actions";
import { useAction } from "@/components/admin/use-action";

/** Un cliente elige cómo publicará (dueño directo o agente) y pasa al asistente. */
export function BecomeAdvertiser() {
  const { pending, error, run } = useAction();
  const options = [
    { role: "PROPIETARIO" as const, icon: Home, title: "Soy dueño", text: "Vendo o alquilo mi propia propiedad. Tu primer aviso es gratis." },
    { role: "AGENTE" as const, icon: Briefcase, title: "Soy agente o corredor", text: "Publico propiedades de mis clientes." },
  ];
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map(({ role, icon: Icon, title, text }) => (
          <button
            key={role}
            type="button"
            disabled={pending}
            onClick={() => run(() => becomeAdvertiser(role))}
            className="flex flex-col items-start gap-2 rounded-2xl border border-border bg-white p-5 text-left transition hover:border-brand-orange hover:bg-brand-orange-soft disabled:opacity-60"
          >
            <Icon className="size-6 text-brand-orange" />
            <span className="font-semibold">{title}</span>
            <span className="text-sm text-muted-foreground">{text}</span>
          </button>
        ))}
      </div>
      {pending && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Preparando tu cuenta…
        </p>
      )}
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
    </div>
  );
}
