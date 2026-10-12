import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Heart, KeyRound, LayoutDashboard, LogOut, Megaphone } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { NewPasswordForm } from "@/components/auth/reset-forms";
import { ProfileForm } from "@/components/auth/profile-form";
import { isAdvertiser } from "@/lib/advertiser";
import { isStaff, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/labels";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

const SOON = [
  { icon: Heart, title: "Favoritos", text: "Tus inmuebles guardados en todos tus dispositivos." },
  { icon: Bell, title: "Alertas", text: "Avisos nuevos que coinciden con tus búsquedas." },
];

export default async function AccountPage() {
  const user = await requireUser("/cuenta");
  const profile = await db.profile.findUniqueOrThrow({ where: { id: user.id }, select: { fullName: true, phone: true, email: true, marketingConsent: true, createdAt: true } });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-orange">{ROLE[user.role]}</p>
          <h1 className="font-display text-3xl font-extrabold">Hola, {(profile.fullName ?? "").split(" ")[0] || "bienvenido"}</h1>
        </div>
        <div className="flex gap-2">
          {isStaff(user.role) && (
            <Link href="/admin" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-black px-5 text-sm font-semibold text-white hover:bg-brand-graphite">
              <LayoutDashboard className="size-4" /> Panel de administración
            </Link>
          )}
          <form action={signOut}>
            <button className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-5 text-sm font-medium hover:bg-muted">
              <LogOut className="size-4" /> Salir
            </button>
          </form>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link href="/panel" className="rounded-2xl border border-brand-orange bg-brand-orange-soft p-5 transition hover:shadow-md">
          <Megaphone className="size-5 text-brand-orange" />
          <p className="mt-3 font-semibold">{isAdvertiser(user.role) ? "Mi panel de anunciante" : "Publicar un aviso"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdvertiser(user.role) ? "Tus avisos, consultas y estadísticas." : "Vende o alquila tu propiedad. El primer aviso es gratis."}
          </p>
        </Link>
        {SOON.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-border bg-white p-5">
            <Icon className="size-5 text-brand-orange" />
            <p className="mt-3 font-semibold">
              {title} <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Próximamente</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <section className="rounded-2xl border border-border bg-white p-6">
          <h2 className="mb-5 font-semibold">Tus datos</h2>
          <ProfileForm profile={profile} />
        </section>
        <section className="rounded-2xl border border-border bg-white p-6">
          <h2 className="mb-5 flex items-center gap-2 font-semibold">
            <KeyRound className="size-4 text-brand-orange" /> Cambiar contraseña
          </h2>
          <NewPasswordForm redirectTo="/cuenta" />
        </section>
      </div>
    </div>
  );
}
