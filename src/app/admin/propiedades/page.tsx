import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, ImageOff, Plus, Search, Star } from "lucide-react";
import { FormAlert } from "@/components/forms/field";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { PropertyRowActions } from "@/components/admin/property-row-actions";
import { ListingStatusBadge } from "@/components/admin/status-badge";
import { requireSection } from "@/lib/auth";
import { timeAgo } from "@/lib/dates";
import { formatPlace, formatUSD } from "@/lib/format";
import { LISTING_STATUS, OPERATION, propertyCode } from "@/lib/labels";
import { getFormCatalogs, listAdminProperties, statusCounts } from "@/lib/queries/admin-properties";
import { ListingStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export const metadata = { title: "Propiedades" };

type SP = { q?: string; estado?: string; tipo?: string; provincia?: string; destacados?: string; pagina?: string; eliminado?: string };

const TABS: (ListingStatus | "")[] = ["", "EN_REVISION", "PUBLICADO", "BORRADOR", "PAUSADO", "RESERVADO", "VENDIDO", "RECHAZADO", "VENCIDO"];

export default async function AdminPropertiesPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireSection("propiedades");
  const sp = await searchParams;
  const status = Object.values(ListingStatus).includes(sp.estado as ListingStatus) ? (sp.estado as ListingStatus) : undefined;
  const filters = {
    q: sp.q?.trim() || undefined,
    status,
    typeId: Number(sp.tipo) || undefined,
    provinceId: Number(sp.provincia) || undefined,
    featured: sp.destacados === "1",
    page: Math.max(1, Number(sp.pagina) || 1),
  };
  const [{ rows, total, pages }, counts, catalogs] = await Promise.all([listAdminProperties(filters), statusCounts(), getFormCatalogs()]);
  const all = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  const url = (patch: Partial<SP>) => {
    const params = new URLSearchParams();
    const merged: SP = { q: filters.q, estado: status, tipo: sp.tipo, provincia: sp.provincia, destacados: sp.destacados, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const qs = params.toString();
    return `/admin/propiedades${qs ? `?${qs}` : ""}`;
  };

  const selectCls = "h-10 rounded-xl border border-input bg-white px-3 text-sm outline-none focus:border-brand-orange";

  return (
    <>
      <PageHeader
        title="Propiedades"
        description={`${total} ${total === 1 ? "inmueble" : "inmuebles"}${status ? ` · ${LISTING_STATUS[status].toLowerCase()}` : ""}`}
        actions={
          <Link href="/admin/propiedades/nueva" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-5 text-sm font-semibold text-white hover:bg-brand-orange-hover">
            <Plus className="size-4" /> Nuevo inmueble
          </Link>
        }
      />

      {sp.eliminado && (
        <div className="mb-4">
          <FormAlert tone="success">Inmueble eliminado.</FormAlert>
        </div>
      )}

      <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-1.5">
          {TABS.map((t) => {
            const n = t ? (counts[t] ?? 0) : all;
            if (t && !n && t !== "EN_REVISION") return null;
            const active = (status ?? "") === t;
            return (
              <Link
                key={t || "all"}
                href={url({ estado: t || undefined, pagina: undefined })}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
                  active ? "border-brand-black bg-brand-black text-white" : "border-border bg-white hover:border-foreground/30",
                )}
              >
                {t ? LISTING_STATUS[t] : "Todas"}
                <span className={cn("text-xs", active ? "text-white/60" : "text-muted-foreground")}>{n}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <form className="mb-6 flex flex-wrap gap-2" action="/admin/propiedades">
        {status && <input type="hidden" name="estado" value={status} />}
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={filters.q} placeholder="Título, código SP-000123 o correo del anunciante" className={cn(selectCls, "w-full pl-9")} />
        </label>
        <select name="tipo" defaultValue={sp.tipo ?? ""} className={selectCls} aria-label="Tipo">
          <option value="">Todos los tipos</option>
          {catalogs.types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.singular}
            </option>
          ))}
        </select>
        <select name="provincia" defaultValue={sp.provincia ?? ""} className={selectCls} aria-label="Provincia">
          <option value="">Todas las provincias</option>
          {catalogs.provinces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <label className="flex h-10 items-center gap-2 rounded-xl border border-input bg-white px-3 text-sm">
          <input type="checkbox" name="destacados" value="1" defaultChecked={filters.featured} className="accent-brand-orange" /> Destacados
        </label>
        <button className="h-10 rounded-xl bg-brand-black px-4 text-sm font-semibold text-white hover:bg-brand-graphite">Filtrar</button>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-muted-foreground">
          No hay inmuebles con estos filtros.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Inmueble</th>
                <th className="px-4 py-3 font-medium">Precio</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Anunciante</th>
                <th className="px-4 py-3 text-right font-medium">Vistas</th>
                <th className="px-4 py-3 text-right font-medium">Leads</th>
                <th className="px-4 py-3 font-medium">Actualizado</th>
                <th className="w-12 px-2 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                        {p.media[0] ? (
                          <Image src={p.media[0].url} alt="" fill sizes="56px" className="object-cover" />
                        ) : (
                          <ImageOff className="absolute inset-0 m-auto size-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/propiedades/${p.id}`} className="line-clamp-1 font-semibold hover:text-brand-orange">
                          {p.title}
                        </Link>
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="font-mono">{propertyCode(p.code)}</span> · {p.type.singular} en {OPERATION[p.operation].toLowerCase()} ·{" "}
                          {formatPlace(p.canton.name, p.province.name)}
                          {p.featuredLevel !== "NINGUNO" && <Star className="size-3.5 fill-brand-orange text-brand-orange" aria-label="Destacado" />}
                          {p.verified && <BadgeCheck className="size-3.5 text-green-700" aria-label="Verificado" />}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{formatUSD(p.price)}</td>
                  <td className="px-4 py-3">
                    <ListingStatusBadge status={p.status} />
                  </td>
                  <td className="max-w-44 px-4 py-3">
                    <p className="truncate">{p.publisher.fullName ?? "—"}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.publisher.email}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{p.viewsCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{p._count.leads}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{timeAgo(p.updatedAt)}</td>
                  <td className="px-2 py-3">
                    <PropertyRowActions id={p.id} slug={p.slug} title={p.title} status={p.status} featuredLevel={p.featuredLevel} verified={p.verified} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={filters.page} pages={pages} href={(n) => url({ pagina: n > 1 ? String(n) : undefined })} />
    </>
  );
}
