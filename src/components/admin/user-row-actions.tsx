"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { setUserActive, setUserRole, setUserVerified } from "@/app/admin/usuarios/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ROLE } from "@/lib/labels";
import { Role } from "@/generated/prisma/enums";

type Props = { id: string; name: string; role: Role; active: boolean; verified: boolean; canChangeRole: boolean; canSuspend: boolean; isSelf: boolean };

export function UserRowActions({ id, name, role, active, verified, canChangeRole, canSuspend, isSelf }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState<Role | "suspend" | null>(null);
  const run = (fn: () => Promise<void>) =>
    startTransition(async () => {
      setError(undefined);
      try {
        await fn();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error");
      }
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      {canChangeRole && !isSelf ? (
        <select
          aria-label={`Rol de ${name}`}
          value={role}
          disabled={pending}
          onChange={(e) => {
            const r = e.target.value as Role;
            // Dar acceso al panel es sensible: se confirma.
            if (["SUPERADMIN", "ADMIN", "ASESOR"].includes(r)) setConfirm(r);
            else run(() => setUserRole(id, r));
          }}
          className="h-8 rounded-lg border border-border bg-white px-2 text-xs"
        >
          {Object.values(Role).map((r) => (
            <option key={r} value={r}>
              {ROLE[r]}
            </option>
          ))}
        </select>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => setUserVerified(id, !verified))}
        className="h-8 rounded-lg border border-border bg-white px-2.5 text-xs font-medium hover:bg-muted"
      >
        {verified ? "Quitar verificado" : "Verificar"}
      </button>
      {canSuspend && !isSelf && (
        <button
          type="button"
          disabled={pending}
          onClick={() => (active ? setConfirm("suspend") : run(() => setUserActive(id, true)))}
          className={active ? "h-8 rounded-lg border border-border bg-white px-2.5 text-xs font-medium hover:border-destructive hover:text-destructive" : "h-8 rounded-lg bg-green-600 px-2.5 text-xs font-semibold text-white"}
        >
          {active ? "Suspender" : "Reactivar"}
        </button>
      )}
      {error && <p className="w-full text-right text-xs text-destructive">{error}</p>}

      <ConfirmDialog
        open={confirm === "suspend"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={`¿Suspender a ${name}?`}
        description="No podrá ingresar y sus avisos publicados se pausarán."
        confirmLabel="Suspender"
        destructive
        onConfirm={() => setUserActive(id, false)}
      />
      <ConfirmDialog
        open={!!confirm && confirm !== "suspend"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={`¿Dar el rol ${confirm && confirm !== "suspend" ? ROLE[confirm] : ""} a ${name}?`}
        description="Tendrá acceso al panel de administración con los permisos de ese rol."
        confirmLabel="Cambiar rol"
        onConfirm={() => setUserRole(id, confirm as Role)}
      />
    </div>
  );
}
