import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PublicProfile } from "@/components/profile/public-profile";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/labels";
import { getListingCards } from "@/lib/queries/listings";

export const revalidate = 300;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getAdvertiser = cache(async (id: string) =>
  UUID.test(id)
    ? db.profile.findFirst({
        where: { id, active: true, role: { in: ["PROPIETARIO", "AGENTE", "INMOBILIARIA"] } },
        select: { id: true, fullName: true, role: true, avatarUrl: true, verified: true, bio: true, phone: true, whatsapp: true, createdAt: true },
      })
    : null,
);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const a = await getAdvertiser((await params).id);
  if (!a) return {};
  return { title: `${a.fullName ?? "Anunciante"} · Avisos`, description: `Terrenos y propiedades publicados por ${a.fullName ?? "este anunciante"} en Spropio.` };
}

export default async function AdvertiserPage({ params }: { params: Promise<{ id: string }> }) {
  const a = await getAdvertiser((await params).id);
  if (!a) notFound();
  const listings = await getListingCards({ publisherId: a.id });
  return (
    <PublicProfile
      name={a.fullName ?? "Anunciante"}
      subtitle={a.role === "PROPIETARIO" ? "Dueño directo" : ROLE[a.role]}
      imageUrl={a.avatarUrl}
      verified={a.verified}
      bio={a.bio}
      phone={a.phone}
      whatsapp={a.whatsapp ?? a.phone}
      since={a.createdAt}
      listings={listings}
    />
  );
}
