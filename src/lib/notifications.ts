import "server-only";
import { db } from "@/lib/db";
import { brandEmail, sendEmail } from "@/lib/email";
import { propertyCode } from "@/lib/labels";
import type { ListingStatus } from "@/generated/prisma/enums";

type Notice = { type: string; title: string; body?: string; url?: string; cta?: string };

/**
 * Notificación dentro de la app (campana del panel o de Mi cuenta). Con `email: true` también se envía
 * por correo cuando Resend está configurado.
 */
export async function notify(userId: string, n: Notice, opts: { email?: boolean } = {}) {
  try {
    const { cta, ...data } = n;
    await db.notification.create({ data: { userId, ...data } });
    if (opts.email) {
      const user = await db.profile.findUnique({ where: { id: userId }, select: { email: true, active: true } });
      if (user?.active) {
        await sendEmail({
          to: user.email,
          subject: n.title,
          html: brandEmail({ heading: n.title, intro: n.body, cta: n.url ? { label: cta ?? "Ver en Spropio", url: n.url } : undefined }),
        });
      }
    }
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
    PUBLICADO: { title: `Tu aviso ${code} está publicado`, body: p.title, cta: "Ver mi aviso" },
    RECHAZADO: { title: `Tu aviso ${code} necesita cambios`, body: reason ? `Motivo: ${reason}` : p.title, cta: "Corregir el aviso" },
    PAUSADO: { title: `Tu aviso ${code} fue pausado`, body: p.title, cta: "Ver mis avisos" },
  }[status as "PUBLICADO" | "RECHAZADO" | "PAUSADO"];
  await notify(p.publisherId, { type: `listing.${status.toLowerCase()}`, ...msg, url: `/panel/avisos/${propertyId}` }, { email: true });
}
