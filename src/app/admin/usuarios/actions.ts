"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ADMIN_ROLES, STAFF_ROLES, assertRole, audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { Role } from "@/generated/prisma/enums";

/** Cambiar el rol: solo superadmin, y nunca el propio (evita quedarse sin superadmin por error). */
export async function setUserRole(userId: string, role: Role) {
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
export async function setUserActive(userId: string, active: boolean) {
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

export async function setUserVerified(userId: string, verified: boolean) {
  const actor = await assertRole(ADMIN_ROLES);
  await db.profile.update({ where: { id: userId }, data: { verified } });
  await audit(actor.id, verified ? "user.verify" : "user.unverify", "profile", userId);
  revalidatePath("/admin/usuarios");
}
