"use server";

import { attempt, type ActionResult } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import { ADMIN_ROLES, assertRole, audit } from "@/lib/auth";
import { db } from "@/lib/db";

/** Resolver una denuncia: descartarla o, además, pausar el aviso denunciado. */
async function _resolveReport(reportId: string, outcome: "descartar" | "pausar", resolution?: string) {
  const user = await assertRole(ADMIN_ROLES);
  const report = await db.report.findUnique({ where: { id: reportId }, select: { propertyId: true, property: { select: { slug: true } } } });
  if (!report) return;

  await db.$transaction([
    db.report.update({
      where: { id: reportId },
      data: {
        status: outcome === "pausar" ? "APROBADO" : "RECHAZADO",
        resolvedById: user.id,
        resolvedAt: new Date(),
        resolution: resolution?.trim().slice(0, 500) || (outcome === "pausar" ? "Aviso pausado" : "Denuncia descartada"),
      },
    }),
    ...(outcome === "pausar" ? [db.property.update({ where: { id: report.propertyId }, data: { status: "PAUSADO" } })] : []),
  ]);
  await audit(user.id, `report.${outcome}`, "report", reportId, { propertyId: report.propertyId });
  revalidatePath("/admin/moderacion");
  revalidatePath(`/inmueble/${report.property.slug}`);
}

export async function resolveReport(reportId: string, outcome: "descartar" | "pausar", resolution?: string): Promise<ActionResult> {
  return attempt(() => _resolveReport(reportId, outcome, resolution));
}
