import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { requireSection } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Auditoría" };

const PAGE = 50;

// Enlace a la entidad afectada, cuando tiene página en el panel.
const entityHref = (entity: string, id: string | null) =>
  !id ? null : entity === "property" ? `/admin/propiedades/${id}` : entity === "lead" ? `/admin/leads/${id}` : null;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ pagina?: string; accion?: string }> }) {
  await requireSection("auditoria");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const where = sp.accion ? { action: { startsWith: sp.accion } } : {};
  const [total, logs] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { actor: { select: { fullName: true, email: true } } } }),
  ]);

  return (
    <>
      <PageHeader title="Auditoría" description="Quién hizo qué y cuándo en el panel." />
      <div className="mb-4 flex flex-wrap gap-1.5 text-sm">
        {[
          ["", "Todo"],
          ["property", "Inmuebles"],
          ["lead", "Leads"],
          ["user", "Usuarios"],
          ["report", "Denuncias"],
          ["settings", "Configuración"],
        ].map(([k, label]) => (
          <Link
            key={k}
            href={k ? `/admin/auditoria?accion=${k}` : "/admin/auditoria"}
            className={(sp.accion ?? "") === k ? "rounded-full bg-brand-black px-3.5 py-1.5 font-medium text-white" : "rounded-full border border-border bg-white px-3.5 py-1.5 font-medium hover:border-foreground/30"}
          >
            {label}
          </Link>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Acción</th>
              <th className="px-4 py-3 font-medium">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((l) => {
              const href = entityHref(l.entity, l.entityId);
              return (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">{formatDateTime(l.createdAt)}</td>
                  <td className="px-4 py-2.5">{l.actor?.fullName ?? l.actor?.email ?? "Sistema"}</td>
                  <td className="px-4 py-2.5">
                    {href ? (
                      <Link href={href} className="font-mono text-xs hover:text-brand-orange">
                        {l.action}
                      </Link>
                    ) : (
                      <span className="font-mono text-xs">{l.action}</span>
                    )}
                  </td>
                  <td className="max-w-md truncate px-4 py-2.5 font-mono text-xs text-muted-foreground">{l.changes ? JSON.stringify(l.changes) : ""}</td>
                </tr>
              );
            })}
            {logs.length === 0 && (
              <tr>
                <td colSpan={4} className="p-10 text-center text-muted-foreground">
                  Sin registros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} href={(n) => `/admin/auditoria?${new URLSearchParams({ ...(sp.accion ? { accion: sp.accion } : {}), ...(n > 1 ? { pagina: String(n) } : {}) })}`} />
    </>
  );
}
