"use server";

import { z } from "zod";
import { getCardsByIds } from "@/lib/queries/listings";

/** Tarjetas para listas guardadas en el navegador (favoritos sin cuenta, vistos recientemente). */
export async function getListingsByIds(ids: string[]) {
  const parsed = z.array(z.string().min(1).max(40)).max(50).safeParse(ids);
  if (!parsed.success) return [];
  return getCardsByIds(parsed.data);
}
