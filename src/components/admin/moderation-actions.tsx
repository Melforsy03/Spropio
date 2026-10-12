"use client";

import { useState } from "react";
import { Check, Loader2, PauseCircle, X } from "lucide-react";
import { resolveReport } from "@/app/admin/moderacion/actions";
import { setPropertyStatus } from "@/app/admin/propiedades/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useAction } from "@/components/admin/use-action";

export function ReviewActions({ id }: { id: string }) {
  const { pending, error, run } = useAction();
  const [reject, setReject] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => setPropertyStatus(id, "PUBLICADO"))}
        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-green-600 px-4 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Aprobar
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setReject(true)}
        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-white px-4 text-sm font-semibold hover:border-destructive hover:text-destructive disabled:opacity-60"
      >
        <X className="size-4" /> Rechazar
      </button>
      {error && <p className="w-full text-xs text-destructive">{error}</p>}
      <ConfirmDialog
        open={reject}
        onOpenChange={setReject}
        title="Rechazar aviso"
        description="El anunciante verá el motivo y podrá corregir el aviso."
        reasonLabel="Motivo (fotos, precio, datos incompletos…)"
        confirmLabel="Rechazar"
        destructive
        onConfirm={(reason) => setPropertyStatus(id, "RECHAZADO", reason)}
      />
    </div>
  );
}

export function ReportActions({ id }: { id: string }) {
  const { pending, error, run } = useAction();
  const [pause, setPause] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => resolveReport(id, "descartar"))}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-white px-3 text-sm font-medium hover:bg-muted disabled:opacity-60"
      >
        {pending && <Loader2 className="size-3.5 animate-spin" />} Descartar
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setPause(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-black px-3 text-sm font-semibold text-white hover:bg-brand-graphite disabled:opacity-60"
      >
        <PauseCircle className="size-4" /> Pausar aviso
      </button>
      {error && <p className="w-full text-xs text-destructive">{error}</p>}
      <ConfirmDialog
        open={pause}
        onOpenChange={setPause}
        title="Pausar el aviso denunciado"
        description="El aviso deja de mostrarse en el sitio hasta que se revise con el anunciante."
        reasonLabel="Nota de resolución"
        confirmLabel="Pausar"
        onConfirm={(reason) => resolveReport(id, "pausar", reason)}
      />
    </div>
  );
}
