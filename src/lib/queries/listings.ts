import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { ListingStatus, Operation } from "@/generated/prisma/enums";
import type { OperationSlug, PropertyTypeSlug } from "@/lib/property-types";
import { LAND_USES, TOPOGRAPHIES, type SearchFilters, type SortKey } from "@/lib/search/filters";

/** Datos que necesita una tarjeta de propiedad (listados, destacados, similares). */
export type ListingCard = {
  id: string;
  code: number;
  slug: string;
  title: string;
  type: PropertyTypeSlug;
  operation: OperationSlug;
  price: number;
  landArea: number;
  builtArea?: number;
  pricePerM2?: number;
  bedrooms?: number;
  bathrooms?: number;
  province: string;
  canton: string;
  sector: string;
  image: string;
  verified: boolean;
  /** Crédito directo del vendedor: entrada (0–1), plazo en meses y tasa anual (0–1). */
  directCredit?: { downPayment: number; months: number; annualRate: number };
  tags: string[];
  /** Solo se informa cuando la tarjeta puede no estar publicada (favoritos, comparador). */
  status?: ListingStatus;
};

const cardInclude = {
  type: { select: { slug: true } },
  province: { select: { slug: true } },
  canton: { select: { name: true } },
  parish: { select: { name: true } },
  sector: { select: { name: true } },
  media: { where: { type: "FOTO" }, orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } },
} satisfies Prisma.PropertyInclude;

type CardRow = Prisma.PropertyGetPayload<{ include: typeof cardInclude }>;

const num = (d: Prisma.Decimal | null | undefined) => (d == null ? undefined : d.toNumber());

function tagsFor(p: CardRow): string[] {
  const tags: string[] = [];
  if (p.distanceToBeach === 0) tags.push("Frente al mar");
  else if (p.seaView) tags.push("Vista al mar");
  if (p.gatedCommunity) tags.push("Urbanización cerrada");
  if (p.topography === "PLANO") tags.push("Plano");
  if (p.landUse === "TURISTICO") tags.push("Uso turístico");
  if (p.titleStatus === "ESCRITURA_INDIVIDUAL") tags.push("Escrituras individuales");
  if (p.acceptsBiess) tags.push("Acepta BIESS");
  return tags.slice(0, 3);
}

function toCard(p: CardRow): ListingCard {
  const landArea = num(p.landArea) ?? num(p.builtArea) ?? 0;
  return {
    id: p.id,
    code: p.code,
    slug: p.slug,
    title: p.title,
    type: p.type.slug as PropertyTypeSlug,
    operation: p.operation.toLowerCase() as OperationSlug,
    price: p.price.toNumber(),
    landArea,
    builtArea: num(p.builtArea),
    pricePerM2: num(p.pricePerM2),
    bedrooms: p.bedrooms ?? undefined,
    bathrooms: p.bathrooms ?? undefined,
    province: p.province.slug,
    canton: p.canton.name,
    sector: p.sector?.name ?? p.parish?.name ?? p.canton.name,
    image: p.media[0]?.url ?? "/brand/spropio-isotipo.svg",
    verified: p.verified,
    directCredit:
      p.directCredit && p.maxTermMonths
        ? {
            downPayment: (num(p.minDownPaymentPct) ?? 0) / 100,
            months: p.maxTermMonths,
            annualRate: (num(p.directCreditRate) ?? 0) / 100,
          }
        : undefined,
    tags: tagsFor(p),
  };
}

/** Tarjetas en el orden de `ids`, en cualquier estado (favoritos y vistos pueden haberse vendido o pausado). */
export async function getCardsByIds(ids: string[]): Promise<ListingCard[]> {
  if (!ids.length) return [];
  const rows = await db.property.findMany({ where: { id: { in: ids } }, include: cardInclude });
  const byId = new Map<string, ListingCard>(rows.map((r) => [r.id, { ...toCard(r), status: r.status }]));
  return ids.map((id) => byId.get(id)).filter((c): c is ListingCard => !!c);
}

/** Tarjetas de avisos visibles con un filtro libre (perfil del anunciante, inmobiliaria…). */
export async function getListingCards(where: Prisma.PropertyWhereInput, take = 24): Promise<ListingCard[]> {
  const rows = await db.property.findMany({
    where: { ...where, status: "PUBLICADO" },
    orderBy: [{ featuredLevel: "desc" }, { publishedAt: "desc" }],
    take,
    include: cardInclude,
  });
  return rows.map(toCard);
}

export async function getFeaturedListings(limit = 6): Promise<ListingCard[]> {
  const rows = await db.property.findMany({
    where: {
      status: "PUBLICADO",
      featuredLevel: { not: "NINGUNO" },
      OR: [{ featuredUntil: null }, { featuredUntil: { gt: new Date() } }],
    },
    orderBy: [{ pinnedHome: "desc" }, { featuredLevel: "desc" }, { publishedAt: "desc" }],
    take: limit,
    include: cardInclude,
  });
  return rows.map(toCard);
}

// ───────────────────────────── Búsqueda ─────────────────────────────

export const PAGE_SIZE = 12;

export type SearchContext = {
  operation: Operation;
  typeId: number;
  typeSlug: string;
  provinceId?: number;
  cantonId?: number;
  sectorId?: number;
};

const AREA_BY_LAND = new Set(["terrenos", "quintas"]);

export function buildWhere(f: SearchFilters, ctx: SearchContext): Prisma.PropertyWhereInput {
  const and: Prisma.PropertyWhereInput[] = [];
  const range = (r: { min?: number; max?: number }) =>
    r.min == null && r.max == null ? undefined : { gte: r.min, lte: r.max };

  const area = range(f.area);
  if (area) and.push(AREA_BY_LAND.has(ctx.typeSlug) ? { landArea: area } : { builtArea: area });

  if (f.q) {
    and.push({
      OR: [
        { title: { contains: f.q, mode: "insensitive" } },
        { description: { contains: f.q, mode: "insensitive" } },
        { address: { contains: f.q, mode: "insensitive" } },
      ],
    });
  }

  if (f.bbox) {
    const [w, s, e, n] = f.bbox;
    and.push({ latitude: { gte: s, lte: n }, longitude: { gte: w, lte: e } });
  }

  const flags = new Set(f.flags);
  const services = new Set(f.services);

  return {
    status: "PUBLICADO",
    operation: ctx.operation,
    typeId: ctx.typeId,
    provinceId: ctx.provinceId,
    cantonId: ctx.cantonId,
    sectorId: ctx.sectorId,
    price: range(f.price),
    bedrooms: f.bedrooms ? { gte: f.bedrooms } : undefined,
    bathrooms: f.bathrooms ? { gte: f.bathrooms } : undefined,
    landUse: f.landUse.length ? { in: f.landUse.map((k) => LAND_USES[k].value) } : undefined,
    topography: f.topography.length ? { in: f.topography.map((k) => TOPOGRAPHIES[k].value) } : undefined,
    hasWater: services.has("agua") || undefined,
    hasElectricity: services.has("luz") || undefined,
    hasSewer: services.has("alcantarillado") || undefined,
    hasInternet: services.has("internet") || undefined,
    seaView: flags.has("vista-mar") || undefined,
    gatedCommunity: flags.has("cerrada") || undefined,
    titleStatus: flags.has("escrituras") ? "ESCRITURA_INDIVIDUAL" : undefined,
    directCredit: flags.has("credito-directo") || undefined,
    acceptsBiess: flags.has("biess") || undefined,
    acceptsBankCredit: flags.has("banco") || undefined,
    verified: flags.has("verificado") || undefined,
    AND: and.length ? and : undefined,
  };
}

const ORDER_BY: Record<SortKey, Prisma.PropertyOrderByWithRelationInput[]> = {
  relevancia: [{ featuredLevel: "desc" }, { verified: "desc" }, { publishedAt: "desc" }],
  recientes: [{ publishedAt: "desc" }],
  "precio-asc": [{ price: "asc" }],
  "precio-desc": [{ price: "desc" }],
  "m2-asc": [{ pricePerM2: { sort: "asc", nulls: "last" } }],
  "area-desc": [{ landArea: { sort: "desc", nulls: "last" } }],
};

export type MapPoint = {
  id: string;
  slug: string;
  title: string;
  price: number;
  lat: number;
  lng: number;
  image: string;
};

export async function searchListings(f: SearchFilters, ctx: SearchContext) {
  const where = buildWhere(f, ctx);
  const [total, rows] = await Promise.all([
    db.property.count({ where }),
    db.property.findMany({
      where,
      orderBy: [...ORDER_BY[f.sort], { id: "asc" }],
      skip: (f.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: cardInclude,
    }),
  ]);
  return { total, items: rows.map(toCard), pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Puntos para el mapa (sin paginar; tope de 500). Ignora el recorte por zona para poder alejar el mapa. */
export async function searchMapPoints(f: SearchFilters, ctx: SearchContext): Promise<MapPoint[]> {
  const rows = await db.property.findMany({
    where: { ...buildWhere({ ...f, bbox: undefined }, ctx), latitude: { not: null }, longitude: { not: null } },
    take: 500,
    select: {
      id: true,
      slug: true,
      title: true,
      price: true,
      latitude: true,
      longitude: true,
      media: { where: { type: "FOTO" }, orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    price: r.price.toNumber(),
    lat: r.latitude!,
    lng: r.longitude!,
    image: r.media[0]?.url ?? "/brand/spropio-isotipo.svg",
  }));
}

// ───────────────────────────── Ficha ─────────────────────────────

const VISIBLE_STATUSES = ["PUBLICADO", "RESERVADO", "VENDIDO", "ALQUILADO"] as const;

export async function getPropertyBySlug(slug: string) {
  return db.property.findFirst({
    where: { slug, status: { in: [...VISIBLE_STATUSES] } },
    include: {
      type: true,
      province: { select: { id: true, slug: true, name: true } },
      canton: { select: { id: true, slug: true, name: true } },
      parish: { select: { name: true } },
      sector: { select: { slug: true, name: true } },
      media: { orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }] },
      amenities: { orderBy: { name: "asc" } },
      publisher: { select: { id: true, fullName: true, phone: true, whatsapp: true, avatarUrl: true, verified: true, role: true } },
      agency: { select: { name: true, slug: true, logoUrl: true, phone: true, whatsapp: true, verified: true } },
      project: { select: { slug: true, name: true } },
    },
  });
}

export type PropertyDetail = NonNullable<Awaited<ReturnType<typeof getPropertyBySlug>>>;

export async function getSimilarListings(p: PropertyDetail, limit = 3): Promise<ListingCard[]> {
  const base = { status: "PUBLICADO" as const, typeId: p.typeId, operation: p.operation };
  // Prioridad: mismo cantón → misma provincia → resto del país.
  const tiers = [{ cantonId: p.cantonId }, { provinceId: p.provinceId }, {}];
  const found: CardRow[] = [];
  for (const tier of tiers) {
    if (found.length >= limit) break;
    const rows = await db.property.findMany({
      where: { ...base, ...tier, id: { notIn: [p.id, ...found.map((r) => r.id)] } },
      orderBy: [{ featuredLevel: "desc" }, { publishedAt: "desc" }],
      take: limit - found.length,
      include: cardInclude,
    });
    found.push(...rows);
  }
  return found.map(toCard);
}
