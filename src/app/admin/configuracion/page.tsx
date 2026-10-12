import { PageHeader } from "@/components/admin/page-header";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireSection } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Configuración" };

export default async function SettingsPage() {
  await requireSection("configuracion");
  return (
    <>
      <PageHeader title="Configuración" description="Datos generales del portal. Solo el superadministrador puede editarlos." />
      <SettingsForm settings={await getSettings()} />
    </>
  );
}
