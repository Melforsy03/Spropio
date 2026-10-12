// Filtros de búsqueda ⇄ URL.
// Ruta:   /{operacion}/{tipo}/{provincia?}/{canton?}
// Query:  ?precio=20000-50000&area=300-&servicios=agua,luz&vista-mar=1&orden=precio-asc&pagina=2
import type { LandUse, Operation, Topography } from "@/generated/prisma/enums";

export const OPERATION_SLUGS = { venta: "VENTA", alquiler: "ALQUILER", anticresis: "ANTICRESIS" } as const;
export type OperationUrlSlug = keyof typeof OPERATION_SLUGS;

export const OPERATION_LABEL: Record<Operation, string> = {
  VENTA: "venta",
  ALQUILER: "alquiler",
  ANTICRESIS: "anticresis",
};

export const SORTS = {
  relevancia: "Más relevantes",
  recientes: "Más recientes",
  "precio-asc": "Menor precio",
  "precio-desc": "Mayor precio",
  "m2-asc": "Menor precio por m²",
  "area-desc": "Mayor superficie",
} as const;
export type SortKey = keyof typeof SORTS;

export const LAND_USES: Record<string, { value: LandUse; label: string }> = {
  residencial: { value: "RESIDENCIAL", label: "Residencial" },
  comercial: { value: "COMERCIAL", label: "Comercial" },
  mixto: { value: "MIXTO", label: "Mixto" },
  agricola: { value: "AGRICOLA", label: "Agrícola" },
  industrial: { value: "INDUSTRIAL", label: "Industrial" },
  turistico: { value: "TURISTICO", label: "Turístico" },
};

export const TOPOGRAPHIES: Record<string, { value: Topography; label: string }> = {
  plano: { value: "PLANO", label: "Plano" },
  semiplano: { value: "SEMIPLANO", label: "Semiplano" },
  irregular: { value: "IRREGULAR", label: "Irregular" },
  pendiente: { value: "PENDIENTE", label: "En pendiente" },
};

export const SERVICES = {
  agua: "Agua potable",
  luz: "Luz eléctrica",
  alcantarillado: "Alcantarillado",
  internet: "Internet",
} as const;
export type ServiceKey = keyof typeof SERVICES;

/** Filtros booleanos: clave en la URL → etiqueta. */
export const FLAGS = {
  "vista-mar": "Vista al mar",
  cerrada: "Urbanización cerrada",
  escrituras: "Escrituras individuales",
  "credito-directo": "Crédito directo",
  biess: "Acepta BIESS",
  banco: "Acepta crédito bancario",
  verificado: "Spropio Verificado",
} as const;
export type FlagKey = keyof typeof FLAGS;

export type Range = { min?: number; max?: number };

export type SearchFilters = {
  operation: OperationUrlSlug;
  type: string;
  province?: string;
  canton?: string;
  sector?: string;
  q?: string;
  price: Range;
  area: Range;
  bedrooms?: number;
  bathrooms?: number;
  landUse: string[];
  topography: string[];
  services: ServiceKey[];
  flags: FlagKey[];
  sort: SortKey;
  view: "lista" | "mapa";
  page: number;
  /** Área visible del mapa: [oeste, sur, este, norte]. */
  bbox?: [number, number, number, number];
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function parseRange(v?: string): Range {
  if (!v) return {};
  const [a, b] = v.split("-");
  const n = (s?: string) => (s && /^\d+(\.\d+)?$/.test(s) ? Number(s) : undefined);
  return { min: n(a), max: n(b) };
}

function parseList<T extends string>(v: string | undefined, allowed: readonly T[]): T[] {
  if (!v) return [];
  return v.split(",").filter((x): x is T => (allowed as readonly string[]).includes(x));
}

const positiveInt = (v?: string) => (v && /^\d+$/.test(v) && Number(v) > 0 ? Number(v) : undefined);

export function parseFilters(
  route: { operacion: string; tipo: string; ubicacion?: string[] },
  params: RawParams,
): SearchFilters | null {
  if (!(route.operacion in OPERATION_SLUGS)) return null;
  const [province, canton, ...rest] = route.ubicacion ?? [];
  if (rest.length) return null;

  const bboxRaw = first(params.zona)?.split(",").map(Number);
  const bbox =
    bboxRaw?.length === 4 && bboxRaw.every((n) => Number.isFinite(n))
      ? (bboxRaw as [number, number, number, number])
      : undefined;

  const sort = first(params.orden);
  return {
    operation: route.operacion as OperationUrlSlug,
    type: route.tipo,
    province,
    canton,
    sector: first(params.sector),
    q: first(params.q)?.slice(0, 80),
    price: parseRange(first(params.precio)),
    area: parseRange(first(params.area)),
    bedrooms: positiveInt(first(params.hab)),
    bathrooms: positiveInt(first(params.banos)),
    landUse: parseList(first(params.uso), Object.keys(LAND_USES)),
    topography: parseList(first(params.topografia), Object.keys(TOPOGRAPHIES)),
    services: parseList(first(params.servicios), Object.keys(SERVICES) as ServiceKey[]),
    flags: (Object.keys(FLAGS) as FlagKey[]).filter((k) => first(params[k]) === "1"),
    sort: sort && sort in SORTS ? (sort as SortKey) : "relevancia",
    view: first(params.vista) === "mapa" ? "mapa" : "lista",
    page: positiveInt(first(params.pagina)) ?? 1,
    bbox,
  };
}

const rangeToString = (r: Range) =>
  r.min == null && r.max == null ? undefined : `${r.min ?? ""}-${r.max ?? ""}`;

/** Construye la URL de una búsqueda. `patch` permite cambiar filtros sueltos. */
export function filtersToUrl(f: SearchFilters, patch: Partial<SearchFilters> = {}): string {
  const next = { ...f, ...patch };
  // Cambiar cualquier filtro (salvo la página) vuelve a la página 1.
  if (!("page" in patch)) next.page = 1;
  // Cambiar la provincia descarta el cantón y el sector.
  if ("province" in patch && patch.province !== f.province) {
    next.canton = undefined;
    next.sector = undefined;
  }
  if ("canton" in patch && patch.canton !== f.canton) next.sector = undefined;

  const segments = [next.operation, next.type, next.province, next.province ? next.canton : undefined];
  const path = "/" + segments.filter(Boolean).join("/");

  const qs = new URLSearchParams();
  const set = (k: string, v?: string | number) => v !== undefined && v !== "" && qs.set(k, String(v));
  set("q", next.q);
  set("sector", next.sector);
  set("precio", rangeToString(next.price));
  set("area", rangeToString(next.area));
  set("hab", next.bedrooms);
  set("banos", next.bathrooms);
  set("uso", next.landUse.join(","));
  set("topografia", next.topography.join(","));
  set("servicios", next.services.join(","));
  for (const flag of next.flags) qs.set(flag, "1");
  if (next.sort !== "relevancia") set("orden", next.sort);
  if (next.view === "mapa") set("vista", "mapa");
  if (next.bbox) set("zona", next.bbox.map((n) => n.toFixed(4)).join(","));
  if (next.page > 1) set("pagina", next.page);

  const query = qs.toString();
  return query ? `${path}?${query}` : path;
}

/** Cantidad de filtros activos (para el botón "Filtros (3)" en móvil). */
export function activeFilterCount(f: SearchFilters) {
  return (
    Number(f.price.min != null || f.price.max != null) +
    Number(f.area.min != null || f.area.max != null) +
    Number(f.bedrooms != null) +
    Number(f.bathrooms != null) +
    f.landUse.length +
    f.topography.length +
    f.services.length +
    f.flags.length +
    Number(!!f.sector) +
    Number(!!f.q)
  );
}
