import "server-only";
import { getPropertyType, resolveLocation } from "@/lib/queries/locations";
import type { SearchContext } from "@/lib/queries/listings";
import { OPERATION_LABEL, OPERATION_SLUGS, parseFilters } from "@/lib/search/filters";

type Route = { operacion: string; tipo: string; ubicacion?: string[] };
type Query = Record<string, string | string[] | undefined>;

/**
 * Traduce una búsqueda (ruta + query) a filtros, contexto con ids y título legible.
 * Devuelve null si la ruta no es válida (→ 404). Lo usan la página de resultados y las alertas.
 */
export async function resolveSearch(route: Route, query: Query) {
  const filters = parseFilters(route, query);
  if (!filters) return null;
  const [type, location] = await Promise.all([getPropertyType(filters.type), resolveLocation(filters.province, filters.canton, filters.sector)]);
  if (!type || !location) return null;
  if (filters.sector && !location.sector) filters.sector = undefined;

  const operation = OPERATION_SLUGS[filters.operation];
  const where = location.canton ? `${location.canton.name}, ${location.province!.name}` : (location.province?.name ?? "Ecuador");
  const title = `${type.name} en ${OPERATION_LABEL[operation]} en ${location.sector ? `${location.sector.name}, ` : ""}${where}`;
  const ctx: SearchContext = {
    operation,
    typeId: type.id,
    typeSlug: type.slug,
    provinceId: location.province?.id,
    cantonId: location.canton?.id,
    sectorId: location.sector?.id,
  };
  return { filters, type, location, operation, title, ctx };
}

/** Separa una URL de búsqueda guardada ("/venta/terrenos/manabi?precio=…") en ruta y query. */
export function splitSearchUrl(url: string): { route: Route; query: Query } | null {
  let u: URL;
  try {
    u = new URL(url, "https://spropio.com");
  } catch {
    return null;
  }
  const [operacion, tipo, ...ubicacion] = u.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (!operacion || !tipo) return null;
  const query: Query = {};
  u.searchParams.forEach((v, k) => (query[k] = v));
  return { route: { operacion, tipo, ubicacion }, query };
}
