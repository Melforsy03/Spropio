import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, ExternalLink, Mail, MessageCircle, Phone, StickyNote } from "lucide-react";
import { ActivityForm, AssigneeSelect, LeadStatusSelect, VisitForm, VisitStatusSelect } from "@/components/admin/lead-controls";
import { LeadStatusBadge } from "@/components/admin/status-badge";
import { isAdmin, requireSection } from "@/lib/auth";
import { whatsappLink } from "@/lib/contact";
import { formatDateTime, timeAgo } from "@/lib/dates";
import { formatUSD } from "@/lib/format";
import { ACTIVITY_TYPE, LEAD_SOURCE, UNIT_STATUS, propertyCode } from "@/lib/labels";
import { getLeadDetail, getStaff } from "@/lib/queries/admin-leads";

export const metadata = { title: "Lead" };

function Box({ title, children, icon: Icon }: { title: string; children: React.ReactNode; icon?: typeof Phone }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 font-semibold">
        {Icon && <Icon className="size-4 text-brand-orange" />}
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireSection("leads");
  const { id } = await params;
  const lead = await getLeadDetail(id);
  if (!lead) notFound();
  const admin = isAdmin(user.role);
  if (!admin && lead.assigneeId !== user.id) notFound();
  const staff = admin ? await getStaff() : [];

  const subject = lead.property ? `${propertyCode(lead.property.code)} · ${lead.property.title}` : lead.project?.name ?? "su consulta";
  const greeting = `Hola ${lead.name.split(" ")[0]}, te escribo de Spropio por ${lead.property ? `el inmueble ${propertyCode(lead.property.code)}` : `el proyecto ${lead.project?.name ?? ""}`}.`;

  return (
    <>
      <Link href="/admin/leads" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Leads
      </Link>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{lead.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
            <LeadStatusBadge status={lead.status} /> {LEAD_SOURCE[lead.source]} · {formatDateTime(lead.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {lead.phone && (
            <>
              <a href={whatsappLink(lead.phone, greeting)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-semibold text-white hover:brightness-95">
                <MessageCircle className="size-4" /> WhatsApp
              </a>
              <a href={`tel:${lead.phone}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-muted">
                <Phone className="size-4" /> Llamar
              </a>
            </>
          )}
          {lead.email && (
            <a href={`mailto:${lead.email}?subject=${encodeURIComponent(`Spropio: ${subject}`)}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-muted">
              <Mail className="size-4" /> Correo
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Box title="Consulta">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Teléfono</dt>
                <dd className="font-medium">{lead.phone ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Correo</dt>
                <dd className="font-medium break-all">{lead.email ?? "—"}</dd>
              </div>
              {lead.property && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Inmueble</dt>
                  <dd className="flex flex-wrap items-center gap-2 font-medium">
                    <Link href={`/admin/propiedades/${lead.property.id}`} className="hover:text-brand-orange">
                      {propertyCode(lead.property.code)} · {lead.property.title}
                    </Link>
                    <span className="text-muted-foreground">{formatUSD(Number(lead.property.price))}</span>
                    <a href={`/inmueble/${lead.property.slug}`} target="_blank" rel="noreferrer" aria-label="Ver en el sitio" className="text-muted-foreground hover:text-foreground">
                      <ExternalLink className="size-3.5" />
                    </a>
                  </dd>
                </div>
              )}
              {lead.project && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Proyecto</dt>
                  <dd className="font-medium">
                    {lead.project.name}
                    {lead.unit && ` · ${lead.unit.code} (${formatUSD(Number(lead.unit.price))}, ${UNIT_STATUS[lead.unit.status].toLowerCase()})`}
                  </dd>
                </div>
              )}
              {lead.property?.publisher && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Anunciante</dt>
                  <dd className="font-medium">
                    {lead.property.publisher.fullName ?? lead.property.publisher.email}
                    {lead.property.publisher.phone && <span className="text-muted-foreground"> · {lead.property.publisher.phone}</span>}
                  </dd>
                </div>
              )}
              {(lead.utmSource || lead.campaign) && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Campaña</dt>
                  <dd className="font-medium">{[lead.campaign?.name, lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(" · ")}</dd>
                </div>
              )}
            </dl>
            {lead.message && <blockquote className="mt-5 rounded-xl bg-muted/60 p-4 text-sm whitespace-pre-line">{lead.message}</blockquote>}
            {lead.lostReason && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">Motivo de pérdida: {lead.lostReason}</p>}
          </Box>

          <Box title="Actividad" icon={StickyNote}>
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
              {lead.activities.length === 0 && <li className="text-sm text-muted-foreground">Sin actividad todavía.</li>}
            </ol>
          </Box>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Box title="Seguimiento">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Estado</p>
                <LeadStatusSelect leadId={lead.id} status={lead.status} />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Asesor</p>
                {admin ? (
                  <AssigneeSelect leadId={lead.id} assigneeId={lead.assigneeId} staff={staff} />
                ) : (
                  <p className="text-sm">{lead.assignee?.fullName ?? lead.assignee?.email}</p>
                )}
              </div>
            </div>
          </Box>

          <Box title="Visitas" icon={CalendarClock}>
            <VisitForm leadId={lead.id} />
            {lead.visits.length > 0 && (
              <ul className="mt-5 divide-y divide-border border-t border-border">
                {lead.visits.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-medium">{formatDateTime(v.scheduledAt)}</p>
                      <p className="text-xs text-muted-foreground">
                        {v.durationMin} min · {v.agent?.fullName ?? v.agent?.email ?? "Sin asesor"}
                      </p>
                      {v.notes && <p className="text-xs text-muted-foreground">{v.notes}</p>}
                    </div>
                    <VisitStatusSelect visitId={v.id} status={v.status} />
                  </li>
                ))}
              </ul>
            )}
          </Box>
        </aside>
      </div>
    </>
  );
}
