"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { propertyCode } from "@/lib/labels";
import { notify } from "@/lib/notifications";
import { recordStat } from "@/lib/stats";

const phoneEc = /^(\+?593|0)?9\d{8}$|^(\+?593|0)?[2-7]\d{7}$/;

const leadSchema = z
  .object({
    name: z.string().trim().min(2, "Ingresa tu nombre").max(80),
    email: z.string().trim().email("Correo no válido").max(120).optional().or(z.literal("")),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s()-]/g, ""))
      .refine((v) => v === "" || phoneEc.test(v), "Teléfono no válido (ej.: 0991234567)"),
    message: z.string().trim().max(1000).optional(),
    wantsVisit: z.boolean(),
    consent: z.literal(true, { error: "Debes aceptar la política de privacidad" }),
    propertyId: z.string().max(40).optional(),
    projectId: z.string().max(40).optional(),
    unitId: z.string().max(40).optional(),
    // Campo trampa para bots: los humanos no lo ven.
    website: z.string().max(0).optional(),
  })
  .refine((d) => d.email || d.phone, { message: "Déjanos un correo o un teléfono", path: ["phone"] })
  .refine((d) => d.propertyId || d.projectId, { message: "Consulta sin destino", path: ["name"] });

export type LeadFormState = {
  ok: boolean;
  message?: string;
  errors?: Partial<Record<"name" | "email" | "phone" | "message" | "consent", string>>;
  /** Valores enviados, para volver a rellenar el formulario si hay errores. */
  values?: Record<"name" | "email" | "phone" | "message", string>;
};

export async function submitLead(_prev: LeadFormState, form: FormData): Promise<LeadFormState> {
  const parsed = leadSchema.safeParse({
    name: form.get("name"),
    email: form.get("email") ?? "",
    phone: form.get("phone") ?? "",
    message: form.get("message") || undefined,
    wantsVisit: form.get("wantsVisit") === "on",
    consent: form.get("consent") === "on",
    propertyId: form.get("propertyId") || undefined,
    projectId: form.get("projectId") || undefined,
    unitId: form.get("unitId") || undefined,
    website: form.get("website") ?? "",
  });

  const values = {
    name: String(form.get("name") ?? ""),
    email: String(form.get("email") ?? ""),
    phone: String(form.get("phone") ?? ""),
    message: String(form.get("message") ?? ""),
  };

  if (!parsed.success) {
    const errors: LeadFormState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<LeadFormState["errors"]>;
      errors[key] ??= issue.message;
    }
    return { ok: false, errors, values };
  }

  const d = parsed.data;
  const property = d.propertyId
    ? await db.property.findFirst({ where: { id: d.propertyId, status: "PUBLICADO" }, select: { id: true, code: true, publisherId: true } })
    : null;
  const project = d.projectId
    ? await db.project.findFirst({ where: { id: d.projectId, published: true }, select: { id: true } })
    : null;
  if (!property && !project) return { ok: false, message: "Esta publicación ya no está disponible.", values };

  const unit = d.unitId && project
    ? await db.projectUnit.findFirst({ where: { id: d.unitId, projectId: project.id }, select: { id: true, code: true } })
    : null;

  const message = [d.message, d.wantsVisit && "→ Quiere agendar una visita.", unit && `→ Lote de interés: ${unit.code}.`]
    .filter(Boolean)
    .join("\n");

  // Si la persona tiene sesión, la consulta queda en su historial (Mi cuenta → Consultas).
  const user = await getCurrentUser();
  const lead = await db.lead.create({
    data: {
      userId: user?.id,
      name: d.name,
      email: d.email || null,
      phone: d.phone || null,
      message: message || null,
      source: "FORMULARIO",
      consent: true,
      propertyId: property?.id,
      publisherId: property?.publisherId,
      projectId: project?.id,
      unitId: unit?.id,
      activities: d.wantsVisit ? { create: { type: "NOTA", content: "El cliente solicitó agendar una visita desde la web." } } : undefined,
    },
  });
  if (property) {
    await recordStat(property.id, "contact");
    await notify(property.publisherId, {
      type: "lead.new",
      title: `Nueva consulta de ${d.name}`,
      body: `Aviso ${propertyCode(property.code)}${d.wantsVisit ? " · quiere agendar una visita" : ""}`,
      url: `/panel/consultas/${lead.id}`,
      cta: "Responder la consulta",
    }, { email: true });
  }

  return {
    ok: true,
    message: d.wantsVisit
      ? "¡Listo! Un asesor te contactará para coordinar la visita."
      : "¡Mensaje enviado! El anunciante te responderá pronto.",
  };
}
