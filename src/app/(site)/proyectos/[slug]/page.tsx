import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CalendarDays, Check, Grid3x3, HardHat, MapPin, TrendingUp } from "lucide-react";
import { Masterplan } from "@/components/project/masterplan";
import { LocationMapLazy } from "@/components/property/location-map-lazy";
import { formatPlace, formatUSD } from "@/lib/format";
import { PROJECT_STATUS } from "@/lib/labels";
import { getProjectBySlug } from "@/lib/queries/projects";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProjectBySlug((await params).slug);
  if (!p) return {};
  const description = `${p.name} en ${p.sector?.name ?? p.canton.name}, ${p.province.name}. ${p.description.slice(0, 120)}`;
  return {
    title: `${p.name} — Lotes desde ${formatUSD(p.priceFrom?.toNumber() ?? 0)}`,
    description,
    alternates: { canonical: `/proyectos/${p.slug}` },
    openGraph: { title: p.name, description, images: p.coverUrl ? [p.coverUrl] : undefined },
  };
}

export default async function ProjectPage({ params }: Props) {
  const [p, settings] = await Promise.all([getProjectBySlug((await params).slug), getSettings()]);
  if (!p) notFound();

  const units = p.units.map((u) => ({
    id: u.id,
    code: u.code,
    block: u.block,
    area: u.area.toNumber(),
    frontage: u.frontage?.toNumber() ?? null,
    depth: u.depth?.toNumber() ?? null,
    price: u.price.toNumber(),
    status: u.status,
    isCorner: u.isCorner,
  }));
  const available = units.filter((u) => u.status === "DISPONIBLE");
  const priceFrom = available.length ? Math.min(...available.map((u) => u.price)) : (p.priceFrom?.toNumber() ?? 0);
  const where = formatPlace(p.sector?.name, p.canton.name, p.province.name);
  const credit =
    p.directCredit && p.maxTermMonths
      ? { minDownPct: p.minDownPaymentPct?.toNumber() ?? 0, maxMonths: p.maxTermMonths, ratePct: p.directCreditRate?.toNumber() ?? 0 }
      : undefined;

  const stats = [
    { icon: HardHat, label: "Estado", value: PROJECT_STATUS[p.status] },
    { icon: Grid3x3, label: "Lotes disponibles", value: `${available.length} de ${units.length}` },
    { icon: TrendingUp, label: "Avance de obra", value: `${p.progressPct ?? 0}%` },
    p.deliveryDate && { icon: CalendarDays, label: "Entrega", value: p.deliveryDate.toLocaleDateString("es-EC", { month: "long", year: "numeric" }) },
  ].filter(Boolean) as { icon: typeof HardHat; label: string; value: string }[];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-brand-black">
        {p.coverUrl && <Image src={p.coverUrl} alt={p.name} fill priority sizes="100vw" className="-z-10 object-cover opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-black via-brand-black/50 to-transparent" />
        <div className="mx-auto max-w-7xl px-4 pt-32 pb-14 sm:px-6 lg:px-8">
          <span className="rounded-full bg-brand-orange px-3 py-1 text-xs font-semibold text-white">{PROJECT_STATUS[p.status]}</span>
          <h1 className="mt-4 text-4xl font-bold text-white sm:text-6xl">{p.name}</h1>
          <p className="mt-3 flex items-center gap-1.5 text-white/75">
            <MapPin className="size-4 text-brand-orange" /> {where}
          </p>
          <div className="mt-8 flex flex-wrap items-end gap-8">
            <div>
              <p className="text-sm text-white/60">Lotes desde</p>
              <p className="font-display text-4xl font-extrabold text-brand-orange">{formatUSD(priceFrom)}</p>
            </div>
            {credit && (
              <p className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white backdrop-blur">
                Crédito directo: {credit.minDownPct}% de entrada y hasta {credit.maxMonths} meses
                {credit.ratePct === 0 ? " sin intereses" : ` al ${credit.ratePct}% anual`}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 rounded-2xl border border-border bg-white px-4 py-4">
              <Icon className="size-6 shrink-0 text-brand-orange" />
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="font-semibold capitalize">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <h2 className="text-2xl font-bold">Sobre el proyecto</h2>
            <p className="mt-4 leading-relaxed whitespace-pre-line text-foreground/85">{p.description}</p>
            {p.developerName && <p className="mt-4 text-sm text-muted-foreground">Desarrolla: <strong className="text-foreground">{p.developerName}</strong></p>}
          </div>
          {p.amenities.length > 0 && (
            <div className="rounded-3xl border border-border bg-white p-6">
              <h3 className="font-bold">Amenidades</h3>
              <ul className="mt-4 space-y-2">
                {p.amenities.map((a) => (
                  <li key={a.id} className="flex items-center gap-2 text-sm">
                    <Check className="size-4 text-brand-orange" /> {a.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section id="masterplan" className="scroll-mt-24">
          <h2 className="text-2xl font-bold">Masterplan interactivo</h2>
          <p className="mt-2 mb-6 text-muted-foreground">Toca un lote para ver su precio y tu cuota mensual. Los colores se actualizan en tiempo real.</p>
          <Masterplan
            units={units}
            credit={credit}
            projectName={p.name}
            contact={{
              projectId: p.id,
              publisher: {
                name: p.agency?.name ?? p.developerName ?? "Spropio",
                logoUrl: p.agency?.logoUrl,
                verified: p.agency?.verified ?? false,
                subtitle: "Promotora del proyecto",
              },
              whatsapp: p.agency?.whatsapp ?? settings.contact.whatsapp,
              phone: p.agency?.phone ?? settings.contact.phone,
            }}
          />
        </section>

        {p.latitude != null && p.longitude != null && (
          <section>
            <h2 className="mb-6 text-2xl font-bold">Ubicación</h2>
            <LocationMapLazy lat={p.latitude} lng={p.longitude} approximate={false} />
          </section>
        )}
      </div>
    </>
  );
}
