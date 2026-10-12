import "server-only";
import { db } from "@/lib/db";
import type { LeadSource } from "@/generated/prisma/enums";

const DAY = 86_400_000;

/** Fecha YYYY-MM-DD en hora de Ecuador. */
export const ecDate = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });

/** KPIs y series del dashboard. `assigneeId` limita los leads a un asesor. */
export async function getDashboard(assigneeId?: string) {
  const now = new Date();
  const since30 = new Date(now.getTime() - 30 * DAY);
  const since7 = new Date(now.getTime() - 7 * DAY);
  const since14 = new Date(now.getTime() - 14 * DAY);
  const startToday = new Date(`${ecDate(now)}T00:00:00-05:00`);
  const leadScope = assigneeId ? { assigneeId } : {};

  const [published, inReview, leadsToday, leads7, leadsPrev7, users7, views, leadRows, bySource, topViewed, recentLeads] = await Promise.all([
    db.property.count({ where: { status: "PUBLICADO" } }),
    db.property.count({ where: { status: "EN_REVISION" } }),
    db.lead.count({ where: { ...leadScope, createdAt: { gte: startToday } } }),
    db.lead.count({ where: { ...leadScope, createdAt: { gte: since7 } } }),
    db.lead.count({ where: { ...leadScope, createdAt: { gte: since14, lt: since7 } } }),
    db.profile.count({ where: { createdAt: { gte: since7 } } }),
    db.propertyStatDaily.aggregate({ where: { date: { gte: since30 } }, _sum: { views: true, contacts: true, whatsappClicks: true, phoneClicks: true } }),
    db.lead.findMany({ where: { ...leadScope, createdAt: { gte: since30 } }, select: { createdAt: true } }),
    db.lead.groupBy({ by: ["source"], where: { ...leadScope, createdAt: { gte: since30 } }, _count: { _all: true } }),
    db.property.findMany({
      where: { status: "PUBLICADO" },
      orderBy: { viewsCount: "desc" },
      take: 5,
      select: { id: true, code: true, title: true, slug: true, viewsCount: true, contactsCount: true },
    }),
    db.lead.findMany({
      where: leadScope,
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, name: true, status: true, source: true, createdAt: true, property: { select: { code: true, title: true } }, project: { select: { name: true } } },
    }),
  ]);

  // Serie diaria de leads (30 días, incluye días en cero).
  const perDay = new Map<string, number>();
  for (let i = 29; i >= 0; i--) perDay.set(ecDate(new Date(now.getTime() - i * DAY)), 0);
  for (const { createdAt } of leadRows) {
    const k = ecDate(createdAt);
    if (perDay.has(k)) perDay.set(k, perDay.get(k)! + 1);
  }

  return {
    kpis: {
      published,
      inReview,
      leadsToday,
      leads7,
      leadsPrev7,
      users7,
      views30: views._sum.views ?? 0,
      contacts30: (views._sum.contacts ?? 0) + (views._sum.whatsappClicks ?? 0) + (views._sum.phoneClicks ?? 0),
    },
    leadsPerDay: [...perDay].map(([date, count]) => ({ date, count })),
    bySource: bySource
      .map((s) => ({ source: s.source as LeadSource, count: s._count._all }))
      .sort((a, b) => b.count - a.count),
    topViewed,
    recentLeads,
  };
}
