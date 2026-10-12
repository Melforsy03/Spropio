import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Heart, KeyRound, MessageSquare } from "lucide-react";
import { NewPasswordForm } from "@/components/auth/reset-forms";
import { ProfileForm } from "@/components/auth/profile-form";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/cuenta");
  const [profile, favorites, alerts, leads] = await Promise.all([
    db.profile.findUniqueOrThrow({ where: { id: user.id }, select: { fullName: true, phone: true, email: true, marketingConsent: true } }),
    db.favorite.count({ where: { userId: user.id } }),
    db.savedSearch.count({ where: { userId: user.id } }),
    db.lead.count({ where: { OR: [{ userId: user.id }, { email: { equals: user.email, mode: "insensitive" } }] } }),
  ]);
  const cards = [
    { href: "/cuenta/favoritos", icon: Heart, label: "Favoritos", value: favorites },
    { href: "/cuenta/alertas", icon: Bell, label: "Alertas", value: alerts },
    { href: "/cuenta/consultas", icon: MessageSquare, label: "Consultas enviadas", value: leads },
  ];

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map(({ href, icon: Icon, label, value }) => (
          <Link key={href} href={href} className="flex items-center gap-4 rounded-2xl border border-border bg-white p-5 transition hover:border-foreground/25">
            <span className="grid size-11 place-items-center rounded-xl bg-brand-orange-soft">
              <Icon className="size-5 text-brand-orange" />
            </span>
            <span>
              <span className="block text-2xl font-semibold tabular-nums">{value}</span>
              <span className="text-sm text-muted-foreground">{label}</span>
            </span>
          </Link>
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
    </>
  );
}
