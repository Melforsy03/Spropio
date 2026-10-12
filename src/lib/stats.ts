import "server-only";
import { db } from "@/lib/db";

export type StatEvent = "view" | "contact" | "whatsapp" | "phone";

const COLUMN: Record<StatEvent, string> = {
  view: "views",
  contact: "contacts",
  whatsapp: "whatsappClicks",
  phone: "phoneClicks",
};

/** Suma 1 al contador diario de la propiedad (y a los totales desnormalizados). */
export async function recordStat(propertyId: string, event: StatEvent) {
  const col = COLUMN[event];
  // `col` sale de una lista fija, no de la entrada del usuario.
  await db.$executeRawUnsafe(
    `INSERT INTO property_stats_daily ("propertyId", "date", "${col}")
     VALUES ($1, (now() AT TIME ZONE 'America/Guayaquil')::date, 1)
     ON CONFLICT ("propertyId", "date") DO UPDATE SET "${col}" = property_stats_daily."${col}" + 1`,
    propertyId,
  );
  if (event === "view") await db.property.update({ where: { id: propertyId }, data: { viewsCount: { increment: 1 } } });
  if (event !== "view") await db.property.update({ where: { id: propertyId }, data: { contactsCount: { increment: 1 } } });
}
