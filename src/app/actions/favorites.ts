"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

const ids = z.array(z.string().min(1).max(40)).max(200);

async function bumpStats(propertyId: string, delta: 1 | -1) {
  await db.property.updateMany({ where: { id: propertyId, ...(delta < 0 ? { favoritesCount: { gt: 0 } } : {}) }, data: { favoritesCount: { increment: delta } } });
  if (delta > 0) {
    await db.$executeRaw`
      INSERT INTO property_stats_daily ("propertyId", "date", "favorites")
      VALUES (${propertyId}, (now() AT TIME ZONE 'America/Guayaquil')::date, 1)
      ON CONFLICT ("propertyId", "date") DO UPDATE SET "favorites" = property_stats_daily."favorites" + 1`;
  }
}

/**
 * Favoritos del usuario con sesión. Si trae favoritos guardados en el navegador (`local`), los suma a
 * la cuenta. Devuelve null si no hay sesión (el navegador sigue usando su lista local).
 */
export async function syncFavorites(local: string[]): Promise<string[] | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const parsed = ids.safeParse(local);
  const incoming = parsed.success ? [...new Set(parsed.data)] : [];

  if (incoming.length) {
    const existing = await db.property.findMany({ where: { id: { in: incoming } }, select: { id: true } });
    const already = new Set((await db.favorite.findMany({ where: { userId: user.id }, select: { propertyId: true } })).map((f) => f.propertyId));
    const toAdd = existing.map((p) => p.id).filter((id) => !already.has(id));
    if (toAdd.length) {
      await db.favorite.createMany({ data: toAdd.map((propertyId) => ({ userId: user.id, propertyId })), skipDuplicates: true });
      for (const id of toAdd) await bumpStats(id, 1);
    }
  }
  const rows = await db.favorite.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { propertyId: true } });
  return rows.map((r) => r.propertyId);
}

/** Agrega o quita un favorito en la cuenta. Devuelve el estado final, o null si no hay sesión. */
export async function setFavorite(propertyId: string, saved: boolean): Promise<boolean | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (!z.string().min(1).max(40).safeParse(propertyId).success) return !saved;
  const key = { userId_propertyId: { userId: user.id, propertyId } };
  const exists = await db.favorite.findUnique({ where: key });
  if (saved && !exists) {
    const property = await db.property.findUnique({ where: { id: propertyId }, select: { id: true } });
    if (!property) return false;
    await db.favorite.create({ data: { userId: user.id, propertyId } });
    await bumpStats(propertyId, 1);
  } else if (!saved && exists) {
    await db.favorite.delete({ where: key });
    await bumpStats(propertyId, -1);
  }
  revalidatePath("/favoritos");
  return saved;
}
