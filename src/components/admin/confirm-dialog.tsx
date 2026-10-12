"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

/**
 * Diálogo de confirmación controlado. Con `reasonLabel` pide un texto (p. ej. motivo de rechazo)
 * que se pasa a `onConfirm`.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirmar",
  destructive,
  reasonLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  reasonLabel?: string;
  onConfirm: (reason?: string) => Promise<ActionResult | void> | ActionResult | void;
}) {
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setReason("");
          setError(undefined);
        }
        onOpenChange(o);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        {reasonLabel && (
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{reasonLabel}</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={500}
              className="w-full rounded-xl border border-input p-3 text-sm outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
            />
          </label>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <button
            type="button"
            disabled={pending || (!!reasonLabel && !reason.trim())}
            onClick={() =>
              startTransition(async () => {
                try {
                  const r = await onConfirm(reasonLabel ? reason : undefined);
                  if (r && r.error) {
                    setError(r.error);
                    return;
                  }
                  onOpenChange(false);
                  setReason("");
                } catch (e) {
                  // redirect() de Next lanza un error especial: hay que dejarlo pasar.
                  if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
                  setError(e instanceof Error ? e.message : "No se pudo completar la acción.");
                }
              })
            }
            className={cn(
              "inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold text-white disabled:opacity-50",
              destructive ? "bg-destructive hover:bg-destructive/90" : "bg-brand-orange hover:bg-brand-orange-hover",
            )}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            {confirmLabel}
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
