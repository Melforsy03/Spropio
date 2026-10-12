"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { removeTeamMember, setMemberRole } from "@/app/panel/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useAction } from "@/components/admin/use-action";

export function TeamMemberActions({ id, name, role, isOwner }: { id: string; name: string; role: "ADMIN" | "AGENT"; isOwner: boolean }) {
  const { pending, error, run } = useAction();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      {isOwner && (
        <select
          aria-label={`Permisos de ${name}`}
          value={role}
          disabled={pending}
          onChange={(e) => run(() => setMemberRole(id, e.target.value as "ADMIN" | "AGENT"))}
          className="h-8 rounded-lg border border-border bg-white px-2 text-xs"
        >
          <option value="AGENT">Agente</option>
          <option value="ADMIN">Administrador</option>
        </select>
      )}
      <button type="button" onClick={() => setConfirm(true)} className="h-8 rounded-lg border border-border px-2.5 text-xs font-medium hover:border-destructive hover:text-destructive">
        Quitar
      </button>
      {error && <p className="w-full text-right text-xs text-destructive">{error}</p>}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`¿Quitar a ${name} del equipo?`}
        description="Sus avisos se quedan en la inmobiliaria y tú los sigues gestionando."
        confirmLabel="Quitar"
        destructive
        onConfirm={() => removeTeamMember(id)}
      />
    </div>
  );
}
