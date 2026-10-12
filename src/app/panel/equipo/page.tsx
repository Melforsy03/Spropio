import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { Meter } from "@/components/panel/plan-usage";
import { AddMemberForm } from "@/components/panel/profile-forms";
import { TeamMemberActions } from "@/components/panel/team-actions";
import { getPlan, managesAgency } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Equipo" };

const ROLE_LABEL = { OWNER: "Dueño", ADMIN: "Administrador", AGENT: "Agente" } as const;

export default async function TeamPage() {
  const user = await requireUser("/panel/equipo");
  if (!user.agencyId) {
    if (user.role !== "INMOBILIARIA") notFound();
    return (
      <>
        <PageHeader title="Equipo" />
        <p className="rounded-2xl border border-dashed border-border bg-white p-10 text-center text-muted-foreground">
          Primero crea tu inmobiliaria en <Link href="/panel/perfil" className="font-medium text-brand-orange hover:underline">Perfil público</Link>.
        </p>
      </>
    );
  }
  if (!managesAgency(user)) notFound();

  const [members, { plan }] = await Promise.all([
    db.profile.findMany({
      where: { agencyId: user.agencyId },
      orderBy: [{ agencyRole: "asc" }, { fullName: "asc" }],
      select: { id: true, fullName: true, email: true, phone: true, agencyRole: true, _count: { select: { properties: true, leadsReceived: true } } },
    }),
    getPlan(user),
  ]);

  return (
    <>
      <PageHeader title="Equipo" description="Agentes que publican con el nombre de tu inmobiliaria. Tú ves y gestionas todos sus avisos y consultas." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Miembro</th>
                <th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 text-right font-medium">Avisos</th>
                <th className="px-4 py-3 text-right font-medium">Consultas</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{m.fullName ?? "Sin nombre"}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.email}
                      {m.phone && ` · ${m.phone}`}
                    </p>
                  </td>
                  <td className="px-4 py-3">{m.agencyRole ? ROLE_LABEL[m.agencyRole] : "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{m._count.properties}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{m._count.leadsReceived}</td>
                  <td className="px-4 py-3">
                    {m.agencyRole !== "OWNER" && m.id !== user.id && (
                      <TeamMemberActions id={m.id} name={m.fullName ?? m.email} role={m.agencyRole === "ADMIN" ? "ADMIN" : "AGENT"} isOwner={user.agencyRole === "OWNER"} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <aside className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-5">
            <h2 className="mb-3 font-semibold">Agregar agente</h2>
            <p className="mb-4 text-sm text-muted-foreground">La persona debe tener cuenta en Spropio. Escribe el correo con el que se registró.</p>
            <AddMemberForm />
          </section>
          <section className="rounded-2xl border border-border bg-white p-5">
            <Meter label={`Miembros (plan ${plan.name})`} used={members.length} total={plan.maxAgents} />
          </section>
        </aside>
      </div>
    </>
  );
}
