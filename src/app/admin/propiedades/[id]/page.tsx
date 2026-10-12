import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { FormAlert } from "@/components/forms/field";
import { MediaManager } from "@/components/admin/media-manager";
import { PageHeader } from "@/components/admin/page-header";
import { PropertyForm } from "@/components/admin/property-form";
import { PropertyRowActions } from "@/components/admin/property-row-actions";
import { ListingStatusBadge } from "@/components/admin/status-badge";
import { requireSection } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { propertyCode } from "@/lib/labels";
import { getFormCatalogs, getPropertyForEdit } from "@/lib/queries/admin-properties";

export const metadata = { title: "Editar inmueble" };

const PUBLIC = ["PUBLICADO", "RESERVADO", "VENDIDO", "ALQUILADO"];

export default async function EditPropertyPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ creado?: string }> }) {
  await requireSection("propiedades");
  const [{ id }, { creado }] = await Promise.all([params, searchParams]);
  const property = await getPropertyForEdit(id);
  if (!property) notFound();

  const [catalogs, cantons, parishes, sectors, leads] = await Promise.all([
    getFormCatalogs(),
    db.canton.findMany({ where: { provinceId: property.provinceId }, orderBy: { name: "asc" }, select: { id: true, name: true, latitude: true, longitude: true } }),
    db.parish.findMany({ where: { cantonId: property.cantonId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.sector.findMany({ where: { cantonId: property.cantonId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.lead.count({ where: { propertyId: id } }),
  ]);

  return (
    <>
      <Link href="/admin/propiedades" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Propiedades
      </Link>
      <PageHeader
        title={property.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{propertyCode(property.code)}</span>
            <ListingStatusBadge status={property.status} />
            <span>· creado el {formatDate(property.createdAt)}</span>
            <span>· {property.viewsCount} vistas</span>
            <Link href={`/admin/leads?inmueble=${property.id}`} className="text-brand-orange hover:underline">
              · {leads} leads
            </Link>
          </span>
        }
        actions={
          <>
            {PUBLIC.includes(property.status) && (
              <a href={`/inmueble/${property.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-muted">
                <ExternalLink className="size-4" /> Ver en el sitio
              </a>
            )}
            <PropertyRowActions id={property.id} slug={property.slug} title={property.title} status={property.status} featuredLevel={property.featuredLevel} verified={property.verified} />
          </>
        }
      />

      {creado && (
        <div className="mb-6">
          <FormAlert tone="success">Inmueble creado. Ahora sube las fotos.</FormAlert>
        </div>
      )}

      <section id="fotos" className="mb-6 scroll-mt-24 rounded-2xl border border-border bg-white p-5 sm:p-6">
        <h2 className="mb-5 font-semibold">Fotos</h2>
        <MediaManager propertyId={property.id} media={property.media.filter((m) => m.type === "FOTO").map((m) => ({ id: m.id, url: m.url, isCover: m.isCover }))} />
      </section>

      <PropertyForm property={property} catalogs={catalogs} initialCantons={cantons} initialParishes={parishes} initialSectors={sectors} />
    </>
  );
}
