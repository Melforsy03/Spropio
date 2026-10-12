import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { propertyCode } from "@/lib/labels";
import { notify } from "@/lib/notifications";

// Tarea diaria (Vercel Cron, ver vercel.json): vence los avisos cuya fecha pasó, quita destacados
// caducados y avisa 3 días antes. Protegida con CRON_SECRET (Vercel envía "Authorization: Bearer <secreto>").
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const now = new Date();
  const soon = new Date(now.getTime() + 3 * 86_400_000);

  const expired = await db.property.findMany({
    where: { status: "PUBLICADO", expiresAt: { lt: now } },
    select: { id: true, code: true, title: true, slug: true, publisherId: true },
  });
  if (expired.length) {
    await db.property.updateMany({ where: { id: { in: expired.map((p) => p.id) } }, data: { status: "VENCIDO", featuredLevel: "NINGUNO" } });
    for (const p of expired) {
      await notify(p.publisherId, { type: "listing.expired", title: `Tu aviso ${propertyCode(p.code)} venció`, body: "Renuévalo para que vuelva a aparecer.", url: `/panel/avisos?estado=VENCIDO` });
      revalidatePath(`/inmueble/${p.slug}`);
    }
  }

  // Aviso previo (una sola vez: solo los que vencen entre 2 y 3 días).
  const expiring = await db.property.findMany({
    where: { status: "PUBLICADO", expiresAt: { gte: new Date(soon.getTime() - 86_400_000), lt: soon } },
    select: { code: true, publisherId: true },
  });
  for (const p of expiring) {
    await notify(p.publisherId, { type: "listing.expiring", title: `Tu aviso ${propertyCode(p.code)} vence en 3 días`, body: "Renuévalo desde Mis avisos.", url: "/panel/avisos" });
  }

  const unfeatured = await db.property.updateMany({ where: { featuredLevel: { not: "NINGUNO" }, featuredUntil: { lt: now } }, data: { featuredLevel: "NINGUNO", featuredUntil: null } });
  // Planes vencidos.
  const subs = await db.subscription.updateMany({ where: { status: "ACTIVA", endsAt: { lt: now } }, data: { status: "VENCIDA" } });

  if (expired.length || unfeatured.count) revalidatePath("/");
  return NextResponse.json({ expired: expired.length, expiring: expiring.length, unfeatured: unfeatured.count, subscriptionsExpired: subs.count });
}
