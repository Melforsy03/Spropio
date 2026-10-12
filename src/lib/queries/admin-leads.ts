import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { LeadSource } from "@/generated/prisma/enums";
import { STAFF_ROLES } from "@/lib/auth";

export type LeadFilters = { q?: string; source?: LeadSource; assigneeId?: string | "none"; propertyId?: string };

const PER_COLUMN = 60;

export async function listLeadsBoard(f: LeadFilters, scopeAssigneeId?: string) {
  const where: Prisma.LeadWhereInput = {};
  if (scopeAssigneeId) where.assigneeId = scopeAssigneeId;
  else if (f.assigneeId === "none") where.assigneeId = null;
  else if (f.assigneeId) where.assigneeId = f.assigneeId;
  if (f.source) where.source = f.source;
  if (f.propertyId) where.propertyId = f.propertyId;
  if (f.q) {
    where.OR = [
      { name: { contains: f.q, mode: "insensitive" } },
      { email: { contains: f.q, mode: "insensitive" } },
      { phone: { contains: f.q.replace(/\s/g, "") } },
    ];
  }

  const leads = await db.lead.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: PER_COLUMN * 6,
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      status: true,
      source: true,
      createdAt: true,
      updatedAt: true,
      property: { select: { code: true, title: true } },
      project: { select: { name: true } },
      unit: { select: { code: true } },
      assignee: { select: { fullName: true, email: true } },
      _count: { select: { activities: true } },
    },
  });
  return leads;
}

export type BoardLead = Awaited<ReturnType<typeof listLeadsBoard>>[number];

export async function getStaff() {
  return db.profile.findMany({
    where: { role: { in: [...STAFF_ROLES] }, active: true },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, email: true, role: true },
  });
}

export async function getLeadDetail(id: string) {
  return db.lead.findUnique({
    where: { id },
    include: {
      property: { select: { id: true, code: true, title: true, slug: true, price: true, publisher: { select: { fullName: true, email: true, phone: true } } } },
      project: { select: { name: true, slug: true } },
      unit: { select: { code: true, price: true, status: true } },
      campaign: { select: { name: true } },
      assignee: { select: { id: true, fullName: true, email: true } },
      user: { select: { fullName: true, email: true } },
      activities: { orderBy: { createdAt: "desc" }, include: { author: { select: { fullName: true, email: true } } } },
      visits: { orderBy: { scheduledAt: "desc" }, include: { agent: { select: { fullName: true, email: true } } } },
    },
  });
}
