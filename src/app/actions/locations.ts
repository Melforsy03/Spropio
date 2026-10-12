"use server";

import { db } from "@/lib/db";

// Selects encadenados de ubicación (datos públicos del INEC): provincia → cantón → parroquia / sector.

export async function getCantonOptions(provinceId: number) {
  if (!Number.isInteger(provinceId)) return [];
  return db.canton.findMany({ where: { provinceId }, orderBy: { name: "asc" }, select: { id: true, name: true, latitude: true, longitude: true } });
}

export async function getLocationOptions(cantonId: number) {
  if (!Number.isInteger(cantonId)) return { parishes: [], sectors: [] };
  const [parishes, sectors] = await Promise.all([
    db.parish.findMany({ where: { cantonId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.sector.findMany({ where: { cantonId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return { parishes, sectors };
}
