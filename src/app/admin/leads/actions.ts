"use server";

import { attempt, type ActionResult } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { STAFF_ROLES, assertRole, audit, getCurrentUser, isAdmin, type CurrentUser } from "@/lib/auth";
import { leadScope } from "@/lib/advertiser";
import { db } from "@/lib/db";
import { ActivityType, LeadSource, LeadStatus, VisitStatus } from "@/generated/prisma/enums";
import { LEAD_STATUS } from "@/lib/labels";

/**
 * Admin y superadmin: todos los leads. Asesor: los asignados. Anunciante: los de sus avisos
 * (o los de su inmobiliaria si la administra).
 */
async function guardLead(leadId: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Tu sesión expiró. Vuelve a ingresar.");
  if (isAdmin(user.role)) return user;
  const lead = await db.lead.findFirst({
    where: { id: leadId, OR: [{ assigneeId: user.id }, leadScope(user)] },
    select: { id: true },
  });
  if (!lead) throw new Error("No tienes acceso a esta consulta.");
  return user;
}

function refresh(leadId?: string) {
  revalidatePath("/admin/leads");
  revalidatePath("/panel", "layout");
  if (leadId) revalidatePath(`/admin/leads/${leadId}`);
  revalidatePath("/admin");
}

async function _setLeadStatus(leadId: string, status: LeadStatus, lostReason?: string) {
  const user = await guardLead(leadId);
  z.enum(LeadStatus).parse(status);
  const prev = await db.lead.findUnique({ where: { id: leadId }, select: { status: true } });
  if (!prev || prev.status === status) return;
  if (status === "CERRADO_PERDIDO" && !lostReason?.trim()) throw new Error("Indica por qué se perdió.");

  await db.$transaction([
    db.lead.update({ where: { id: leadId }, data: { status, lostReason: status === "CERRADO_PERDIDO" ? lostReason!.trim().slice(0, 300) : null } }),
    db.leadActivity.create({
      data: {
        leadId,
        authorId: user.id,
        type: "CAMBIO_ESTADO",
        content: `${LEAD_STATUS[prev.status]} → ${LEAD_STATUS[status]}${status === "CERRADO_PERDIDO" ? `: ${lostReason}` : ""}`,
      },
    }),
  ]);
  await audit(user.id, "lead.status", "lead", leadId, { from: prev.status, to: status });
  refresh(leadId);
}

async function _assignLead(leadId: string, assigneeId: string | null) {
  const user = await assertRole(["SUPERADMIN", "ADMIN"]);
  if (assigneeId) {
    const a = await db.profile.findUnique({ where: { id: assigneeId }, select: { role: true, fullName: true, email: true } });
    if (!a || !STAFF_ROLES.includes(a.role)) throw new Error("Solo se puede asignar a personal de Spropio.");
  }
  const lead = await db.lead.update({ where: { id: leadId }, data: { assigneeId }, select: { assignee: { select: { fullName: true, email: true } } } });
  await db.leadActivity.create({
    data: { leadId, authorId: user.id, type: "NOTA", content: lead.assignee ? `Asignado a ${lead.assignee.fullName ?? lead.assignee.email}` : "Sin asignar" },
  });
  await audit(user.id, "lead.assign", "lead", leadId, { assigneeId });
  refresh(leadId);
}

export type ActivityFormState = { ok?: boolean; error?: string };

export async function addLeadActivity(leadId: string, _prev: ActivityFormState, form: FormData): Promise<ActivityFormState> {
  try {
    const user = await guardLead(leadId);
    const parsed = z
      .object({ type: z.enum(["NOTA", "LLAMADA", "WHATSAPP", "EMAIL"] satisfies ActivityType[]), content: z.string().trim().min(2, "Escribe la nota").max(2000) })
      .safeParse({ type: form.get("type"), content: form.get("content") });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    await db.leadActivity.create({ data: { leadId, authorId: user.id, ...parsed.data } });
    // Registrar un contacto saca al lead de "Nuevo".
    if (parsed.data.type !== "NOTA") await db.lead.updateMany({ where: { id: leadId, status: "NUEVO" }, data: { status: "CONTACTADO" } });
    refresh(leadId);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo guardar." };
  }
}

export async function scheduleVisit(leadId: string, _prev: ActivityFormState, form: FormData): Promise<ActivityFormState> {
  try {
    const user = await guardLead(leadId);
    const parsed = z
      .object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige la fecha"),
        time: z.string().regex(/^\d{2}:\d{2}$/, "Elige la hora"),
        durationMin: z.coerce.number().int().min(15).max(480),
        notes: z.string().trim().max(500).optional(),
      })
      .safeParse({ date: form.get("date"), time: form.get("time"), durationMin: form.get("durationMin") ?? 60, notes: form.get("notes") || undefined });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const scheduledAt = new Date(`${parsed.data.date}T${parsed.data.time}:00-05:00`);
    if (scheduledAt.getTime() < Date.now() - 3_600_000) return { error: "La fecha ya pasó." };
    const lead = await db.lead.findUnique({ where: { id: leadId }, select: { propertyId: true, assigneeId: true, status: true } });
    if (!lead) return { error: "El lead ya no existe." };

    await db.$transaction([
      db.visit.create({
        data: { leadId, propertyId: lead.propertyId, agentId: lead.assigneeId ?? user.id, scheduledAt, durationMin: parsed.data.durationMin, notes: parsed.data.notes },
      }),
      db.leadActivity.create({
        data: {
          leadId,
          authorId: user.id,
          type: "VISITA",
          content: `Visita programada para el ${scheduledAt.toLocaleString("es-EC", { timeZone: "America/Guayaquil", dateStyle: "full", timeStyle: "short" })}`,
        },
      }),
      ...(["NUEVO", "CONTACTADO"].includes(lead.status) ? [db.lead.update({ where: { id: leadId }, data: { status: "VISITA_AGENDADA" } })] : []),
    ]);
    refresh(leadId);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo agendar." };
  }
}

async function _setVisitStatus(visitId: string, status: VisitStatus) {
  const visit = await db.visit.findUnique({ where: { id: visitId }, select: { leadId: true } });
  if (!visit?.leadId) throw new Error("Visita no encontrada.");
  const user = await guardLead(visit.leadId);
  z.enum(VisitStatus).parse(status);
  await db.visit.update({ where: { id: visitId }, data: { status } });
  await audit(user.id, "visit.status", "visit", visitId, { status });
  refresh(visit.leadId);
}

/** Alta manual (llamada, WhatsApp directo, feria…). */
const manualLead = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre").max(80),
  phone: z.string().trim().max(20).optional(),
  email: z.union([z.literal(""), z.email("Correo no válido")]).optional(),
  source: z.enum(LeadSource),
  message: z.string().trim().max(1000).optional(),
  propertyCode: z.string().trim().max(12).optional(),
});

export async function createManualLead(_prev: ActivityFormState & { id?: string }, form: FormData): Promise<ActivityFormState & { id?: string }> {
  try {
    const user = await assertRole(STAFF_ROLES);
    const parsed = manualLead.safeParse(Object.fromEntries([...form.entries()].map(([k, v]) => [k, v === "" ? undefined : v])));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const d = parsed.data;
    if (!d.phone && !d.email) return { error: "Ingresa un teléfono o un correo." };

    let property: { id: string; publisherId: string; projectId: string | null } | null = null;
    if (d.propertyCode) {
      const code = Number(d.propertyCode.replace(/^sp-?/i, ""));
      property = Number.isInteger(code) ? await db.property.findUnique({ where: { code }, select: { id: true, publisherId: true, projectId: true } }) : null;
      if (!property) return { error: `No existe el aviso ${d.propertyCode}.` };
    }
    const lead = await db.lead.create({
      data: {
        name: d.name,
        phone: d.phone,
        email: d.email || null,
        source: d.source,
        message: d.message,
        consent: true,
        propertyId: property?.id,
        projectId: property?.projectId,
        publisherId: property?.publisherId,
        assigneeId: user.role === "ASESOR" ? user.id : null,
        activities: { create: { authorId: user.id, type: "NOTA", content: "Lead registrado manualmente" } },
      },
    });
    await audit(user.id, "lead.create", "lead", lead.id, { source: d.source });
    refresh();
    return { ok: true, id: lead.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo crear." };
  }
}

export async function setLeadStatus(leadId: string, status: LeadStatus, lostReason?: string): Promise<ActionResult> {
  return attempt(() => _setLeadStatus(leadId, status, lostReason));
}

export async function assignLead(leadId: string, assigneeId: string | null): Promise<ActionResult> {
  return attempt(() => _assignLead(leadId, assigneeId));
}

export async function setVisitStatus(visitId: string, status: VisitStatus): Promise<ActionResult> {
  return attempt(() => _setVisitStatus(visitId, status));
}
