import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { PropertyForm } from "@/components/admin/property-form";
import { requireSection } from "@/lib/auth";
import { getFormCatalogs } from "@/lib/queries/admin-properties";

export const metadata = { title: "Nuevo inmueble" };

export default async function NewPropertyPage() {
  await requireSection("propiedades");
  const catalogs = await getFormCatalogs();
  return (
    <>
      <Link href="/admin/propiedades" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Propiedades
      </Link>
      <PageHeader title="Nuevo inmueble" description="Completa los datos; al crearlo podrás subir las fotos." />
      <PropertyForm catalogs={catalogs} initialCantons={[]} initialParishes={[]} initialSectors={[]} />
    </>
  );
}
