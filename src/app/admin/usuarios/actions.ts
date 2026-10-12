"use server";

import { attempt, type ActionResult } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ADMIN_ROLES, STAFF_ROLES, assertRole, audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { Role } from "@/generated/prisma/enums";

/** Cambiar el rol: solo superadmin, y nunca el propio (evita quedarse sin superadmin por error). */
async function _setUserRole(userId: string, role: Role) {
  const actor = await assertRole(["SUPERADMIN"]);
  z.enum(Role).parse(role);
  if (userId === actor.id) throw new Error("No puedes cambiar tu propio rol.");
  const prev = await db.profile.findUnique({ where: { id: userId }, select: { role: true } });
  if (!prev) throw new Error("Usuario no encontrado.");
  await db.profile.update({ where: { id: userId }, data: { role } });
  await audit(actor.id, "user.role", "profile", userId, { from: prev.role, to: role });
  revalidatePath("/admin/usuarios");
}

/**
 * Suspender o reactivar. Un usuario suspendido no puede ingresar ni operar (getCurrentUser lo ignora).
 * Un admin no puede suspender a otro miembro del staff; el superadmin sí (salvo a sí mismo).
 */
async function _setUserActive(userId: string, active: boolean) {
  const actor = await assertRole(ADMIN_ROLES);
  if (userId === actor.id) throw new Error("No puedes suspender tu propia cuenta.");
  const target = await db.profile.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target) throw new Error("Usuario no encontrado.");
  if (actor.role !== "SUPERADMIN" && STAFF_ROLES.includes(target.role)) throw new Error("Solo el superadministrador puede suspender a personal de Spropio.");
  await db.profile.update({ where: { id: userId }, data: { active } });
  // Al suspender, sus avisos publicados se pausan para que no sigan recibiendo consultas.
  if (!active) await db.property.updateMany({ where: { publisherId: userId, status: "PUBLICADO" }, data: { status: "PAUSADO" } });
  await audit(actor.id, active ? "user.activate" : "user.suspend", "profile", userId);
  revalidatePath("/admin/usuarios");
}

/**
 * Activa un plan manualmente (pago por transferencia mientras no hay pasarela). Cancela la suscripción
 * vigente. Si el usuario es dueño de una inmobiliaria, el plan queda a nombre de la empresa.
 */
async function _assignPlan(userId: string, planSlug: string, months: number) {
  const actor = await assertRole(ADMIN_ROLES);
  const [user, plan] = await Promise.all([
    db.profile.findUnique({ where: { id: userId }, select: { agencyId: true, agencyRole: true } }),
    db.plan.findUnique({ where: { slug: planSlug } }),
  ]);
  if (!user || !plan) throw new Error("Usuario o plan no encontrado.");
  const owner = user.agencyId && user.agencyRole === "OWNER" ? { agencyId: user.agencyId } : { profileId: userId };
  await db.subscription.updateMany({ where: { ...owner, status: "ACTIVA" }, data: { status: "CANCELADA" } });
  if (plan.slug !== "gratis") {
    const m = Math.min(24, Math.max(1, Math.round(months)));
    const endsAt = new Date();
    endsAt.setMonth(endsAt.getMonth() + m);
    await db.subscription.create({ data: { ...owner, planId: plan.id, status: "ACTIVA", startsAt: new Date(), endsAt } });
  }
  await db.notification.create({
    data: { userId, type: "plan.assigned", title: `Tu plan ahora es ${plan.name}`, body: "Ya puedes usar los nuevos cupos.", url: "/panel/plan" },
  });
  await audit(actor.id, "user.plan", "profile", userId, { plan: plan.slug, months });
  revalidatePath("/admin/usuarios");
}

async function _setUserVerified(userId: string, verified: boolean) {
  const actor = await assertRole(ADMIN_ROLES);
  await db.profile.update({ where: { id: userId }, data: { verified } });
  await audit(actor.id, verified ? "user.verify" : "user.unverify", "profile", userId);
  revalidatePath("/admin/usuarios");
}

export async function setUserRole(userId: string, role: Role): Promise<ActionResult> {
  return attempt(() => _setUserRole(userId, role));
}

export async function setUserActive(userId: string, active: boolean): Promise<ActionResult> {
  return attempt(() => _setUserActive(userId, active));
}

export async function setUserVerified(userId: string, verified: boolean): Promise<ActionResult> {
  return attempt(() => _setUserVerified(userId, verified));
}

export async function assignPlan(userId: string, planSlug: string, months: number): Promise<ActionResult> {
  return attempt(() => _assignPlan(userId, planSlug, months));
}
