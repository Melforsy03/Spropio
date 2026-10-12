import Link from "next/link";
import { ArrowRight, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { DailyColumns, HorizontalBars } from "@/components/admin/charts";
import { PageHeader } from "@/components/admin/page-header";
import { LeadStatusBadge } from "@/components/admin/status-badge";
import { requireSection } from "@/lib/auth";
import { timeAgo } from "@/lib/dates";
import { getDashboard } from "@/lib/queries/admin-dashboard";
import { LEAD_SOURCE, propertyCode } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

const num = new Intl.NumberFormat("es-EC");

function Stat({ label, value, delta, href }: { label: string; value: number; delta?: { value: number; vs: string }; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{num.format(value)}</p>
      {delta && (
        <p className={cn("mt-1 flex items-center gap-1 text-xs font-medium", delta.value > 0 ? "text-green-700" : delta.value < 0 ? "text-red-700" : "text-muted-foreground")}>
          {delta.value > 0 ? <ArrowUpRight className="size-3.5" /> : delta.value < 0 ? <ArrowDownRight className="size-3.5" /> : null}
          {delta.value > 0 ? "+" : ""}
          {delta.value} {delta.vs}
        </p>
      )}
    </>
  );
  const cls = "rounded-2xl border border-border bg-white p-5";
  return href ? (
    <Link href={href} className={cn(cls, "transition hover:border-foreground/25")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Card({ title, subtitle, action, children, className }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-white p-5 sm:p-6", className)}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function DashboardPage() {
  const user = await requireSection("dashboard");
  const isAsesor = user.role === "ASESOR";
  const d = await getDashboard(isAsesor ? user.id : undefined);
  const k = d.kpis;
  const firstName = (user.fullName ?? "").split(" ")[0];

  return (
    <>
      <PageHeader title={`Hola${firstName ? `, ${firstName}` : ""}`} description="Resumen de la actividad de Spropio." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {!isAsesor && <Stat label="Avisos publicados" value={k.published} href="/admin/propiedades?estado=PUBLICADO" />}
        {!isAsesor && <Stat label="Por revisar" value={k.inReview} href="/admin/moderacion" />}
        <Stat label="Leads hoy" value={k.leadsToday} href="/admin/leads" />
        <Stat label="Leads últimos 7 días" value={k.leads7} delta={{ value: k.leads7 - k.leadsPrev7, vs: "vs 7 días previos" }} />
        {!isAsesor && <Stat label="Usuarios nuevos (7 días)" value={k.users7} href="/admin/usuarios" />}
        {!isAsesor && <Stat label="Vistas de avisos (30 días)" value={k.views30} />}
        {!isAsesor && <Stat label="Contactos (30 días)" value={k.contacts30} />}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Leads por día" subtitle="Últimos 30 días" className="xl:col-span-2">
          <DailyColumns data={d.leadsPerDay} label="Leads por día, últimos 30 días" />
        </Card>
        <Card title="Origen de los leads" subtitle="Últimos 30 días">
          <HorizontalBars data={d.bySource.map((s) => ({ label: LEAD_SOURCE[s.source], value: s.count }))} />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card
          title={isAsesor ? "Tus últimos leads" : "Últimos leads"}
          action={
            <Link href="/admin/leads" className="flex items-center gap-1 text-sm font-medium text-brand-orange hover:underline">
              Ver CRM <ArrowRight className="size-4" />
            </Link>
          }
        >
          {d.recentLeads.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Todavía no hay leads.</p>
          ) : (
            <ul className="divide-y divide-border">
              {d.recentLeads.map((l) => (
                <li key={l.id}>
                  <Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-muted/40">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{l.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {l.property ? `${propertyCode(l.property.code)} · ${l.property.title}` : l.project?.name} · {timeAgo(l.createdAt)}
                      </p>
                    </div>
                    <LeadStatusBadge status={l.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {!isAsesor && (
          <Card title="Avisos más vistos" subtitle="Total acumulado">
            {d.topViewed.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Sin avisos publicados.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="pb-2 font-medium">Aviso</th>
                    <th className="pb-2 text-right font-medium">Vistas</th>
                    <th className="pb-2 text-right font-medium">Contactos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {d.topViewed.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3">
                        <Link href={`/admin/propiedades/${p.id}`} className="line-clamp-1 font-medium hover:text-brand-orange">
                          {p.title}
                        </Link>
                        <span className="text-xs text-muted-foreground">{propertyCode(p.code)}</span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{num.format(p.viewsCount)}</td>
                      <td className="py-2.5 text-right tabular-nums">{num.format(p.contactsCount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
