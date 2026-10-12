"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { deleteSearch, updateSearchFrequency } from "@/app/actions/alerts";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useAction } from "@/components/admin/use-action";
import { FREQUENCIES } from "@/components/search/save-search";
import type { AlertFrequency } from "@/generated/prisma/enums";

export function AlertControls({ id, name, frequency }: { id: string; name: string; frequency: AlertFrequency }) {
  const { pending, error, run } = useAction();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      <select
        aria-label={`Frecuencia de «${name}»`}
        value={frequency}
        disabled={pending}
        onChange={(e) => run(() => updateSearchFrequency(id, e.target.value as AlertFrequency))}
        className="h-10 rounded-full border border-border bg-white px-3 text-sm"
      >
        {FREQUENCIES.map((f) => (
          <option key={f.value} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>
      <button type="button" onClick={() => setConfirm(true)} aria-label={`Borrar «${name}»`} className="grid size-10 place-items-center rounded-full border border-border text-muted-foreground hover:border-destructive hover:text-destructive">
        <Trash2 className="size-4" />
      </button>
      {error && <p className="w-full text-xs text-destructive">{error}</p>}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="¿Borrar esta alerta?"
        description={`Dejarás de recibir avisos de «${name}».`}
        confirmLabel="Borrar"
        destructive
        onConfirm={() => deleteSearch(id)}
      />
    </div>
  );
}
