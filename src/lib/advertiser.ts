import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, requireUser, isStaff, type CurrentUser } from "@/lib/auth";
import type { Prisma } from "@/generated/prisma/client";
import type { ListingStatus, Role } from "@/generated/prisma/enums";

/** Roles que publican avisos. El staff también puede usar el panel. */
export const ADVERTISER_ROLES: readonly Role[] = ["PROPIETARIO", "AGENTE", "INMOBILIARIA", "SUPERADMIN", "ADMIN"];
export const isAdvertiser = (role: Role) => ADVERTISER_ROLES.includes(role);

/** Estados que ocupan cupo del plan. */
export const ACTIVE_STATUSES: ListingStatus[] = ["PUBLICADO", "EN_REVISION", "RESERVADO"];

/** Dueño o administrador de una inmobiliaria: ve y gestiona los avisos de todo su equipo. */
export const managesAgency = (u: Pick<CurrentUser, "agencyId" | "agencyRole">) => !!u.agencyId && (u.agencyRole === "OWNER" || u.agencyRole === "ADMIN");

/** Filtro de Prisma con los avisos que el usuario puede gestionar. */
export function listingScope(u: CurrentUser): Prisma.PropertyWhereInput {
  return managesAgency(u) ? { OR: [{ publisherId: u.id }, { agencyId: u.agencyId! }] } : { publisherId: u.id };
}

/** Filtro de leads del anunciante (los de sus avisos o los de su inmobiliaria). */
export function leadScope(u: CurrentUser): Prisma.LeadWhereInput {
  return managesAgency(u) ? { OR: [{ publisherId: u.id }, { property: { agencyId: u.agencyId! } }] } : { publisherId: u.id };
}

/** Plan vigente: suscripción activa propia o de la inmobiliaria; si no hay, el plan gratuito. */
export const getPlan = cache(async (u: Pick<CurrentUser, "id" | "agencyId">) => {
  const now = new Date();
  const sub = await db.subscription.findFirst({
    where: {
      status: "ACTIVA",
      OR: [{ profileId: u.id }, ...(u.agencyId ? [{ agencyId: u.agencyId }] : [])],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
    },
    orderBy: { createdAt: "desc" },
    include: { plan: true },
  });
  const plan = sub?.plan ?? (await db.plan.findUniqueOrThrow({ where: { slug: "gratis" } }));
  return { plan, subscription: sub };
});

/** Uso del plan: avisos activos y destacados frente a los cupos. */
export async function getUsage(u: CurrentUser) {
  const { plan, subscription } = await getPlan(u);
  // El cupo es de la inmobiliaria si el plan es de la empresa; si no, del usuario.
  const owner: Prisma.PropertyWhereInput = subscription?.agencyId ? { agencyId: subscription.agencyId } : { publisherId: u.id };
  const [active, featured, superFeatured] = await Promise.all([
    db.property.count({ where: { ...owner, status: { in: ACTIVE_STATUSES } } }),
    db.property.count({ where: { ...owner, featuredLevel: "DESTACADO", status: "PUBLICADO" } }),
    db.property.count({ where: { ...owner, featuredLevel: "SUPER_DESTACADO", status: "PUBLICADO" } }),
  ]);
  return { plan, subscription, active, featured, superFeatured, owner };
}

/** Usuario del panel del anunciante, o null si no corresponde. Staff sin restricciones de cupo. */
export const getAdvertiser = cache(async () => {
  const u = await getCurrentUser();
  return u && isAdvertiser(u.role) ? u : null;
});

export async function requireAdvertiser(next = "/panel") {
  const u = await requireUser(next);
  return u;
}

/** Inmueble que el usuario puede gestionar desde el panel (si no, 404). */
export async function requireOwnListing(u: CurrentUser, id: string) {
  const p = await db.property.findFirst({ where: { id, ...listingScope(u) }, select: { id: true } });
  if (!p) notFound();
  return p;
}

export const unlimited = (u: CurrentUser) => isStaff(u.role);
