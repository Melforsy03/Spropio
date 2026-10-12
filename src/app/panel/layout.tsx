import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import { Logo } from "@/components/brand/logo";
import { BecomeAdvertiser } from "@/components/panel/become-advertiser";
import { isAdvertiser, leadScope, managesAgency } from "@/lib/advertiser";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/labels";

export const metadata: Metadata = { title: { default: "Mi panel", template: "%s · Mi panel Spropio" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/panel");

  if (!isAdvertiser(user.role)) {
    return (
      <div className="min-h-svh bg-background">
        <header className="bg-brand-black px-6 py-5">
          <Link href="/" aria-label="Spropio, ir al inicio" className="text-white">
            <Logo className="h-8" />
          </Link>
        </header>
        <main className="mx-auto max-w-2xl px-5 py-14">
          <h1 className="font-display text-3xl font-extrabold">Publica en Spropio</h1>
          <p className="mt-2 mb-8 text-muted-foreground">Cuéntanos cómo vas a publicar para preparar tu panel de anunciante.</p>
          <BecomeAdvertiser />
          <p className="mt-8 text-sm text-muted-foreground">
            ¿Eres una inmobiliaria con varios agentes? <Link href="/publicar#planes" className="font-medium text-brand-orange hover:underline">Mira los planes para empresas</Link>.
          </p>
        </main>
      </div>
    );
  }

  const [leads, notifications] = await Promise.all([
    db.lead.count({ where: { ...leadScope(user), status: "NUEVO" } }),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  const team = user.role === "INMOBILIARIA" || managesAgency(user);

  return (
    <AdminShell
      variant="panel"
      user={{ name: user.fullName ?? user.email, email: user.email, roleLabel: ROLE[user.role] }}
      allowed={["resumen", "avisos", "publicar", "consultas", "notificaciones", "perfil", ...(team ? (["equipo"] as const) : []), "plan"]}
      counts={{ leads, notifications }}
    >
      {children}
    </AdminShell>
  );
}
