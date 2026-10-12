import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { SearchResults } from "@/components/search/search-results";
import { searchListings, searchMapPoints } from "@/lib/queries/listings";
import { countByZone, getCantons, getPropertyType, getSectors, resolveLocation } from "@/lib/queries/locations";
import { OPERATION_LABEL, OPERATION_SLUGS, filtersToUrl, parseFilters } from "@/lib/search/filters";

type Props = {
  params: Promise<{ operacion: string; tipo: string; ubicacion?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function load(props: Props) {
  const [route, query] = await Promise.all([props.params, props.searchParams]);
  const filters = parseFilters(route, query);
  if (!filters) return null;
  const [type, location] = await Promise.all([
    getPropertyType(filters.type),
    resolveLocation(filters.province, filters.canton, filters.sector),
  ]);
  if (!type || !location) return null;
  if (filters.sector && !location.sector) filters.sector = undefined;

  const operation = OPERATION_SLUGS[filters.operation];
  const where = location.canton
    ? `${location.canton.name}, ${location.province!.name}`
    : (location.province?.name ?? "Ecuador");
  const title = `${type.name} en ${OPERATION_LABEL[operation]} en ${location.sector ? `${location.sector.name}, ` : ""}${where}`;
  return { filters, type, location, operation, title };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const data = await load(props);
  if (!data) return {};
  const { filters, title, type } = data;
  const canonical = filtersToUrl({ ...filters, page: 1, sort: "relevancia", view: "lista", bbox: undefined, q: undefined }, { page: 1 }).split("?")[0];
  return {
    title,
    description: `Encuentra ${type.name.toLowerCase()} en ${OPERATION_LABEL[data.operation]} ${data.location.province ? `en ${data.location.canton?.name ?? data.location.province.name}` : "en todo el Ecuador"}: precios, fotos, ubicación y financiamiento directo en Spropio.`,
    alternates: { canonical },
  };
}

export default async function SearchPage(props: Props) {
  const data = await load(props);
  if (!data) notFound();
  const { filters, type, location, operation, title } = data;

  const ctx = {
    operation,
    typeId: type.id,
    typeSlug: type.slug,
    provinceId: location.province?.id,
    cantonId: location.canton?.id,
    sectorId: location.sector?.id,
  };

  const [result, mapPoints, cantons, sectors, zones] = await Promise.all([
    searchListings(filters, ctx),
    filters.view === "mapa" ? searchMapPoints(filters, ctx) : Promise.resolve(null),
    location.province ? getCantons(location.province.id) : Promise.resolve([]),
    location.canton ? getSectors(location.canton.id) : Promise.resolve([]),
    location.canton ? Promise.resolve([]) : countByZone({ operation, typeId: type.id, provinceId: location.province?.id }),
  ]);

  const base = { ...filters, province: undefined, canton: undefined, sector: undefined };
  const crumbs = [
    { label: "Inicio", href: "/" },
    { label: `${type.name} en ${OPERATION_LABEL[operation]}`, href: filtersToUrl(base) },
    location.province && { label: location.province.name, href: filtersToUrl({ ...base, province: location.province.slug }) },
    location.canton && {
      label: location.canton.name,
      href: filtersToUrl({ ...base, province: location.province!.slug, canton: location.canton.slug }),
    },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Migas de pan" className="mb-3 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        {crumbs.map((c, i) => (
          <span key={c.href} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5" />}
            {i === crumbs.length - 1 ? (
              <span className="text-foreground">{c.label}</span>
            ) : (
              <Link href={c.href} className="hover:text-brand-orange">
                {c.label}
              </Link>
            )}
          </span>
        ))}
      </nav>

      <h1 className="text-2xl font-bold text-brand-black sm:text-3xl">{title}</h1>

      {zones.length > 0 && (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {zones.slice(0, 12).map((z) => (
            <Link
              key={z.slug}
              href={filtersToUrl(
                location.province ? { ...filters, canton: z.slug } : { ...filters, province: z.slug },
                location.province ? { canton: z.slug } : { province: z.slug },
              )}
              className="shrink-0 rounded-full border border-border bg-white px-4 py-1.5 text-sm transition hover:border-brand-orange hover:text-brand-orange"
            >
              {z.name} <span className="text-muted-foreground">({z.count})</span>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8">
        <SearchResults
          filters={filters}
          cantons={cantons}
          sectors={sectors}
          isLand={type.slug === "terrenos" || type.slug === "quintas"}
          items={result.items}
          total={result.total}
          page={filters.page}
          pages={result.pages}
          mapPoints={mapPoints}
        />
      </div>
    </div>
  );
}
