import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { AgencyForm, PublicProfileForm } from "@/components/panel/profile-forms";
import { managesAgency } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Perfil público" };

export default async function PanelProfilePage() {
  const user = await requireUser("/panel/perfil");
  const [profile, agency] = await Promise.all([
    db.profile.findUniqueOrThrow({ where: { id: user.id }, select: { fullName: true, phone: true, whatsapp: true, bio: true, avatarUrl: true } }),
    user.agencyId ? db.agency.findUnique({ where: { id: user.agencyId } }) : null,
  ]);
  const canAgency = managesAgency(user) || (!user.agencyId && (user.role === "INMOBILIARIA" || user.role === "AGENTE"));

  return (
    <>
      <PageHeader
        title="Perfil público"
        description="Lo que ven los interesados en tus avisos."
        actions={
          <Link href={agency ? `/inmobiliaria/${agency.slug}` : `/anunciante/${user.id}`} target="_blank" className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-muted">
            <ExternalLink className="size-4" /> Ver mi página
          </Link>
        }
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
          <h2 className="mb-5 font-semibold">Tus datos de contacto</h2>
          <PublicProfileForm userId={user.id} profile={profile} />
        </section>
        {canAgency ? (
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="font-semibold">{agency ? "Inmobiliaria" : "¿Tienes una inmobiliaria?"}</h2>
            <p className="mt-0.5 mb-5 text-sm text-muted-foreground">
              {agency ? "Tus avisos muestran el nombre y logo de la empresa." : "Créala para publicar con tu marca y sumar agentes a tu equipo."}
            </p>
            <AgencyForm agency={agency} />
          </section>
        ) : agency ? (
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="font-semibold">Inmobiliaria</h2>
            <p className="mt-2 text-sm text-muted-foreground">Eres parte del equipo de <strong className="text-foreground">{agency.name}</strong>.</p>
          </section>
        ) : null}
      </div>
    </>
  );
}
