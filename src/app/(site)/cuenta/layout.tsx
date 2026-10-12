import Link from "next/link";
import { LayoutDashboard, LogOut, Megaphone } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { AccountTabs } from "@/components/auth/account-tabs";
import { isAdvertiser } from "@/lib/advertiser";
import { isStaff, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/labels";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/cuenta");
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-orange">{ROLE[user.role]}</p>
          <h1 className="font-display text-3xl font-extrabold">Hola, {(user.fullName ?? "").split(" ")[0] || "bienvenido"}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {isStaff(user.role) ? (
            <Link href="/admin" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-black px-5 text-sm font-semibold text-white hover:bg-brand-graphite">
              <LayoutDashboard className="size-4" /> Panel de administración
            </Link>
          ) : (
            <Link href="/panel" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-5 text-sm font-semibold text-white hover:bg-brand-orange-hover">
              <Megaphone className="size-4" /> {isAdvertiser(user.role) ? "Mi panel de anunciante" : "Publicar un aviso"}
            </Link>
          )}
          <form action={signOut}>
            <button className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-5 text-sm font-medium hover:bg-muted">
              <LogOut className="size-4" /> Salir
            </button>
          </form>
        </div>
      </div>
      <div className="mt-6 mb-8">
        <AccountTabs unread={unread} />
      </div>
      {children}
    </div>
  );
}
