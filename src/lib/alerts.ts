import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { brandEmail, sendEmail } from "@/lib/email";
import { formatUSD } from "@/lib/format";
import { notify } from "@/lib/notifications";
import { buildWhere, getCardsByIds } from "@/lib/queries/listings";
import { resolveSearch, splitSearchUrl } from "@/lib/search/resolve";
import type { Prisma } from "@/generated/prisma/client";

// Búsquedas guardadas y alertas: cuando se publica algo que coincide con una búsqueda guardada,
// se avisa al usuario (al instante, a diario o semanalmente, según su elección).

export type SavedFilters = { url: string; title: string };

/** Filtro de Prisma equivalente a la búsqueda guardada, o null si la URL ya no es válida. */
export async function savedSearchWhere(filters: SavedFilters): Promise<Prisma.PropertyWhereInput | null> {
  const parts = splitSearchUrl(filters.url);
  if (!parts) return null;
  const resolved = await resolveSearch(parts.route, parts.query);
  if (!resolved) return null;
  return buildWhere(resolved.filters, resolved.ctx);
}

/** Avisos publicados después de `since` que coinciden con la búsqueda. */
export async function findNewMatches(filters: SavedFilters, since: Date, take = 6) {
  const where = await savedSearchWhere(filters);
  if (!where) return { total: 0, cards: [] };
  const full: Prisma.PropertyWhereInput = { AND: [where, { publishedAt: { gt: since } }] };
  const [total, rows] = await Promise.all([
    db.property.count({ where: full }),
    db.property.findMany({ where: full, orderBy: { publishedAt: "desc" }, take, select: { id: true } }),
  ]);
  return { total, cards: await getCardsByIds(rows.map((r) => r.id)) };
}

async function deliver(
  search: { id: string; name: string; channel: string; filters: unknown; user: { id: string; email: string; fullName: string | null } },
  total: number,
  cards: Awaited<ReturnType<typeof getCardsByIds>>,
) {
  const f = search.filters as SavedFilters;
  const title = total === 1 ? `Nuevo aviso para «${search.name}»` : `${total} avisos nuevos para «${search.name}»`;
  await notify(search.user.id, { type: "alert.match", title, body: cards[0]?.title, url: f.url });
  if (search.channel === "EMAIL") {
    await sendEmail({
      to: search.user.email,
      subject: title,
      html: brandEmail({
        heading: title,
        intro: `Hola${search.user.fullName ? ` ${search.user.fullName.split(" ")[0]}` : ""}, se publicó en Spropio lo que estás buscando.`,
        items: cards.map((c) => ({ title: c.title, price: formatUSD(c.price), subtitle: c.canton, url: `/inmueble/${c.slug}`, image: c.image })),
        cta: { label: total > cards.length ? `Ver los ${total} avisos` : "Ver la búsqueda", url: f.url },
        footer: "Puedes cambiar la frecuencia o borrar esta alerta en Mi cuenta → Alertas.",
      }),
    });
  }
  await db.savedSearch.update({ where: { id: search.id }, data: { lastNotifiedAt: new Date() } });
}

/** Resúmenes diarios y semanales (los llama la tarea programada). */
export async function runDigestAlerts() {
  const now = Date.now();
  const searches = await db.savedSearch.findMany({
    where: { frequency: { in: ["DIARIA", "SEMANAL"] }, user: { active: true } },
    include: { user: { select: { id: true, email: true, fullName: true } } },
    take: 5000,
  });
  let sent = 0;
  for (const s of searches) {
    const since = s.lastNotifiedAt ?? s.createdAt;
    const period = s.frequency === "SEMANAL" ? 7 : 1;
    // Margen de 1 h para que la tarea diaria no se salte un día por segundos.
    if (now - since.getTime() < period * 86_400_000 - 3_600_000) continue;
    const { total, cards } = await findNewMatches(s.filters as SavedFilters, since);
    if (total > 0) {
      await deliver(s, total, cards);
      sent++;
    }
  }
  return { checked: searches.length, sent };
}

/** Alertas inmediatas: se llama cuando un aviso se publica por primera vez. */
export async function runInstantAlerts(propertyId: string) {
  const property = await db.property.findUnique({ where: { id: propertyId }, select: { status: true, publisherId: true } });
  if (property?.status !== "PUBLICADO") return 0;
  const searches = await db.savedSearch.findMany({
    where: { frequency: "INMEDIATA", user: { active: true }, userId: { not: property.publisherId } },
    include: { user: { select: { id: true, email: true, fullName: true } } },
    take: 2000,
  });
  let sent = 0;
  for (const s of searches) {
    const where = await savedSearchWhere(s.filters as SavedFilters);
    if (!where) continue;
    const hit = await db.property.count({ where: { AND: [where, { id: propertyId }] } });
    if (hit) {
      await deliver(s, 1, await getCardsByIds([propertyId]));
      sent++;
    }
  }
  return sent;
}

/** Programa las alertas inmediatas para después de responder (no demora la acción del usuario). */
export function scheduleInstantAlerts(propertyId: string) {
  after(() => runInstantAlerts(propertyId).then(() => undefined, (e) => console.error("alertas", e)));
}
