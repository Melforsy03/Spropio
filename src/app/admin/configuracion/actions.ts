"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { assertRole, audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { SETTINGS_TAG } from "@/lib/settings";

export type SettingsFormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

const optUrl = z.union([z.literal(""), z.url("URL no válida").startsWith("https://", "Debe empezar con https://")]);

const schema = z.object({
  contact: z.object({
    whatsapp: z
      .string()
      .trim()
      .transform((v) => v.replace(/\D/g, ""))
      .refine((v) => /^5939\d{8}$/.test(v), "Formato 5939XXXXXXXX (código de país sin +)"),
    phone: z.string().trim().min(7, "Teléfono no válido").max(25),
    email: z.email("Correo no válido"),
  }),
  social: z.object({ facebook: optUrl, instagram: optUrl, tiktok: optUrl }),
  listings: z.object({
    moderationRequired: z.boolean(),
    defaultDurationDays: z.coerce.number().int().min(7, "Mínimo 7 días").max(365, "Máximo 365 días"),
  }),
  credit: z.object({
    bankRate: z.coerce.number().min(0).max(30, "Tasa no válida"),
    biessRate: z.coerce.number().min(0).max(30, "Tasa no válida"),
  }),
});

export async function saveSettings(_prev: SettingsFormState, form: FormData): Promise<SettingsFormState> {
  const user = await assertRole(["SUPERADMIN"]);
  const g = (k: string) => String(form.get(k) ?? "");
  const parsed = schema.safeParse({
    contact: { whatsapp: g("contact.whatsapp"), phone: g("contact.phone"), email: g("contact.email") },
    social: { facebook: g("social.facebook"), instagram: g("social.instagram"), tiktok: g("social.tiktok") },
    listings: { moderationRequired: form.get("listings.moderationRequired") === "on", defaultDurationDays: g("listings.defaultDurationDays") },
    credit: { bankRate: g("credit.bankRate").replace(",", "."), biessRate: g("credit.biessRate").replace(",", ".") },
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[i.path.join(".")] ??= i.message;
    return { errors, message: "Revisa los campos marcados." };
  }

  await db.$transaction(
    Object.entries(parsed.data).map(([key, value]) => db.setting.upsert({ where: { key }, update: { value }, create: { key, value } })),
  );
  await audit(user.id, "settings.update", "setting", undefined, parsed.data);
  updateTag(SETTINGS_TAG);
  revalidatePath("/", "layout");
  return { ok: true, message: "Configuración guardada. El sitio ya muestra los datos nuevos." };
}
