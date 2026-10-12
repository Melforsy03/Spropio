import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { ListingStatus } from "@/generated/prisma/enums";

export const ADMIN_PAGE_SIZE = 20;

export type AdminPropertyFilters = {
  q?: string;
  status?: ListingStatus;
  typeId?: number;
  provinceId?: number;
  featured?: boolean;
  page: number;
};

export async function listAdminProperties(f: AdminPropertyFilters) {
  const where: Prisma.PropertyWhereInput = {};
  if (f.status) where.status = f.status;
  if (f.typeId) where.typeId = f.typeId;
  if (f.provinceId) where.provinceId = f.provinceId;
  if (f.featured) where.featuredLevel = { not: "NINGUNO" };
  if (f.q) {
    // "SP-000123", "123" o texto libre.
    const code = Number(f.q.replace(/^sp-?/i, ""));
    where.OR = [
      { title: { contains: f.q, mode: "insensitive" } },
      { publisher: { email: { contains: f.q, mode: "insensitive" } } },
      ...(Number.isInteger(code) && code > 0 ? [{ code }] : []),
    ];
  }

  const [total, rows] = await Promise.all([
    db.property.count({ where }),
    db.property.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (f.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        code: true,
        slug: true,
        title: true,
        status: true,
        operation: true,
        price: true,
        featuredLevel: true,
        verified: true,
        viewsCount: true,
        contactsCount: true,
        updatedAt: true,
        type: { select: { singular: true } },
        canton: { select: { name: true } },
        province: { select: { name: true } },
        publisher: { select: { fullName: true, email: true } },
        media: { where: { type: "FOTO" }, orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } },
        _count: { select: { leads: true } },
      },
    }),
  ]);

  return { total, pages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)), rows: rows.map((r) => ({ ...r, price: Number(r.price) })) };
}

export async function statusCounts() {
  const rows = await db.property.groupBy({ by: ["status"], _count: true });
  return Object.fromEntries(rows.map((r) => [r.status, r._count])) as Partial<Record<ListingStatus, number>>;
}

/** Catálogos para el formulario (cambian poco: se memorizan por request). */
export const getFormCatalogs = cache(async () => {
  const [types, provinces, amenities, agencies] = await Promise.all([
    db.propertyType.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, slug: true, singular: true, enabled: true, attributeSchema: true } }),
    db.province.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, latitude: true, longitude: true } }),
    db.amenity.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }], select: { id: true, name: true, category: true } }),
    db.agency.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return { types, provinces, amenities, agencies };
});

export type FormCatalogs = Awaited<ReturnType<typeof getFormCatalogs>>;

/** Inmueble completo para editar, con números en lugar de Decimal (serializable al cliente). */
export async function getPropertyForEdit(id: string) {
  const p = await db.property.findUnique({
    where: { id },
    include: {
      amenities: { select: { id: true } },
      media: { orderBy: [{ sortOrder: "asc" }], select: { id: true, url: true, publicId: true, width: true, height: true, isCover: true, sortOrder: true, type: true } },
      publisher: { select: { id: true, fullName: true, email: true, role: true } },
      canton: { select: { name: true } },
      province: { select: { name: true } },
    },
  });
  if (!p) return null;
  const n = (v: Prisma.Decimal | null) => (v == null ? null : Number(v));
  return {
    ...p,
    price: Number(p.price),
    pricePerM2: n(p.pricePerM2),
    hoaFee: n(p.hoaFee),
    landArea: n(p.landArea),
    builtArea: n(p.builtArea),
    frontage: n(p.frontage),
    depth: n(p.depth),
    minDownPaymentPct: n(p.minDownPaymentPct),
    directCreditRate: n(p.directCreditRate),
    amenityIds: p.amenities.map((a) => a.id),
    attributes: (p.attributes ?? {}) as Record<string, string | number | boolean>,
  };
}

export type PropertyForEdit = NonNullable<Awaited<ReturnType<typeof getPropertyForEdit>>>;
