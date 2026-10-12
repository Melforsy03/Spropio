import Link from "next/link";
import { MessageCircle, MessageSquare, Phone } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { LEAD_TONE, LeadStatusBadge } from "@/components/admin/status-badge";
import { requireUser } from "@/lib/auth";
import { whatsappLink } from "@/lib/contact";
import { timeAgo } from "@/lib/dates";
import { LEAD_STATUS, propertyCode } from "@/lib/labels";
import { listMyLeads } from "@/lib/queries/panel";
import { LeadStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export const metadata = { title: "Consultas" };

export default async function MyLeadsPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const user = await requireUser("/panel/consultas");
  const sp = await searchParams;
  const status = Object.values(LeadStatus).includes(sp.estado as LeadStatus) ? (sp.estado as LeadStatus) : undefined;
  const [leads, allLeads] = await Promise.all([listMyLeads(user, status), status ? listMyLeads(user) : null]);
  const counts = (allLeads ?? leads).reduce<Record<string, number>>((acc, l) => ({ ...acc, [l.status]: (acc[l.status] ?? 0) + 1 }), {});
  const total = (allLeads ?? leads).length;

  return (
    <>
      <PageHeader title="Consultas" description="Personas interesadas en tus avisos. Respóndeles rápido: la primera hora es clave." />
      <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-1.5">
          {(["", ...Object.values(LeadStatus)] as (LeadStatus | "")[]).map((t) => {
            const n = t ? (counts[t] ?? 0) : total;
            if (t && !n) return null;
            const active = (status ?? "") === t;
            return (
              <Link
                key={t || "all"}
                href={t ? `/panel/consultas?estado=${t}` : "/panel/consultas"}
                className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium", active ? "border-brand-black bg-brand-black text-white" : "border-border bg-white hover:border-foreground/30")}
              >
                {t && <span className={cn("size-2 rounded-full", LEAD_TONE[t].dot)} />}
                {t ? LEAD_STATUS[t] : "Todas"}
                <span className={cn("text-xs", active ? "text-white/60" : "text-muted-foreground")}>{n}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {leads.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-muted-foreground">
          {total === 0 ? "Aún no recibes consultas. Los avisos con buenas fotos y precio claro reciben más." : "No hay consultas en este estado."}
        </p>
      ) : (
        <ul className="space-y-3">
          {leads.map((l) => (
            <li key={l.id} className="rounded-2xl border border-border bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/panel/consultas/${l.id}`} className="font-semibold hover:text-brand-orange">
                      {l.name}
                    </Link>
                    <LeadStatusBadge status={l.status} />
                    <span className="text-xs text-muted-foreground">{timeAgo(l.createdAt)}</span>
                  </div>
                  {l.property && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {propertyCode(l.property.code)} · {l.property.title}
                    </p>
                  )}
                  {l.message && <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{l.message}</p>}
                </div>
                <div className="flex gap-2">
                  {l.phone && (
                    <>
                      <a
                        href={whatsappLink(l.phone, `Hola ${l.name.split(" ")[0]}, te escribo por tu consulta en Spropio${l.property ? ` sobre ${propertyCode(l.property.code)}` : ""}.`)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`WhatsApp a ${l.name}`}
                        className="grid size-10 place-items-center rounded-full bg-[#25D366] text-white hover:brightness-95"
                      >
                        <MessageCircle className="size-4.5" />
                      </a>
                      <a href={`tel:${l.phone}`} aria-label={`Llamar a ${l.name}`} className="grid size-10 place-items-center rounded-full border border-border hover:bg-muted">
                        <Phone className="size-4" />
                      </a>
                    </>
                  )}
                  <Link href={`/panel/consultas/${l.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-medium hover:bg-muted">
                    <MessageSquare className="size-4" /> Seguimiento {l._count.activities > 0 && <span className="text-muted-foreground">({l._count.activities})</span>}
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
