"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { attempt, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { filtersToUrl } from "@/lib/search/filters";
import { resolveSearch, splitSearchUrl } from "@/lib/search/resolve";
import { AlertFrequency } from "@/generated/prisma/enums";

const MAX_SEARCHES = 20;

async function me() {
  const u = await getCurrentUser();
  if (!u) throw new Error("Ingresa para guardar búsquedas.");
  return u;
}

/** Guarda la búsqueda actual. La URL se normaliza (sin página, orden ni vista de mapa). */
export async function saveSearch(url: string, name: string, frequency: AlertFrequency): Promise<ActionResult> {
  return attempt(async () => {
    const u = await me();
    z.enum(AlertFrequency).parse(frequency);
    const parts = splitSearchUrl(url);
    const resolved = parts ? await resolveSearch(parts.route, parts.query) : null;
    if (!resolved) throw new Error("Esta búsqueda no es válida.");
    const clean = filtersToUrl({ ...resolved.filters, page: 1, sort: "relevancia", view: "lista" }, { page: 1 });
    const label = name.trim().slice(0, 80) || resolved.title;

    const count = await db.savedSearch.count({ where: { userId: u.id } });
    const dup = await db.savedSearch.findFirst({ where: { userId: u.id, filters: { path: ["url"], equals: clean } }, select: { id: true } });
    if (dup) {
      await db.savedSearch.update({ where: { id: dup.id }, data: { name: label, frequency } });
    } else {
      if (count >= MAX_SEARCHES) throw new Error(`Puedes guardar hasta ${MAX_SEARCHES} búsquedas. Borra alguna en Mi cuenta → Alertas.`);
      // lastNotifiedAt = ahora: solo se avisará de lo que se publique desde este momento.
      await db.savedSearch.create({ data: { userId: u.id, name: label, filters: { url: clean, title: resolved.title }, frequency, lastNotifiedAt: new Date() } });
    }
    revalidatePath("/cuenta/alertas");
  });
}

export async function updateSearchFrequency(id: string, frequency: AlertFrequency): Promise<ActionResult> {
  return attempt(async () => {
    const u = await me();
    z.enum(AlertFrequency).parse(frequency);
    const r = await db.savedSearch.updateMany({ where: { id, userId: u.id }, data: { frequency } });
    if (!r.count) throw new Error("Búsqueda no encontrada.");
    revalidatePath("/cuenta/alertas");
  });
}

export async function deleteSearch(id: string): Promise<ActionResult> {
  return attempt(async () => {
    const u = await me();
    await db.savedSearch.deleteMany({ where: { id, userId: u.id } });
    revalidatePath("/cuenta/alertas");
  });
}

/** Marca como leídas las notificaciones del usuario (Mi cuenta). */
export async function markMyNotificationsRead(): Promise<ActionResult> {
  return attempt(async () => {
    const u = await me();
    await db.notification.updateMany({ where: { userId: u.id, readAt: null }, data: { readAt: new Date() } });
    revalidatePath("/cuenta", "layout");
  });
}
