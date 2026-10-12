"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ReportReason } from "@/generated/prisma/enums";

export type ReportState = { ok?: boolean; message?: string; errors?: Record<string, string> };

/** Denuncia de un aviso desde la ficha pública. Va a Admin → Moderación → Denuncias. */
export async function submitReport(propertyId: string, _prev: ReportState, form: FormData): Promise<ReportState> {
  if (form.get("website")) return { ok: true, message: "Gracias, revisaremos el aviso." }; // honeypot
  const user = await getCurrentUser();
  const parsed = z
    .object({
      reason: z.enum(ReportReason, { error: "Elige un motivo" }),
      details: z.string().trim().max(1000, "Máximo 1000 caracteres"),
      email: user ? z.string().optional() : z.email("Déjanos un correo para darte respuesta"),
    })
    .safeParse({ reason: form.get("reason"), details: form.get("details") ?? "", email: form.get("email") ?? "" });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { errors };
  }
  const d = parsed.data;
  if (d.reason === "OTRO" && d.details.length < 10) return { errors: { details: "Cuéntanos qué pasa (mínimo 10 caracteres)" } };

  const property = await db.property.findFirst({ where: { id: propertyId, status: { in: ["PUBLICADO", "RESERVADO"] } }, select: { id: true, publisherId: true } });
  if (!property) return { message: "Este aviso ya no está disponible." };
  if (user?.id === property.publisherId) return { message: "No puedes denunciar tu propio aviso." };

  const email = user?.email ?? d.email!.toLowerCase();
  const recent = await db.report.findFirst({
    where: { propertyId, createdAt: { gt: new Date(Date.now() - 86_400_000) }, OR: [...(user ? [{ reporterId: user.id }] : []), { reporterEmail: email }] },
    select: { id: true },
  });
  if (recent) return { ok: true, message: "Ya recibimos tu denuncia sobre este aviso. Nuestro equipo la está revisando." };

  await db.report.create({
    data: { propertyId, reporterId: user?.id, reporterEmail: email, reason: d.reason, details: d.details || null },
  });
  revalidatePath("/admin/moderacion");
  return { ok: true, message: "Gracias por avisarnos. Nuestro equipo revisará el aviso." };
}
