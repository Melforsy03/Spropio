import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ADMIN_SECTIONS, canAccess, isStaff, requireUser, type AdminSection } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/labels";

export const metadata: Metadata = { title: { default: "Panel", template: "%s · Panel Spropio" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/admin");

  if (!isStaff(user.role)) {
    return (
      <div className="grid min-h-svh place-items-center bg-background p-6">
        <div className="max-w-md text-center">
          <ShieldAlert className="mx-auto size-12 text-brand-orange" />
          <h1 className="mt-4 font-display text-2xl font-bold">Sin acceso al panel</h1>
          <p className="mt-2 text-muted-foreground">Tu cuenta ({user.email}) no tiene permisos de administración.</p>
          <Link href="/cuenta" className="mt-6 inline-flex h-11 items-center rounded-full bg-brand-orange px-6 text-sm font-semibold text-white">
            Ir a mi cuenta
          </Link>
        </div>
      </div>
    );
  }

  const allowed = (Object.keys(ADMIN_SECTIONS) as AdminSection[]).filter((s) => canAccess(user.role, s));
  const [moderation, leads] = await Promise.all([
    canAccess(user.role, "moderacion")
      ? Promise.all([db.property.count({ where: { status: "EN_REVISION" } }), db.report.count({ where: { status: "PENDIENTE" } })]).then(([a, b]) => a + b)
      : 0,
    db.lead.count({ where: { status: "NUEVO", ...(user.role === "ASESOR" ? { assigneeId: user.id } : {}) } }),
  ]);

  return (
    <AdminShell user={{ name: user.fullName ?? user.email, email: user.email, roleLabel: ROLE[user.role] }} allowed={allowed} counts={{ moderation, leads }}>
      {children}
    </AdminShell>
  );
}
