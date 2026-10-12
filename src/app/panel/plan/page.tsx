import { PageHeader } from "@/components/admin/page-header";
import { PlanUsage } from "@/components/panel/plan-usage";
import { PlansGrid, toPlanCards } from "@/components/panel/plans-grid";
import { getUsage } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Mi plan" };

export default async function PlanPage() {
  const user = await requireUser("/panel/plan");
  const [usage, plans, settings] = await Promise.all([getUsage(user), db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }), getSettings()]);

  return (
    <>
      <PageHeader title="Mi plan" description="Más avisos activos, destacados y herramientas para vender más rápido." />
      <div className="mb-10 max-w-md">
        <PlanUsage plan={usage.plan} active={usage.active} featured={usage.featured} endsAt={usage.subscription?.endsAt} />
      </div>
      <PlansGrid plans={toPlanCards(plans)} currentSlug={usage.plan.slug} whatsapp={settings.contact.whatsapp} />
      <p className="mt-6 text-sm text-muted-foreground">
        Pronto podrás pagar con tarjeta desde aquí. Mientras tanto, escríbenos y activamos tu plan el mismo día (transferencia o depósito, con factura electrónica).
      </p>
    </>
  );
}
