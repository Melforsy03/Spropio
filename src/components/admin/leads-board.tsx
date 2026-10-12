"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { MessageSquare, Phone, UserRound } from "lucide-react";
import { setLeadStatus } from "@/app/admin/leads/actions";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { LEAD_TONE } from "@/components/admin/status-badge";
import { timeAgo } from "@/lib/dates";
import { LEAD_SOURCE, LEAD_STATUS, propertyCode } from "@/lib/labels";
import type { BoardLead } from "@/lib/queries/admin-leads";
import { LeadStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

const COLUMNS = Object.values(LeadStatus);

export function LeadsBoard({ leads }: { leads: BoardLead[] }) {
  const [optimistic, applyMove] = useOptimistic(leads, (state, { id, status }: { id: string; status: LeadStatus }) =>
    state.map((l) => (l.id === id ? { ...l, status } : l)),
  );
  const [, startTransition] = useTransition();
  const [dragId, setDragId] = useState<string>();
  const [overCol, setOverCol] = useState<LeadStatus>();
  const [lost, setLost] = useState<string>();
  const [error, setError] = useState<string>();

  const move = (id: string, status: LeadStatus) => {
    const lead = optimistic.find((l) => l.id === id);
    if (!lead || lead.status === status) return;
    if (status === "CERRADO_PERDIDO") return setLost(id);
    setError(undefined);
    startTransition(async () => {
      applyMove({ id, status });
      try {
        await setLeadStatus(id, status);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo mover el lead.");
      }
    });
  };

  return (
    <>
      {error && <p className="mb-3 text-sm font-medium text-destructive">{error}</p>}
      <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <div className="grid min-w-[1150px] grid-cols-6 gap-3">
          {COLUMNS.map((col) => {
            const items = optimistic.filter((l) => l.status === col);
            return (
              <section
                key={col}
                aria-label={LEAD_STATUS[col]}
                onDragOver={(e) => {
                  if (!dragId) return;
                  e.preventDefault();
                  setOverCol(col);
                }}
                onDragLeave={() => setOverCol(undefined)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragId) move(dragId, col);
                  setDragId(undefined);
                  setOverCol(undefined);
                }}
                className={cn("flex min-h-96 flex-col rounded-2xl bg-muted/60 p-2 transition", overCol === col && "bg-brand-orange-soft ring-2 ring-brand-orange/40")}
              >
                <header className="flex items-center justify-between px-2 py-2">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <span className={cn("size-2.5 rounded-full", LEAD_TONE[col].dot)} />
                    {LEAD_STATUS[col]}
                  </h2>
                  <span className="text-xs font-medium text-muted-foreground">{items.length}</span>
                </header>
                <ul className="flex flex-1 flex-col gap-2">
                  {items.map((l) => (
                    <li
                      key={l.id}
                      draggable
                      onDragStart={(e) => {
                        setDragId(l.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => setDragId(undefined)}
                      className={cn("cursor-grab rounded-xl border border-border bg-white p-3 shadow-xs transition hover:border-foreground/25 active:cursor-grabbing", dragId === l.id && "opacity-40")}
                    >
                      <Link href={`/admin/leads/${l.id}`} className="block font-semibold hover:text-brand-orange" draggable={false}>
                        {l.name}
                      </Link>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {l.property ? `${propertyCode(l.property.code)} · ${l.property.title}` : l.project ? `${l.project.name}${l.unit ? ` · ${l.unit.code}` : ""}` : "Consulta general"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span>{LEAD_SOURCE[l.source]}</span>
                        <span>{timeAgo(l.createdAt)}</span>
                        {l.phone && <Phone className="size-3" aria-label="Tiene teléfono" />}
                        {l._count.activities > 0 && (
                          <span className="flex items-center gap-0.5">
                            <MessageSquare className="size-3" /> {l._count.activities}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 flex items-center gap-1 truncate border-t border-border pt-2 text-[11px] text-muted-foreground">
                        <UserRound className="size-3 shrink-0" />
                        {l.assignee ? (l.assignee.fullName ?? l.assignee.email) : <span className="text-brand-orange">Sin asignar</span>}
                      </p>
                      {/* Alternativa al arrastre (teclado y móvil) */}
                      <label className="sr-only" htmlFor={`st-${l.id}`}>
                        Cambiar estado
                      </label>
                      <select
                        id={`st-${l.id}`}
                        value={l.status}
                        onChange={(e) => move(l.id, e.target.value as LeadStatus)}
                        className="mt-2 h-7 w-full rounded-md border border-border bg-white px-1.5 text-[11px] lg:sr-only lg:focus:not-sr-only"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c} value={c}>
                            {LEAD_STATUS[c]}
                          </option>
                        ))}
                      </select>
                    </li>
                  ))}
                  {items.length === 0 && <li className="grid flex-1 place-items-center rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">Arrastra aquí</li>}
                </ul>
              </section>
            );
          })}
        </div>
      </div>

      <ConfirmDialog
        open={!!lost}
        onOpenChange={(o) => !o && setLost(undefined)}
        title="Marcar como perdido"
        reasonLabel="¿Por qué se perdió?"
        confirmLabel="Marcar perdido"
        destructive
        onConfirm={async (reason) => {
          const id = lost!;
          await setLeadStatus(id, "CERRADO_PERDIDO", reason);
        }}
      />
    </>
  );
}
