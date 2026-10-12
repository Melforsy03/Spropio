import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import type { Operation } from "@/generated/prisma/enums";

export type ResolvedLocation = {
  province?: { id: number; slug: string; name: string };
  canton?: { id: number; slug: string; name: string };
  sector?: { id: number; slug: string; name: string };
};

/** Traduce los slugs de la URL a registros. Devuelve null si alguno no existe (→ 404). */
export const resolveLocation = cache(
  async (provinceSlug?: string, cantonSlug?: string, sectorSlug?: string): Promise<ResolvedLocation | null> => {
    if (!provinceSlug) return {};
    const province = await db.province.findUnique({
      where: { slug: provinceSlug },
      select: { id: true, slug: true, name: true },
    });
    if (!province) return null;
    if (!cantonSlug) return { province };

    const canton = await db.canton.findUnique({
      where: { provinceId_slug: { provinceId: province.id, slug: cantonSlug } },
      select: { id: true, slug: true, name: true },
    });
    if (!canton) return null;
    if (!sectorSlug) return { province, canton };

    const sector = await db.sector.findUnique({
      where: { cantonId_slug: { cantonId: canton.id, slug: sectorSlug } },
      select: { id: true, slug: true, name: true },
    });
    // Un sector inválido en la query no rompe la página: simplemente se ignora.
    return { province, canton, sector: sector ?? undefined };
  },
);

export const getCantons = cache(async (provinceId: number) =>
  db.canton.findMany({ where: { provinceId }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
);

export const getSectors = cache(async (cantonId: number) =>
  db.sector.findMany({ where: { cantonId }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
);

export const getPropertyType = cache(async (slug: string) =>
  db.propertyType.findFirst({ where: { slug, enabled: true } }),
);

/** Conteo de avisos publicados por provincia o por cantón (para enlaces "Explora por zona"). */
export async function countByZone(args: { operation: Operation; typeId: number; provinceId?: number }) {
  const where = { status: "PUBLICADO" as const, operation: args.operation, typeId: args.typeId };
  if (args.provinceId) {
    const rows = await db.property.groupBy({ by: ["cantonId"], where: { ...where, provinceId: args.provinceId }, _count: true });
    const cantons = await db.canton.findMany({ where: { id: { in: rows.map((r) => r.cantonId) } }, select: { id: true, slug: true, name: true } });
    const byId = new Map(cantons.map((c) => [c.id, c]));
    return rows.map((r) => ({ ...byId.get(r.cantonId)!, count: r._count })).sort((a, b) => b.count - a.count);
  }
  const rows = await db.property.groupBy({ by: ["provinceId"], where, _count: true });
  const provinces = await db.province.findMany({ where: { id: { in: rows.map((r) => r.provinceId) } }, select: { id: true, slug: true, name: true } });
  const byId = new Map(provinces.map((p) => [p.id, p]));
  return rows.map((r) => ({ ...byId.get(r.provinceId)!, count: r._count })).sort((a, b) => b.count - a.count);
}
