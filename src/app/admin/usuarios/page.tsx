import { BadgeCheck, Search } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { AssignPlan } from "@/components/admin/assign-plan";
import { UserRowActions } from "@/components/admin/user-row-actions";
import { requireSection } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { ROLE } from "@/lib/labels";
import type { Prisma } from "@/generated/prisma/client";
import { Role } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export const metadata = { title: "Usuarios" };

const PAGE = 25;

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; rol?: string; estado?: string; pagina?: string }> }) {
  const me = await requireSection("usuarios");
  const sp = await searchParams;
  const role = Object.values(Role).includes(sp.rol as Role) ? (sp.rol as Role) : undefined;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const q = sp.q?.trim();

  const where: Prisma.ProfileWhereInput = {};
  if (role) where.role = role;
  if (sp.estado === "suspendidos") where.active = false;
  if (q) where.OR = [{ email: { contains: q, mode: "insensitive" } }, { fullName: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }];

  const now = new Date();
  const [total, users, byRole, plans] = await Promise.all([
    db.profile.count({ where }),
    db.profile.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      select: {
        id: true, email: true, fullName: true, phone: true, role: true, active: true, verified: true, createdAt: true,
        _count: { select: { properties: true } },
        subscriptions: { where: { status: "ACTIVA", OR: [{ endsAt: null }, { endsAt: { gt: now } }] }, take: 1, select: { endsAt: true, plan: { select: { slug: true, name: true } } } },
        agency: { select: { name: true, subscriptions: { where: { status: "ACTIVA", OR: [{ endsAt: null }, { endsAt: { gt: now } }] }, take: 1, select: { endsAt: true, plan: { select: { slug: true, name: true } } } } } },
      },
    }),
    db.profile.groupBy({ by: ["role"], _count: true }),
    db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  const counts = Object.fromEntries(byRole.map((r) => [r.role, r._count])) as Partial<Record<Role, number>>;

  const url = (n: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (role) p.set("rol", role);
    if (sp.estado) p.set("estado", sp.estado);
    if (n > 1) p.set("pagina", String(n));
    const s = p.toString();
    return `/admin/usuarios${s ? `?${s}` : ""}`;
  };
  const selectCls = "h-10 rounded-xl border border-input bg-white px-3 text-sm outline-none focus:border-brand-orange";

  return (
    <>
      <PageHeader
        title="Usuarios"
        description={`${total} ${total === 1 ? "usuario" : "usuarios"}. Para sumar a alguien al equipo, pídele que se registre y cámbiale el rol aquí.`}
      />

      <form className="mb-6 flex flex-wrap gap-2" action="/admin/usuarios">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Nombre, correo o teléfono" className={cn(selectCls, "w-full pl-9")} />
        </label>
        <select name="rol" defaultValue={role ?? ""} className={selectCls} aria-label="Rol">
          <option value="">Todos los roles</option>
          {Object.values(Role).map((r) => (
            <option key={r} value={r}>
              {ROLE[r]} ({counts[r] ?? 0})
            </option>
          ))}
        </select>
        <select name="estado" defaultValue={sp.estado ?? ""} className={selectCls} aria-label="Estado">
          <option value="">Todos</option>
          <option value="suspendidos">Suspendidos</option>
        </select>
        <button className="h-10 rounded-xl bg-brand-black px-4 text-sm font-semibold text-white hover:bg-brand-graphite">Filtrar</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Rol</th>
              <th className="px-4 py-3 font-medium">Plan</th>
              <th className="px-4 py-3 text-right font-medium">Avisos</th>
              <th className="px-4 py-3 font-medium">Registro</th>
              <th className="px-4 py-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => (
              <tr key={u.id} className={cn(!u.active && "bg-red-50/50")}>
                <td className="px-4 py-3">
                  <p className="flex items-center gap-1.5 font-semibold">
                    {u.fullName ?? "Sin nombre"}
                    {u.verified && <BadgeCheck className="size-4 text-green-700" aria-label="Verificado" />}
                    {!u.active && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">Suspendido</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {u.email}
                    {u.phone && ` · ${u.phone}`}
                  </p>
                </td>
                <td className="px-4 py-3">
                  {ROLE[u.role]}
                  {u.agency && <p className="text-xs text-muted-foreground">{u.agency.name}</p>}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {(() => {
                    const sub = u.subscriptions[0] ?? u.agency?.subscriptions[0];
                    return sub ? (
                      <>
                        <span className="font-medium">{sub.plan.name}</span>
                        {sub.endsAt && <p className="text-xs text-muted-foreground">hasta {formatDate(sub.endsAt)}</p>}
                      </>
                    ) : (
                      <span className="text-muted-foreground">Gratis</span>
                    );
                  })()}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{u._count.properties}</td>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-end gap-2">
                  {!["SUPERADMIN", "ADMIN", "ASESOR", "CLIENTE"].includes(u.role) && (
                    <AssignPlan userId={u.id} name={u.fullName ?? u.email} current={(u.subscriptions[0] ?? u.agency?.subscriptions[0])?.plan.slug ?? "gratis"} plans={plans} />
                  )}
                  <UserRowActions
                    id={u.id}
                    name={u.fullName ?? u.email}
                    role={u.role}
                    active={u.active}
                    verified={u.verified}
                    isSelf={u.id === me.id}
                    canChangeRole={me.role === "SUPERADMIN"}
                    canSuspend={me.role === "SUPERADMIN" || !["SUPERADMIN", "ADMIN", "ASESOR"].includes(u.role)}
                  />
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-muted-foreground">
                  Sin resultados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} href={url} />
    </>
  );
}
