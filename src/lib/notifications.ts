import "server-only";
import { db } from "@/lib/db";
import { propertyCode } from "@/lib/labels";
import type { ListingStatus } from "@/generated/prisma/enums";

/** Notificación dentro de la app (campana del panel). El envío por correo llega con el SMTP propio. */
export async function notify(userId: string, n: { type: string; title: string; body?: string; url?: string }) {
  try {
    await db.notification.create({ data: { userId, ...n } });
  } catch (e) {
    console.error("notify", e);
  }
}

/** Avisa al anunciante cuando moderación cambia el estado de su aviso. */
export async function notifyStatus(propertyId: string, status: ListingStatus, reason?: string) {
  if (!["PUBLICADO", "RECHAZADO", "PAUSADO"].includes(status)) return;
  const p = await db.property.findUnique({ where: { id: propertyId }, select: { code: true, title: true, publisherId: true } });
  if (!p) return;
  const code = propertyCode(p.code);
  const msg = {
    PUBLICADO: { title: `Tu aviso ${code} está publicado`, body: p.title },
    RECHAZADO: { title: `Tu aviso ${code} necesita cambios`, body: reason ? `Motivo: ${reason}` : p.title },
    PAUSADO: { title: `Tu aviso ${code} fue pausado`, body: p.title },
  }[status as "PUBLICADO" | "RECHAZADO" | "PAUSADO"];
  await notify(p.publisherId, { type: `listing.${status.toLowerCase()}`, ...msg, url: `/panel/avisos/${propertyId}` });
}
