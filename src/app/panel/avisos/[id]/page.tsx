import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { PropertyForm } from "@/components/admin/property-form";
import { ListingStatusBadge } from "@/components/admin/status-badge";
import { ListingActions } from "@/components/panel/listing-actions";
import { getUsage, requireOwnListing } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { propertyCode } from "@/lib/labels";
import { getFormCatalogs, getPropertyForEdit } from "@/lib/queries/admin-properties";
import { getSettings } from "@/lib/settings";
import { saveListing } from "../actions";

export const metadata = { title: "Editar aviso" };

export default async function EditListingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paso?: string }> }) {
  const [{ id }, { paso }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/panel/avisos/${id}`);
  await requireOwnListing(user, id);
  const property = await getPropertyForEdit(id);
  if (!property) notFound();

  const [catalogs, cantons, parishes, sectors, usage, settings] = await Promise.all([
    getFormCatalogs(),
    db.canton.findMany({ where: { provinceId: property.provinceId }, orderBy: { name: "asc" }, select: { id: true, name: true, latitude: true, longitude: true } }),
    db.parish.findMany({ where: { cantonId: property.cantonId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.sector.findMany({ where: { cantonId: property.cantonId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getUsage(user),
    getSettings(),
  ]);
  // ?paso=N es 1-based (paso=6 → fotos).
  const step = Math.max(0, Math.min(6, (Number(paso) || 1) - 1));
  const visible = ["PUBLICADO", "RESERVADO", "VENDIDO", "ALQUILADO"].includes(property.status);

  return (
    <>
      <Link href="/panel/avisos" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Mis avisos
      </Link>
      <PageHeader
        title={property.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{propertyCode(property.code)}</span>
            <ListingStatusBadge status={property.status} />
          </span>
        }
        actions={
          <>
            {visible && (
              <a href={`/inmueble/${property.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-muted">
                <ExternalLink className="size-4" /> Ver en el sitio
              </a>
            )}
            <ListingActions id={property.id} slug={property.slug} title={property.title} status={property.status} featuredLevel={property.featuredLevel} operation={property.operation} />
          </>
        }
      />
      <PropertyForm
        property={property}
        catalogs={catalogs}
        initialCantons={cantons}
        initialParishes={parishes}
        initialSectors={sectors}
        panel={{ action: saveListing.bind(null, property.id), initialStep: step, maxPhotos: usage.plan.maxPhotosPerListing, moderationRequired: settings.listings.moderationRequired }}
      />
    </>
  );
}
