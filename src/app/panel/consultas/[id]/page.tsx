import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, Mail, MessageCircle, Phone, StickyNote } from "lucide-react";
import { ActivityForm, LeadStatusSelect, VisitForm, VisitStatusSelect } from "@/components/admin/lead-controls";
import { leadScope } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { whatsappLink } from "@/lib/contact";
import { db } from "@/lib/db";
import { formatDateTime, timeAgo } from "@/lib/dates";
import { ACTIVITY_TYPE, LEAD_SOURCE, propertyCode } from "@/lib/labels";
import { getLeadDetail } from "@/lib/queries/admin-leads";

export const metadata = { title: "Consulta" };

export default async function MyLeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/panel/consultas/${id}`);
  const allowed = await db.lead.findFirst({ where: { id, ...leadScope(user) }, select: { id: true } });
  if (!allowed) notFound();
  const lead = (await getLeadDetail(id))!;
  const greeting = `Hola ${lead.name.split(" ")[0]}, te escribo por tu consulta en Spropio${lead.property ? ` sobre ${propertyCode(lead.property.code)}` : ""}.`;

  return (
    <>
      <Link href="/panel/consultas" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Consultas
      </Link>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{lead.name}</h1>
          <p className="mt-1 text-muted-foreground">
            {LEAD_SOURCE[lead.source]} · {formatDateTime(lead.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {lead.phone && (
            <>
              <a href={whatsappLink(lead.phone, greeting)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-semibold text-white">
                <MessageCircle className="size-4" /> WhatsApp
              </a>
              <a href={`tel:${lead.phone}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium">
                <Phone className="size-4" /> {lead.phone}
              </a>
            </>
          )}
          {lead.email && (
            <a href={`mailto:${lead.email}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium">
              <Mail className="size-4" /> {lead.email}
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="mb-3 font-semibold">Consulta</h2>
            {lead.property && (
              <p className="text-sm">
                <Link href={`/panel/avisos/${lead.property.id}`} className="font-medium hover:text-brand-orange">
                  {propertyCode(lead.property.code)} · {lead.property.title}
                </Link>
              </p>
            )}
            {lead.message ? <blockquote className="mt-4 rounded-xl bg-muted/60 p-4 text-sm whitespace-pre-line">{lead.message}</blockquote> : <p className="mt-2 text-sm text-muted-foreground">Sin mensaje.</p>}
          </section>
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-semibold">
              <StickyNote className="size-4 text-brand-orange" /> Seguimiento
            </h2>
            <ActivityForm leadId={lead.id} />
            <ol className="mt-6 space-y-4 border-l-2 border-border pl-5">
              {lead.activities.map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-white bg-brand-orange" />
                  <p className="text-xs text-muted-foreground">
                    <strong className="text-foreground">{ACTIVITY_TYPE[a.type]}</strong> · {a.author?.fullName ?? a.author?.email ?? "Sistema"} · {timeAgo(a.createdAt)}
                  </p>
                  {a.content && <p className="mt-1 text-sm whitespace-pre-line">{a.content}</p>}
                </li>
              ))}
              {lead.activities.length === 0 && <li className="text-sm text-muted-foreground">Registra aquí tus llamadas y notas.</li>}
            </ol>
          </section>
        </div>
        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="mb-3 font-semibold">Estado</h2>
            <LeadStatusSelect leadId={lead.id} status={lead.status} />
          </section>
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-semibold">
              <CalendarClock className="size-4 text-brand-orange" /> Visitas
            </h2>
            <VisitForm leadId={lead.id} />
            {lead.visits.length > 0 && (
              <ul className="mt-5 divide-y divide-border border-t border-border">
                {lead.visits.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-medium">{formatDateTime(v.scheduledAt)}</p>
                      {v.notes && <p className="text-xs text-muted-foreground">{v.notes}</p>}
                    </div>
                    <VisitStatusSelect visitId={v.id} status={v.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
