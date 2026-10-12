import Link from "next/link";
import { Bell, Plus } from "lucide-react";
import { DailyColumns } from "@/components/admin/charts";
import { PageHeader } from "@/components/admin/page-header";
import { ListingStatusBadge } from "@/components/admin/status-badge";
import { PlanUsage } from "@/components/panel/plan-usage";
import { getUsage } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/dates";
import { propertyCode } from "@/lib/labels";
import { getPanelSummary } from "@/lib/queries/panel";

export const metadata = { title: "Resumen" };

const num = new Intl.NumberFormat("es-EC");
const pct = new Intl.NumberFormat("es-EC", { style: "percent", maximumFractionDigits: 1 });

function Stat({ label, value, href }: { label: string; value: string | number; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{typeof value === "number" ? num.format(value) : value}</p>
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl border border-border bg-white p-5 transition hover:border-foreground/25">
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl border border-border bg-white p-5">{body}</div>
  );
}

export default async function PanelHome() {
  const user = await requireUser("/panel");
  const [s, usage] = await Promise.all([getPanelSummary(user), getUsage(user)]);
  const firstName = (user.fullName ?? "").split(" ")[0];
  const total = Object.values(s.statusCounts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <>
      <PageHeader
        title={`Hola${firstName ? `, ${firstName}` : ""}`}
        description="Así les va a tus avisos en los últimos 30 días."
        actions={
          <Link href="/panel/avisos/nuevo" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-5 text-sm font-semibold text-white hover:bg-brand-orange-hover">
            <Plus className="size-4" /> Publicar aviso
          </Link>
        }
      />

      {total === 0 ? (
        <section className="mb-6 rounded-3xl bg-brand-black p-8 text-white sm:p-10">
          <p className="font-display text-2xl font-extrabold sm:text-3xl">
            Publica tu primer aviso <span className="text-brand-orange">en minutos</span>
          </p>
          <p className="mt-2 max-w-xl text-white/70">Te guiamos paso a paso: tipo, ubicación en el mapa, características, precio y fotos. Lo revisamos y lo publicamos.</p>
          <Link href="/panel/avisos/nuevo" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-brand-orange px-6 font-semibold hover:bg-brand-orange-hover">
            <Plus className="size-4" /> Empezar
          </Link>
        </section>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Vistas" value={s.kpis.views} />
        <Stat label="Contactos" value={s.kpis.contacts} />
        <Stat label="Clics en WhatsApp" value={s.kpis.whatsapp} />
        <Stat label="Consultas recibidas" value={s.kpis.leads30} href="/panel/consultas" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6 xl:col-span-2">
          <h2 className="font-semibold">Vistas por día</h2>
          <p className="mb-5 text-sm text-muted-foreground">Últimos 30 días, todos tus avisos</p>
          <DailyColumns data={s.viewsPerDay} label="Vistas por día de tus avisos, últimos 30 días" />
        </section>
        <PlanUsage plan={usage.plan} active={usage.active} featured={usage.featured} endsAt={usage.subscription?.endsAt} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6 xl:col-span-2">
          <h2 className="mb-1 font-semibold">Rendimiento por aviso</h2>
          <p className="mb-5 text-sm text-muted-foreground">Contactos = formularios + clics en WhatsApp y teléfono. Tasa = contactos ÷ vistas.</p>
          {s.rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aún no tienes avisos publicados.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="pb-2 font-medium">Aviso</th>
                    <th className="pb-2 text-right font-medium">Vistas</th>
                    <th className="pb-2 text-right font-medium">Contactos</th>
                    <th className="pb-2 text-right font-medium">Tasa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {s.rows.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3">
                        <Link href={`/panel/avisos/${r.id}`} className="line-clamp-1 font-medium hover:text-brand-orange">
                          {r.title}
                        </Link>
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                          {propertyCode(r.code)} <ListingStatusBadge status={r.status} className="px-2 py-0 text-[10px]" />
                        </span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{num.format(r.views)}</td>
                      <td className="py-2.5 text-right tabular-nums">{num.format(r.contacts)}</td>
                      <td className="py-2.5 text-right tabular-nums">{r.views ? pct.format(r.ctr) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold">
              <Bell className="size-4 text-brand-orange" /> Novedades
            </h2>
            <Link href="/panel/notificaciones" className="text-sm font-medium text-brand-orange hover:underline">
              Ver todas
            </Link>
          </div>
          {s.notifications.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Sin novedades por ahora.</p>
          ) : (
            <ul className="divide-y divide-border">
              {s.notifications.map((n) => (
                <li key={n.id} className="py-3">
                  <Link href={n.url ?? "/panel/notificaciones"} className="block hover:text-brand-orange">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {!n.readAt && <span className="size-2 shrink-0 rounded-full bg-brand-orange" aria-label="Sin leer" />}
                      {n.title}
                    </p>
                    {n.body && <p className="line-clamp-2 text-xs text-muted-foreground">{n.body}</p>}
                    <p className="text-[11px] text-muted-foreground">{timeAgo(n.createdAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
