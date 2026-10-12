import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Bath,
  BedDouble,
  Car,
  Check,
  ChevronRight,
  Layers,
  MapPin,
  Maximize,
  Ruler,
  ShieldCheck,
  X,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/brand/social-icons";
import { ContactCard } from "@/components/property/contact-card";
import { CreditCalculator } from "@/components/property/credit-calculator";
import { CompareButton } from "@/components/property/compare-button";
import { ReportListing } from "@/components/property/report-listing";
import { FavoriteButton } from "@/components/property/favorite-button";
import { LocationMapLazy } from "@/components/property/location-map-lazy";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyGallery } from "@/components/property/property-gallery";
import { ShareButton } from "@/components/property/share-button";
import { ViewTracker } from "@/components/property/view-tracker";
import { whatsappLink } from "@/lib/contact";
import { getSettings } from "@/lib/settings";
import { formatArea, formatPlace, formatUSD } from "@/lib/format";
import { LAND_USE, LISTING_STATUS, OPERATION, ROAD_ACCESS, TITLE_STATUS, TOPOGRAPHY, propertyCode } from "@/lib/labels";
import { getPropertyBySlug, getSimilarListings } from "@/lib/queries/listings";
import { filtersToUrl, type SearchFilters } from "@/lib/search/filters";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPropertyBySlug((await params).slug);
  if (!p) return {};
  const where = formatPlace(p.sector?.name ?? p.canton.name, p.province.name);
  const description = `${p.type.singular} en ${OPERATION[p.operation].toLowerCase()} en ${where} por ${formatUSD(p.price.toNumber())}. ${p.description.slice(0, 120)}…`;
  return {
    title: `${p.title} — ${formatUSD(p.price.toNumber())}`,
    description,
    alternates: { canonical: `/inmueble/${p.slug}` },
    openGraph: { title: p.title, description, images: p.media[0] ? [p.media[0].url] : undefined, type: "website" },
  };
}

const num = (d: { toNumber(): number } | null) => (d == null ? undefined : d.toNumber());

function Fact({ icon: Icon, label, value }: { icon: typeof Ruler; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-muted/60 px-4 py-3">
      <Icon className="size-5 shrink-0 text-brand-orange" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border pt-8">
      <h2 className="mb-5 text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default async function PropertyPage({ params }: Props) {
  const p = await getPropertyBySlug((await params).slug);
  if (!p) notFound();
  const [similar, settings] = await Promise.all([getSimilarListings(p), getSettings()]);

  const price = p.price.toNumber();
  const landArea = num(p.landArea);
  const builtArea = num(p.builtArea);
  const frontage = num(p.frontage);
  const depth = num(p.depth);
  const pricePerM2 = num(p.pricePerM2);
  const isLand = p.type.slug === "terrenos" || p.type.slug === "quintas";
  const code = propertyCode(p.code);
  const where = formatPlace(p.sector?.name ?? p.parish?.name, p.canton.name, p.province.name);
  const available = p.status === "PUBLICADO";

  const publisherName = p.agency?.name ?? p.publisher.fullName ?? "Anunciante";
  const whatsapp = p.agency?.whatsapp ?? p.publisher.whatsapp ?? p.publisher.phone ?? settings.contact.whatsapp;
  const phone = p.agency?.phone ?? p.publisher.phone;
  const waMessage = `Hola, vi en Spropio el aviso ${code} "${p.title}" (${formatUSD(price)}) y me interesa. ¿Sigue disponible?`;

  const search: SearchFilters = {
    operation: p.operation.toLowerCase() as SearchFilters["operation"],
    type: p.type.slug,
    price: {},
    area: {},
    landUse: [],
    topography: [],
    services: [],
    flags: [],
    sort: "relevancia",
    view: "lista",
    page: 1,
  };
  const crumbs = [
    { label: `${p.type.name} en ${OPERATION[p.operation].toLowerCase()}`, href: filtersToUrl(search) },
    { label: p.province.name, href: filtersToUrl({ ...search, province: p.province.slug }) },
    { label: p.canton.name, href: filtersToUrl({ ...search, province: p.province.slug, canton: p.canton.slug }) },
  ];

  const facts = [
    landArea && { icon: Maximize, label: isLand ? "Superficie" : "Terreno", value: formatArea(landArea) },
    builtArea && { icon: Layers, label: "Construcción", value: formatArea(builtArea) },
    frontage && depth && { icon: Ruler, label: "Frente × fondo", value: `${frontage} × ${depth} m` },
    p.bedrooms != null && { icon: BedDouble, label: "Habitaciones", value: String(p.bedrooms) },
    p.bathrooms != null && { icon: Bath, label: "Baños", value: `${p.bathrooms}${p.halfBaths ? ` + ${p.halfBaths} medio` : ""}` },
    p.parking != null && { icon: Car, label: "Parqueaderos", value: String(p.parking) },
  ].filter(Boolean) as { icon: typeof Ruler; label: string; value: string }[];

  const features = [
    p.landUse && ["Uso de suelo", LAND_USE[p.landUse]],
    p.topography && ["Topografía", TOPOGRAPHY[p.topography]],
    p.roadAccess && ["Acceso vial", ROAD_ACCESS[p.roadAccess]],
    p.titleStatus && ["Documentación", TITLE_STATUS[p.titleStatus]],
    p.propertyTaxPaid != null && ["Impuesto predial", p.propertyTaxPaid ? "Al día" : "Pendiente"],
    p.distanceToBeach != null && ["Distancia a la playa", p.distanceToBeach === 0 ? "Frente al mar" : `${p.distanceToBeach.toLocaleString("es-EC")} m`],
    p.seaView && ["Vista", "Al mar"],
    p.mountainView && ["Vista", "A las montañas"],
    p.gatedCommunity != null && ["Urbanización cerrada", p.gatedCommunity ? "Sí" : "No"],
    p.yearBuilt && ["Año de construcción", String(p.yearBuilt)],
    p.hoaFee && ["Alícuota mensual", formatUSD(p.hoaFee.toNumber())],
  ].filter(Boolean) as [string, string][];

  // Campos específicos del tipo (definidos en PropertyType.attributeSchema).
  const schema = (p.type.attributeSchema as { fields?: { key: string; label: string; type: string }[] } | null)?.fields ?? [];
  const attrs = (p.attributes ?? {}) as Record<string, unknown>;
  for (const f of schema) {
    const v = attrs[f.key];
    if (v === undefined || v === null || v === "" || v === false) continue;
    features.push([f.label, v === true ? "Sí" : String(v)]);
  }

  const services = [
    ["Agua potable", p.hasWater],
    ["Luz eléctrica", p.hasElectricity],
    ["Alcantarillado", p.hasSewer],
    ["Internet", p.hasInternet],
  ].filter(([, v]) => v !== null) as [string, boolean][];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    description: p.description,
    url: `https://spropio.com/inmueble/${p.slug}`,
    image: p.media.map((m) => (m.url.startsWith("http") ? m.url : `https://spropio.com${m.url.startsWith("/") ? m.url : `/${m.url}`}`)),
    datePosted: p.publishedAt?.toISOString(),
    offers: { "@type": "Offer", price, priceCurrency: "USD", availability: available ? "https://schema.org/InStock" : "https://schema.org/SoldOut" },
    address: { "@type": "PostalAddress", addressLocality: p.canton.name, addressRegion: p.province.name, addressCountry: "EC" },
    ...(p.latitude && p.longitude ? { geo: { "@type": "GeoCoordinates", latitude: p.latitude, longitude: p.longitude } } : {}),
  };

  return (
    <>
      <ViewTracker propertyId={p.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <div className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-16">
        <nav aria-label="Migas de pan" className="mb-5 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-brand-orange">Inicio</Link>
          {crumbs.map((c) => (
            <span key={c.href} className="flex items-center gap-1">
              <ChevronRight className="size-3.5" />
              <Link href={c.href} className="hover:text-brand-orange">{c.label}</Link>
            </span>
          ))}
        </nav>

        <PropertyGallery photos={p.media.filter((m) => m.type === "FOTO")} title={p.title} />

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-8">
            <header>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-brand-black px-3 py-1 text-white">{p.type.singular}</span>
                <span className="rounded-full bg-muted px-3 py-1">{OPERATION[p.operation]}</span>
                {p.verified && (
                  <span className="flex items-center gap-1 rounded-full bg-brand-orange-soft px-3 py-1 text-brand-orange">
                    <BadgeCheck className="size-3.5" /> Spropio Verificado
                  </span>
                )}
                {!available && <span className="rounded-full bg-destructive px-3 py-1 text-white">{LISTING_STATUS[p.status]}</span>}
                <span className="text-muted-foreground">Código {code}</span>
              </div>
              <h1 className="mt-4 text-3xl leading-tight font-bold text-brand-black sm:text-4xl">{p.title}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-4 text-brand-orange" />
                {where}
              </p>
              <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-display text-4xl font-extrabold text-brand-orange">{formatUSD(price)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {pricePerM2 && <>{formatUSD(pricePerM2)}/m² · </>}
                    {p.priceNegotiable ? "Precio negociable" : "Precio fijo"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <FavoriteButton propertyId={p.id} withLabel />
                  <CompareButton propertyId={p.id} withLabel />
                  <ShareButton title={p.title} />
                </div>
              </div>
            </header>

            {facts.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {facts.map((f) => (
                  <Fact key={f.label} {...f} />
                ))}
              </div>
            )}

            <Section title="Descripción">
              <p className="leading-relaxed whitespace-pre-line text-foreground/85">{p.description}</p>
            </Section>

            {features.length > 0 && (
              <Section title={isLand ? "Características del terreno" : "Características"}>
                <dl className="grid gap-x-8 sm:grid-cols-2">
                  {features.map(([label, value], i) => (
                    <div key={`${label}-${i}`} className="flex justify-between gap-4 border-b border-border py-3 text-sm">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="text-right font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
              </Section>
            )}

            {services.length > 0 && (
              <Section title="Servicios básicos">
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {services.map(([label, has]) => (
                    <li key={label} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${has ? "border-border" : "border-dashed border-border text-muted-foreground line-through"}`}>
                      {has ? <Check className="size-4 text-brand-orange" /> : <X className="size-4" />}
                      {label}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {p.amenities.length > 0 && (
              <Section title="Amenidades">
                <ul className="flex flex-wrap gap-2">
                  {p.amenities.map((a) => (
                    <li key={a.id} className="rounded-full bg-muted px-4 py-2 text-sm">{a.name}</li>
                  ))}
                </ul>
              </Section>
            )}

            <section id="financiamiento" className="scroll-mt-24 border-t border-border pt-8">
              <CreditCalculator
                price={price}
                direct={
                  p.directCredit && p.maxTermMonths
                    ? { minDownPct: num(p.minDownPaymentPct) ?? 0, maxMonths: p.maxTermMonths, ratePct: num(p.directCreditRate) ?? 0 }
                    : undefined
                }
                acceptsBank={p.acceptsBankCredit}
                acceptsBiess={p.acceptsBiess}
                rates={{ bank: settings.credit.bankRate, biess: settings.credit.biessRate }}
              />
            </section>

            {p.latitude != null && p.longitude != null && (
              <Section title="Ubicación">
                <LocationMapLazy lat={p.latitude} lng={p.longitude} approximate={p.locationPrecision === "APROXIMADA"} />
                <p className="mt-3 text-sm text-muted-foreground">
                  {p.address ? `${p.address} · ` : ""}
                  {where}
                  {p.locationPrecision === "APROXIMADA" && " · Ubicación aproximada: la dirección exacta te la da el anunciante."}
                </p>
              </Section>
            )}

            <section className="flex flex-col gap-4 rounded-3xl bg-brand-black p-6 text-white sm:flex-row sm:items-center">
              <ShieldCheck className="size-10 shrink-0 text-brand-orange" />
              <div>
                <h2 className="font-bold">{p.verified ? "Documentos revisados por Spropio" : "Compra con seguridad"}</h2>
                <p className="mt-1 text-sm text-white/65">
                  {p.verified
                    ? "Revisamos la escritura, el certificado de gravámenes y el pago del predio de este inmueble."
                    : "Antes de pagar, pide la escritura y el certificado de gravámenes del Registro de la Propiedad. Nunca entregues dinero sin visitar el inmueble."}
                </p>
              </div>
            </section>
            {available && (
              <div className="-mt-4 flex justify-end">
                <ReportListing propertyId={p.id} />
              </div>
            )}
          </div>

          <aside id="contacto-movil" className="scroll-mt-24">
            <ContactCard
              className="lg:sticky lg:top-24"
              propertyId={p.id}
              publisher={{
                name: publisherName,
                logoUrl: p.agency?.logoUrl ?? p.publisher.avatarUrl,
                verified: p.agency?.verified ?? p.publisher.verified,
                subtitle: p.agency ? "Inmobiliaria" : p.publisher.role === "PROPIETARIO" ? "Dueño directo" : p.publisher.role === "AGENTE" ? "Agente inmobiliario" : "Spropio",
                href: p.agency ? `/inmobiliaria/${p.agency.slug}` : `/anunciante/${p.publisher.id}`,
              }}
              whatsapp={whatsapp}
              phone={phone}
              whatsappMessage={waMessage}
              defaultMessage={`Hola, me interesa "${p.title}" (${code}). ¿Podrían darme más información?`}
            />
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-bold">Propiedades similares</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((l) => (
                <PropertyCard key={l.id} listing={l} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Barra de contacto fija en móvil */}
      <div id="barra-contacto" className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-white/95 p-3 backdrop-blur lg:hidden">
        <a
          href={whatsappLink(whatsapp, waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] font-semibold text-white"
        >
          <WhatsAppIcon className="size-5" /> WhatsApp
        </a>
        <a href="#contacto-movil" className="flex h-12 flex-1 items-center justify-center rounded-full bg-brand-orange font-semibold text-white">
          Contactar
        </a>
      </div>
    </>
  );
}
