import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { Role } from "@/generated/prisma/enums";

/** Acceso al panel /admin. */
export const STAFF_ROLES: readonly Role[] = ["SUPERADMIN", "ADMIN", "ASESOR"];
/** Gestión de inmuebles, moderación y usuarios. */
export const ADMIN_ROLES: readonly Role[] = ["SUPERADMIN", "ADMIN"];

export const isStaff = (role: Role) => STAFF_ROLES.includes(role);
export const isAdmin = (role: Role) => ADMIN_ROLES.includes(role);

/**
 * Correos que se convierten en SUPERADMIN al iniciar sesión (variable SUPERADMIN_EMAILS,
 * separados por coma). Sirve para crear el primer superadministrador sin tocar la base.
 */
const bootstrapAdmins = (process.env.SUPERADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const userSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  whatsapp: true,
  avatarUrl: true,
  role: true,
  active: true,
  agencyId: true,
  agencyRole: true,
} as const;

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Usuario con sesión válida y su perfil, o null. Se memoriza por request. */
export const getCurrentUser = cache(async () => {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  let profile = await db.profile.findUnique({ where: { id: userId }, select: userSelect });
  if (!profile || !profile.active) return null;

  if (profile.role !== "SUPERADMIN" && bootstrapAdmins.includes(profile.email.toLowerCase())) {
    profile = await db.profile.update({ where: { id: userId }, data: { role: "SUPERADMIN" }, select: userSelect });
    await audit(userId, "user.bootstrap_superadmin", "profile", userId);
  }
  return profile;
});

/** Para páginas: redirige a /ingresar si no hay sesión. */
export async function requireUser(next?: string) {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/ingresar?next=${encodeURIComponent(next)}` : "/ingresar");
  return user;
}

export class AuthError extends Error {}

/** Para server actions: lanza si el usuario no tiene uno de los roles. */
export async function assertRole(roles: readonly Role[]) {
  const user = await getCurrentUser();
  if (!user || !roles.includes(user.role)) throw new AuthError("No tienes permisos para esta acción.");
  return user;
}

/** Registro de auditoría (quién, qué, cuándo). No debe romper la acción si falla. */
export async function audit(actorId: string | null, action: string, entity: string, entityId?: string, changes?: object) {
  try {
    await db.auditLog.create({ data: { actorId, action, entity, entityId, changes: changes ?? undefined } });
  } catch (e) {
    console.error("audit", e);
  }
}

/** Secciones del panel por rol. Cada página vuelve a validar con `requireSection`. */
export const ADMIN_SECTIONS = {
  dashboard: STAFF_ROLES,
  propiedades: ADMIN_ROLES,
  moderacion: ADMIN_ROLES,
  leads: STAFF_ROLES,
  usuarios: ADMIN_ROLES,
  configuracion: ["SUPERADMIN"],
  auditoria: ["SUPERADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type AdminSection = keyof typeof ADMIN_SECTIONS;

export const canAccess = (role: Role, section: AdminSection) => (ADMIN_SECTIONS[section] as readonly Role[]).includes(role);

/** Para páginas del panel: exige sesión y permiso sobre la sección (si no, 404 para no revelar la ruta). */
export async function requireSection(section: AdminSection) {
  const user = await requireUser(`/admin`);
  if (!canAccess(user.role, section)) notFound();
  return user;
}
