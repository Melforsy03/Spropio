"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export type ProfileFormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

const schema = z.object({
  fullName: z.string().trim().min(3, "Ingresa tu nombre y apellido").max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .refine((v) => v === "" || /^(\+?593|0)?9\d{8}$/.test(v), "Celular no válido (ej.: 0991234567)"),
  marketingConsent: z.boolean(),
});

export async function updateProfile(_prev: ProfileFormState, form: FormData): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Tu sesión expiró. Vuelve a ingresar." };
  const parsed = schema.safeParse({ fullName: form.get("fullName"), phone: form.get("phone"), marketingConsent: form.get("marketingConsent") === "on" });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { errors };
  }
  const phone = parsed.data.phone || null;
  await db.profile.update({ where: { id: user.id }, data: { fullName: parsed.data.fullName, phone, whatsapp: phone, marketingConsent: parsed.data.marketingConsent } });
  await audit(user.id, "user.profile_update", "profile", user.id);
  revalidatePath("/cuenta");
  return { ok: true, message: "Datos actualizados." };
}
