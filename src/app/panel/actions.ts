"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { attempt, type ActionResult } from "@/lib/action-result";
import { getPlan, managesAgency } from "@/lib/advertiser";
import { audit, getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";

async function me() {
  const u = await getCurrentUser();
  if (!u) throw new Error("Tu sesión expiró. Vuelve a ingresar.");
  return u;
}

// ───────────────────────── Notificaciones ─────────────────────────

export async function markNotificationsRead(): Promise<ActionResult> {
  return attempt(async () => {
    const u = await me();
    await db.notification.updateMany({ where: { userId: u.id, readAt: null }, data: { readAt: new Date() } });
    revalidatePath("/panel", "layout");
  });
}

// ───────────────────────── Perfil público ─────────────────────────

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .refine((v) => v === "" || /^(\+?593|0)?\d{8,9}$/.test(v), "Teléfono no válido (ej.: 0991234567)");
const optUrl = z.union([z.literal(""), z.url("URL no válida").startsWith("http", "Debe empezar con https://")]);

function errorsOf(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

export async function savePublicProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const u = await getCurrentUser();
  if (!u) return { message: "Tu sesión expiró." };
  const parsed = z
    .object({
      fullName: z.string().trim().min(3, "Ingresa tu nombre").max(80),
      phone,
      whatsapp: phone,
      bio: z.string().trim().max(800, "Máximo 800 caracteres"),
      avatarUrl: z.string().max(500),
    })
    .safeParse({ fullName: form.get("fullName"), phone: form.get("phone") ?? "", whatsapp: form.get("whatsapp") ?? "", bio: form.get("bio") ?? "", avatarUrl: form.get("avatarUrl") ?? "" });
  if (!parsed.success) return { errors: errorsOf(parsed.error) };
  const d = parsed.data;
  // Solo se aceptan avatares de nuestro bucket, en la carpeta del propio usuario.
  if (d.avatarUrl && !d.avatarUrl.includes(`/storage/v1/object/public/media/profiles/${u.id}/`)) return { message: "Foto no válida." };
  await db.profile.update({
    where: { id: u.id },
    data: { fullName: d.fullName, phone: d.phone || null, whatsapp: d.whatsapp || d.phone || null, bio: d.bio || null, avatarUrl: d.avatarUrl || null },
  });
  await audit(u.id, "user.public_profile", "profile", u.id);
  revalidatePath("/panel/perfil");
  revalidatePath(`/anunciante/${u.id}`);
  return { ok: true, message: "Perfil actualizado." };
}

// ───────────────────────── Inmobiliaria ─────────────────────────

/** RUC ecuatoriano: 13 dígitos, provincia 01–24 (o 30), termina en 001. */
const ruc = z
  .string()
  .trim()
  .refine((v) => /^\d{13}$/.test(v) && v.endsWith("001") && ((+v.slice(0, 2) >= 1 && +v.slice(0, 2) <= 24) || v.startsWith("30")), "RUC no válido (13 dígitos, termina en 001)");

export async function saveAgency(_prev: FormState, form: FormData): Promise<FormState> {
  const u = await getCurrentUser();
  if (!u) return { message: "Tu sesión expiró." };
  if (u.agencyId && !managesAgency(u)) return { message: "Solo el administrador de la inmobiliaria puede editarla." };
  if (!u.agencyId && u.role !== "INMOBILIARIA" && u.role !== "AGENTE") return { message: "Tu cuenta no puede crear una inmobiliaria." };

  const parsed = z
    .object({
      name: z.string().trim().min(3, "Ingresa el nombre comercial").max(80),
      ruc,
      description: z.string().trim().max(1500),
      email: z.union([z.literal(""), z.email("Correo no válido")]),
      phone,
      whatsapp: phone,
      website: optUrl,
      address: z.string().trim().max(200),
      logoUrl: z.string().max(500),
    })
    .safeParse(Object.fromEntries(["name", "ruc", "description", "email", "phone", "whatsapp", "website", "address", "logoUrl"].map((k) => [k, String(form.get(k) ?? "")])));
  if (!parsed.success) return { errors: errorsOf(parsed.error) };
  const d = parsed.data;

  const dup = await db.agency.findFirst({ where: { ruc: d.ruc, ...(u.agencyId ? { id: { not: u.agencyId } } : {}) }, select: { id: true } });
  if (dup) return { errors: { ruc: "Ya existe una inmobiliaria con ese RUC. Pide a su administrador que te agregue al equipo." } };

  const data = {
    name: d.name,
    ruc: d.ruc,
    description: d.description || null,
    email: d.email || null,
    phone: d.phone || null,
    whatsapp: d.whatsapp || d.phone || null,
    website: d.website || null,
    address: d.address || null,
    logoUrl: d.logoUrl || null,
  };

  if (u.agencyId) {
    if (d.logoUrl && !d.logoUrl.includes(`/media/agencies/${u.agencyId}/`)) return { message: "Logo no válido." };
    await db.agency.update({ where: { id: u.agencyId }, data });
    await audit(u.id, "agency.update", "agency", u.agencyId);
  } else {
    let slug = slugify(d.name) || "inmobiliaria";
    for (let i = 2; await db.agency.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${slugify(d.name)}-${i}`;
    const agency = await db.agency.create({ data: { ...data, logoUrl: null, slug } });
    await db.profile.update({ where: { id: u.id }, data: { agencyId: agency.id, agencyRole: "OWNER", role: "INMOBILIARIA" } });
    // Sus avisos pasan a la inmobiliaria.
    await db.property.updateMany({ where: { publisherId: u.id, agencyId: null }, data: { agencyId: agency.id } });
    await audit(u.id, "agency.create", "agency", agency.id);
  }
  revalidatePath("/panel", "layout");
  return { ok: true, message: u.agencyId ? "Datos de la inmobiliaria actualizados." : "¡Inmobiliaria creada! Ya puedes sumar a tu equipo." };
}

// ───────────────────────── Equipo ─────────────────────────

export async function addTeamMember(_prev: FormState, form: FormData): Promise<FormState> {
  const u = await getCurrentUser();
  if (!u || !managesAgency(u)) return { message: "Solo el administrador de la inmobiliaria puede sumar agentes." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!z.email().safeParse(email).success) return { errors: { email: "Correo no válido" } };

  const target = await db.profile.findUnique({ where: { email }, select: { id: true, agencyId: true, role: true } });
  if (!target) return { errors: { email: "Esa persona aún no tiene cuenta en Spropio. Pídele que se registre como agente." } };
  if (target.agencyId === u.agencyId) return { errors: { email: "Ya es parte de tu equipo." } };
  if (target.agencyId) return { errors: { email: "Esa persona ya pertenece a otra inmobiliaria." } };
  if (["SUPERADMIN", "ADMIN", "ASESOR"].includes(target.role)) return { errors: { email: "No se puede agregar a personal de Spropio." } };

  const { plan } = await getPlan(u);
  const members = await db.profile.count({ where: { agencyId: u.agencyId } });
  if (members >= plan.maxAgents) return { message: `Tu plan ${plan.name} permite hasta ${plan.maxAgents} ${plan.maxAgents === 1 ? "miembro" : "miembros"}.` };

  await db.profile.update({ where: { id: target.id }, data: { agencyId: u.agencyId, agencyRole: "AGENT", role: target.role === "CLIENTE" ? "AGENTE" : target.role } });
  await db.property.updateMany({ where: { publisherId: target.id, agencyId: null }, data: { agencyId: u.agencyId } });
  await db.notification.create({
    data: { userId: target.id, type: "agency.joined", title: "Te sumaron a una inmobiliaria", body: "Ahora publicas como parte de su equipo.", url: "/panel" },
  });
  await audit(u.id, "agency.add_member", "profile", target.id);
  revalidatePath("/panel/equipo");
  return { ok: true, message: "Agente agregado al equipo." };
}

export async function removeTeamMember(memberId: string): Promise<ActionResult> {
  return attempt(async () => {
    const u = await me();
    if (!managesAgency(u)) throw new Error("Solo el administrador de la inmobiliaria puede quitar agentes.");
    if (memberId === u.id) throw new Error("No puedes quitarte a ti mismo.");
    const m = await db.profile.findFirst({ where: { id: memberId, agencyId: u.agencyId }, select: { agencyRole: true } });
    if (!m) throw new Error("No es parte de tu equipo.");
    if (m.agencyRole === "OWNER") throw new Error("No se puede quitar al dueño de la inmobiliaria.");
    // Sus avisos se quedan en la inmobiliaria (los gestiona el dueño); él deja de verlos.
    await db.profile.update({ where: { id: memberId }, data: { agencyId: null, agencyRole: null } });
    await audit(u.id, "agency.remove_member", "profile", memberId);
    revalidatePath("/panel/equipo");
  });
}

export async function setMemberRole(memberId: string, role: "ADMIN" | "AGENT"): Promise<ActionResult> {
  return attempt(async () => {
    const u = await me();
    if (u.agencyRole !== "OWNER") throw new Error("Solo el dueño puede cambiar permisos.");
    const m = await db.profile.findFirst({ where: { id: memberId, agencyId: u.agencyId, agencyRole: { not: "OWNER" } }, select: { id: true } });
    if (!m) throw new Error("No es parte de tu equipo.");
    await db.profile.update({ where: { id: memberId }, data: { agencyRole: role } });
    await audit(u.id, "agency.member_role", "profile", memberId, { role });
    revalidatePath("/panel/equipo");
  });
}
