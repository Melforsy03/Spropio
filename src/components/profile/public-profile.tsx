import Image from "next/image";
import { BadgeCheck, Globe, MapPin, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/brand/social-icons";
import { PropertyCard } from "@/components/property/property-card";
import { whatsappLink } from "@/lib/contact";
import type { ListingCard } from "@/lib/queries/listings";

/** Página pública de un anunciante o inmobiliaria: cabecera con contacto y sus avisos publicados. */
export function PublicProfile({
  name,
  subtitle,
  imageUrl,
  verified,
  bio,
  phone,
  whatsapp,
  website,
  address,
  since,
  listings,
}: {
  name: string;
  subtitle: string;
  imageUrl?: string | null;
  verified: boolean;
  bio?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  website?: string | null;
  address?: string | null;
  since: Date;
  listings: ListingCard[];
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-6 rounded-3xl bg-brand-black p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/10 font-display text-4xl font-extrabold">
          {imageUrl ? <Image src={imageUrl} alt={name} fill sizes="96px" className="object-cover" /> : name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand-orange">{subtitle}</p>
          <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold">
            {name} {verified && <BadgeCheck className="size-6 shrink-0 text-brand-orange" aria-label="Verificado" />}
          </h1>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/60">
            <span>En Spropio desde {since.toLocaleDateString("es-EC", { month: "long", year: "numeric" })}</span>
            <span>
              {listings.length} {listings.length === 1 ? "aviso publicado" : "avisos publicados"}
            </span>
            {address && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" /> {address}
              </span>
            )}
          </p>
          {bio && <p className="mt-3 max-w-3xl text-sm whitespace-pre-line text-white/80">{bio}</p>}
        </div>
        <div className="flex flex-wrap gap-2 sm:flex-col">
          {whatsapp && (
            <a href={whatsappLink(whatsapp, `Hola ${name}, vi tu perfil en Spropio.`)} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-semibold">
              <WhatsAppIcon className="size-4" /> WhatsApp
            </a>
          )}
          {phone && (
            <a href={`tel:${phone}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/20 px-5 text-sm font-semibold hover:bg-white/10">
              <Phone className="size-4" /> Llamar
            </a>
          )}
          {website && (
            <a href={website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/20 px-5 text-sm font-semibold hover:bg-white/10">
              <Globe className="size-4" /> Sitio web
            </a>
          )}
        </div>
      </header>

      <h2 className="mt-10 mb-6 text-2xl font-bold">Avisos publicados</h2>
      {listings.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-white p-10 text-center text-muted-foreground">No tiene avisos publicados en este momento.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <PropertyCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
