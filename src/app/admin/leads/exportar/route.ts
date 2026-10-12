import { NextResponse, type NextRequest } from "next/server";
import { canAccess, getCurrentUser, isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { LeadSource } from "@/generated/prisma/enums";
import { LEAD_SOURCE, LEAD_STATUS, propertyCode } from "@/lib/labels";

// CSV de leads (separador ";" y BOM para que Excel en español lo abra con tildes y columnas).
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !canAccess(user.role, "leads")) return new NextResponse("No autorizado", { status: 403 });

  const sp = request.nextUrl.searchParams;
  const where: Prisma.LeadWhereInput = {};
  if (!isAdmin(user.role)) where.assigneeId = user.id;
  else if (sp.get("asesor") === "none") where.assigneeId = null;
  else if (sp.get("asesor")) where.assigneeId = sp.get("asesor");
  const source = sp.get("origen") as LeadSource | null;
  if (source && Object.values(LeadSource).includes(source)) where.source = source;
  if (sp.get("inmueble")) where.propertyId = sp.get("inmueble");
  const q = sp.get("q")?.trim();
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }];

  const leads = await db.lead.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 10_000,
    include: { property: { select: { code: true, title: true } }, project: { select: { name: true } }, unit: { select: { code: true } }, assignee: { select: { fullName: true, email: true } } },
  });

  const cell = (v: unknown) => {
    const s = v == null ? "" : String(v);
    // Evita inyección de fórmulas al abrir en Excel.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const header = ["Fecha", "Nombre", "Teléfono", "Correo", "Estado", "Origen", "Aviso", "Proyecto", "Lote", "Asesor", "Mensaje", "Motivo de pérdida"];
  const rows = leads.map((l) => [
    l.createdAt.toLocaleString("es-EC", { timeZone: "America/Guayaquil" }),
    l.name,
    l.phone,
    l.email,
    LEAD_STATUS[l.status],
    LEAD_SOURCE[l.source],
    l.property ? `${propertyCode(l.property.code)} ${l.property.title}` : "",
    l.project?.name,
    l.unit?.code,
    l.assignee ? (l.assignee.fullName ?? l.assignee.email) : "",
    l.message,
    l.lostReason,
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="leads-spropio-${date}.csv"` },
  });
}
