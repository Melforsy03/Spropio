import "server-only";
import { db } from "@/lib/db";
import { leadScope, listingScope } from "@/lib/advertiser";
import type { CurrentUser } from "@/lib/auth";
import { ecDate } from "@/lib/queries/admin-dashboard";
import type { ListingStatus } from "@/generated/prisma/enums";

const DAY = 86_400_000;

/** Resumen del anunciante: estadísticas de 30 días y rendimiento por aviso. */
export async function getPanelSummary(u: CurrentUser) {
  const scope = listingScope(u);
  const since = new Date(Date.now() - 30 * DAY);
  const since7 = new Date(Date.now() - 7 * DAY);
  const ids = (await db.property.findMany({ where: scope, select: { id: true } })).map((p) => p.id);

  const [stats, statRows, perListing, leads30, leadsNew, counts, notifications] = await Promise.all([
    db.propertyStatDaily.aggregate({
      where: { propertyId: { in: ids }, date: { gte: since } },
      _sum: { views: true, contacts: true, whatsappClicks: true, phoneClicks: true },
    }),
    db.propertyStatDaily.groupBy({ by: ["date"], where: { propertyId: { in: ids }, date: { gte: since } }, _sum: { views: true } }),
    db.propertyStatDaily.groupBy({
      by: ["propertyId"],
      where: { propertyId: { in: ids }, date: { gte: since } },
      _sum: { views: true, contacts: true, whatsappClicks: true, phoneClicks: true },
    }),
    db.lead.count({ where: { ...leadScope(u), createdAt: { gte: since } } }),
    db.lead.count({ where: { ...leadScope(u), createdAt: { gte: since7 } } }),
    db.property.groupBy({ by: ["status"], where: scope, _count: true }),
    db.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const views = new Map<string, number>();
  for (let i = 29; i >= 0; i--) views.set(ecDate(new Date(Date.now() - i * DAY)), 0);
  for (const r of statRows) {
    const k = r.date.toISOString().slice(0, 10);
    if (views.has(k)) views.set(k, r._sum.views ?? 0);
  }

  const listings = await db.property.findMany({
    where: { ...scope, status: { in: ["PUBLICADO", "RESERVADO", "PAUSADO"] } },
    orderBy: { publishedAt: "desc" },
    take: 20,
    select: { id: true, code: true, title: true, status: true, featuredLevel: true },
  });
  const byId = new Map(perListing.map((r) => [r.propertyId, r._sum]));
  const rows = listings.map((l) => {
    const s = byId.get(l.id);
    const v = s?.views ?? 0;
    const c = (s?.contacts ?? 0) + (s?.whatsappClicks ?? 0) + (s?.phoneClicks ?? 0);
    return { ...l, views: v, contacts: c, ctr: v ? c / v : 0 };
  });

  const s = stats._sum;
  return {
    kpis: {
      views: s.views ?? 0,
      contacts: (s.contacts ?? 0) + (s.whatsappClicks ?? 0) + (s.phoneClicks ?? 0),
      whatsapp: s.whatsappClicks ?? 0,
      leads30,
      leadsNew,
    },
    statusCounts: Object.fromEntries(counts.map((c) => [c.status, c._count])) as Partial<Record<ListingStatus, number>>,
    viewsPerDay: [...views].map(([date, count]) => ({ date, count })),
    rows,
    notifications,
  };
}

export async function listMyListings(u: CurrentUser, status?: ListingStatus) {
  const rows = await db.property.findMany({
    where: { ...listingScope(u), ...(status ? { status } : {}) },
    orderBy: { updatedAt: "desc" },
    take: 200,
    select: {
      id: true,
      code: true,
      slug: true,
      title: true,
      status: true,
      price: true,
      operation: true,
      featuredLevel: true,
      viewsCount: true,
      contactsCount: true,
      expiresAt: true,
      rejectionReason: true,
      updatedAt: true,
      type: { select: { singular: true } },
      canton: { select: { name: true } },
      province: { select: { name: true } },
      publisher: { select: { id: true, fullName: true, email: true } },
      media: { where: { type: "FOTO" }, orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } },
      _count: { select: { leads: true, media: true } },
    },
  });
  return rows.map((r) => ({ ...r, price: Number(r.price) }));
}

export async function myStatusCounts(u: CurrentUser) {
  const rows = await db.property.groupBy({ by: ["status"], where: listingScope(u), _count: true });
  return Object.fromEntries(rows.map((r) => [r.status, r._count])) as Partial<Record<ListingStatus, number>>;
}

export async function listMyLeads(u: CurrentUser, status?: string) {
  return db.lead.findMany({
    where: { ...leadScope(u), ...(status ? { status: status as never } : {}) },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      message: true,
      status: true,
      source: true,
      createdAt: true,
      property: { select: { id: true, code: true, title: true } },
      _count: { select: { activities: true } },
    },
  });
}
