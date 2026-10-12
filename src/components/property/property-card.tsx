import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Bath, BedDouble, MapPin, Ruler } from "lucide-react";
import { CompareButton } from "@/components/property/compare-button";
import { FavoriteButton } from "@/components/property/favorite-button";
import { provinceName } from "@/lib/ecuador";
import { formatArea, formatPlace, formatUSD, monthlyPayment } from "@/lib/format";
import type { ListingCard } from "@/lib/queries/listings";
import { PROPERTY_TYPES } from "@/lib/property-types";

export function PropertyCard({ listing }: { listing: ListingCard }) {
  const typeLabel = PROPERTY_TYPES.find((t) => t.slug === listing.type)?.singular;
  // En favoritos o el comparador un aviso puede haberse vendido o despublicado.
  const status = listing.status ?? "PUBLICADO";
  const reachable = ["PUBLICADO", "RESERVADO", "VENDIDO", "ALQUILADO"].includes(status);
  const href = `/inmueble/${listing.slug}`;
  const overlay = status === "PUBLICADO" ? null : status === "RESERVADO" ? "Reservado" : status === "VENDIDO" ? "Vendido" : status === "ALQUILADO" ? "Alquilado" : "Ya no disponible";
  const credit = listing.directCredit;
  const quota = credit
    ? monthlyPayment(listing.price * (1 - credit.downPayment), credit.annualRate, credit.months)
    : null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={listing.image}
          alt={listing.title}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0" />

        <div className="absolute top-3 right-14 left-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-brand-black/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
            {typeLabel}
          </span>
          {listing.verified && (
            <span className="flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-brand-black">
              <BadgeCheck className="size-3.5 text-brand-orange" />
              Verificado
            </span>
          )}
        </div>

        {overlay && (
          <div className="absolute inset-0 grid place-items-center bg-black/55">
            <span className="rounded-full bg-white px-4 py-1.5 text-sm font-bold text-brand-black">{overlay}</span>
          </div>
        )}

        <FavoriteButton propertyId={listing.id} className="absolute top-3 right-3" />
        <CompareButton propertyId={listing.id} className="absolute top-14 right-3" />

        <div className="absolute bottom-3 left-3">
          <span className="rounded-lg bg-brand-orange px-3 py-1.5 font-display text-lg font-bold text-white shadow-lg">
            {formatUSD(listing.price)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="line-clamp-2 text-base leading-snug font-semibold text-foreground">
          <Link href={href} className={reachable ? "after:absolute after:inset-0" : "pointer-events-none"} aria-disabled={!reachable || undefined}>
            {listing.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0 text-brand-orange" />
          {formatPlace(listing.sector, listing.canton, provinceName(listing.province))}
        </p>

        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground/80">
          <li className="flex items-center gap-1.5">
            <Ruler className="size-4 text-muted-foreground" />
            {formatArea(listing.landArea)}
          </li>
          {listing.bedrooms != null && (
            <li className="flex items-center gap-1.5">
              <BedDouble className="size-4 text-muted-foreground" />
              {listing.bedrooms} hab.
            </li>
          )}
          {listing.bathrooms != null && (
            <li className="flex items-center gap-1.5">
              <Bath className="size-4 text-muted-foreground" />
              {listing.bathrooms} baños
            </li>
          )}
          <li className="text-muted-foreground">{formatUSD(listing.pricePerM2 ?? listing.price / listing.landArea)}/m²</li>
        </ul>

        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          {listing.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground/70">
              {tag}
            </span>
          ))}
        </div>

        {quota != null && credit && (
          <p className="rounded-xl bg-brand-orange-soft px-3 py-2 text-sm text-foreground/80">
            Crédito directo: <strong className="text-brand-orange">{formatUSD(quota)}/mes</strong>{" "}
            <span className="text-muted-foreground">
              · {Math.round(credit.downPayment * 100)}% entrada, {credit.months} meses
            </span>
          </p>
        )}
      </div>
    </article>
  );
}
