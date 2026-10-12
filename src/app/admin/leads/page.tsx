import Link from "next/link";
import { Download, Search, X } from "lucide-react";
import { LeadsBoard } from "@/components/admin/leads-board";
import { NewLeadDialog } from "@/components/admin/new-lead-dialog";
import { PageHeader } from "@/components/admin/page-header";
import { isAdmin, requireSection } from "@/lib/auth";
import { db } from "@/lib/db";
import { LEAD_SOURCE, propertyCode } from "@/lib/labels";
import { getStaff, listLeadsBoard } from "@/lib/queries/admin-leads";
import { LeadSource } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export const metadata = { title: "Leads" };

type SP = { q?: string; origen?: string; asesor?: string; inmueble?: string };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireSection("leads");
  const sp = await searchParams;
  const admin = isAdmin(user.role);
  const filters = {
    q: sp.q?.trim() || undefined,
    source: Object.values(LeadSource).includes(sp.origen as LeadSource) ? (sp.origen as LeadSource) : undefined,
    assigneeId: admin ? sp.asesor || undefined : undefined,
    propertyId: sp.inmueble || undefined,
  };
  const [leads, staff, property] = await Promise.all([
    listLeadsBoard(filters, admin ? undefined : user.id),
    admin ? getStaff() : Promise.resolve([]),
    filters.propertyId ? db.property.findUnique({ where: { id: filters.propertyId }, select: { code: true, title: true } }) : null,
  ]);

  const exportQs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  const selectCls = "h-10 rounded-xl border border-input bg-white px-3 text-sm outline-none focus:border-brand-orange";

  return (
    <>
      <PageHeader
        title="Leads"
        description={admin ? "Arrastra las tarjetas para avanzar cada consulta en el embudo." : "Tus consultas asignadas."}
        actions={
          <>
            <a href={`/admin/leads/exportar${exportQs ? `?${exportQs}` : ""}`} className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-muted">
              <Download className="size-4" /> Exportar CSV
            </a>
            <NewLeadDialog />
          </>
        }
      />

      {property && (
        <p className="mb-4 flex items-center gap-2 text-sm">
          Leads del aviso <strong>{propertyCode(property.code)}</strong> · {property.title}
          <Link href="/admin/leads" className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
            <X className="size-3.5" /> quitar filtro
          </Link>
        </p>
      )}

      <form className="mb-6 flex flex-wrap gap-2" action="/admin/leads">
        {filters.propertyId && <input type="hidden" name="inmueble" value={filters.propertyId} />}
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={filters.q} placeholder="Nombre, correo o teléfono" className={cn(selectCls, "w-full pl-9")} />
        </label>
        <select name="origen" defaultValue={filters.source ?? ""} className={selectCls} aria-label="Origen">
          <option value="">Todos los orígenes</option>
          {Object.entries(LEAD_SOURCE).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {admin && (
          <select name="asesor" defaultValue={sp.asesor ?? ""} className={selectCls} aria-label="Asesor">
            <option value="">Todos los asesores</option>
            <option value="none">Sin asignar</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName ?? s.email}
              </option>
            ))}
          </select>
        )}
        <button className="h-10 rounded-xl bg-brand-black px-4 text-sm font-semibold text-white hover:bg-brand-graphite">Filtrar</button>
      </form>

      <LeadsBoard leads={leads} />
    </>
  );
}
