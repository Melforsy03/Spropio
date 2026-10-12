import { LEAD_STATUS, LISTING_STATUS } from "@/lib/labels";
import type { LeadStatus, ListingStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

const LISTING_TONE: Record<ListingStatus, string> = {
  BORRADOR: "bg-neutral-100 text-neutral-600",
  EN_REVISION: "bg-amber-100 text-amber-800",
  PUBLICADO: "bg-green-100 text-green-800",
  PAUSADO: "bg-neutral-200 text-neutral-700",
  RESERVADO: "bg-blue-100 text-blue-800",
  VENDIDO: "bg-brand-black text-white",
  ALQUILADO: "bg-brand-black text-white",
  VENCIDO: "bg-neutral-200 text-neutral-600",
  RECHAZADO: "bg-red-100 text-red-700",
};

export const LEAD_TONE: Record<LeadStatus, { badge: string; dot: string }> = {
  NUEVO: { badge: "bg-brand-orange-soft text-brand-orange", dot: "bg-brand-orange" },
  CONTACTADO: { badge: "bg-blue-100 text-blue-800", dot: "bg-blue-600" },
  VISITA_AGENDADA: { badge: "bg-violet-100 text-violet-800", dot: "bg-violet-600" },
  NEGOCIACION: { badge: "bg-amber-100 text-amber-800", dot: "bg-amber-500" },
  CERRADO_GANADO: { badge: "bg-green-100 text-green-800", dot: "bg-green-600" },
  CERRADO_PERDIDO: { badge: "bg-neutral-200 text-neutral-600", dot: "bg-neutral-400" },
};

const base = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap";

export function ListingStatusBadge({ status, className }: { status: ListingStatus; className?: string }) {
  return <span className={cn(base, LISTING_TONE[status], className)}>{LISTING_STATUS[status]}</span>;
}

export function LeadStatusBadge({ status, className }: { status: LeadStatus; className?: string }) {
  return <span className={cn(base, LEAD_TONE[status].badge, className)}>{LEAD_STATUS[status]}</span>;
}
