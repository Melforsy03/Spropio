import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

// Configuración editable desde /admin/configuracion (tabla `settings`, una fila JSON por grupo).
export type SiteSettings = {
  contact: { whatsapp: string; phone: string; email: string };
  social: { facebook: string; instagram: string; tiktok: string };
  listings: { moderationRequired: boolean; defaultDurationDays: number };
  credit: { bankRate: number; biessRate: number };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  contact: { whatsapp: "593990000000", phone: "+593 99 000 0000", email: "hola@spropio.com" },
  social: { facebook: "", instagram: "", tiktok: "" },
  listings: { moderationRequired: true, defaultDurationDays: 60 },
  credit: { bankRate: 9.5, biessRate: 7.9 },
};

export const SETTINGS_TAG = "settings";

/** Se cachea entre requests; `saveSettings` invalida la etiqueta. */
export const getSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const rows = await db.setting.findMany({ where: { key: { in: Object.keys(DEFAULT_SETTINGS) } } });
    const out = structuredClone(DEFAULT_SETTINGS) as Record<string, object>;
    for (const r of rows) out[r.key] = { ...out[r.key], ...(r.value as object) };
    return out as SiteSettings;
  },
  ["site-settings"],
  { tags: [SETTINGS_TAG], revalidate: 3600 },
);
