import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { PropertyForm } from "@/components/admin/property-form";
import { getUsage } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { getFormCatalogs } from "@/lib/queries/admin-properties";
import { getSettings } from "@/lib/settings";
import { saveListing } from "../actions";

export const metadata = { title: "Publicar aviso" };

export default async function NewListingPage() {
  const user = await requireUser("/panel/avisos/nuevo");
  const [catalogs, usage, settings] = await Promise.all([getFormCatalogs(), getUsage(user), getSettings()]);
  const full = usage.active >= usage.plan.maxActiveListings;

  return (
    <>
      <Link href="/panel/avisos" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Mis avisos
      </Link>
      <PageHeader title="Publicar aviso" description="Completa los pasos; puedes guardar y seguir después." />
      {full && (
        <p className="mx-auto mb-6 max-w-4xl rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Ya usas {usage.active} de {usage.plan.maxActiveListings} avisos activos de tu plan {usage.plan.name}. Puedes preparar este aviso como borrador y
          publicarlo cuando pauses otro o <Link href="/panel/plan" className="font-semibold underline">mejores tu plan</Link>.
        </p>
      )}
      <PropertyForm
        catalogs={catalogs}
        initialCantons={[]}
        initialParishes={[]}
        initialSectors={[]}
        panel={{ action: saveListing.bind(null, null), maxPhotos: usage.plan.maxPhotosPerListing, moderationRequired: settings.listings.moderationRequired }}
      />
    </>
  );
}
