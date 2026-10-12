import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PublicProfile } from "@/components/profile/public-profile";
import { db } from "@/lib/db";
import { getListingCards } from "@/lib/queries/listings";

export const revalidate = 300;

const getAgency = cache(async (slug: string) => db.agency.findFirst({ where: { slug, active: true } }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await getAgency((await params).slug);
  if (!a) return {};
  return { title: `${a.name} · Inmobiliaria`, description: a.description?.slice(0, 160) ?? `Propiedades de ${a.name} en Spropio.` };
}

export default async function AgencyPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getAgency((await params).slug);
  if (!a) notFound();
  const listings = await getListingCards({ agencyId: a.id }, 48);
  return (
    <PublicProfile
      name={a.name}
      subtitle="Inmobiliaria"
      imageUrl={a.logoUrl}
      verified={a.verified}
      bio={a.description}
      phone={a.phone}
      whatsapp={a.whatsapp ?? a.phone}
      website={a.website}
      address={a.address}
      since={a.createdAt}
      listings={listings}
    />
  );
}
