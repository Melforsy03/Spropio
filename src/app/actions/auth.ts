"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, getCurrentUser, isStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { createSupabaseServer } from "@/lib/supabase/server";

export type AuthFormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Solo rutas internas: evita redirecciones abiertas con ?next=https://otro-sitio. */
function safeNext(next: FormDataEntryValue | null) {
  const s = typeof next === "string" ? next : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "";
}

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}

/** Traduce los errores más comunes de Supabase Auth. */
function authMessage(code?: string, fallback?: string) {
  switch (code) {
    case "invalid_credentials":
      return "Correo o contraseña incorrectos.";
    case "email_not_confirmed":
      return "Aún no confirmas tu correo. Revisa tu bandeja de entrada (y la carpeta de spam).";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Demasiados intentos. Espera unos minutos y vuelve a intentarlo.";
    case "weak_password":
      return "La contraseña es muy débil. Usa al menos 8 caracteres con letras y números.";
    case "user_banned":
      return "Esta cuenta está suspendida. Escríbenos si crees que es un error.";
    case "email_address_invalid":
      return "Ese correo no es válido. Revisa que esté bien escrito.";
    case "email_address_not_authorized":
      // Servidor de correo por defecto de Supabase: solo envía a miembros del equipo (ver README → Producción).
      return "Por ahora no podemos enviar el correo de confirmación a esa dirección. Escríbenos por WhatsApp.";
    case "user_already_exists":
      return "Ya existe una cuenta con ese correo. Ingresa o recupera tu contraseña.";
    case "same_password":
      return "La nueva contraseña debe ser distinta de la anterior.";
    default:
      return fallback ?? "No pudimos completar la operación. Inténtalo de nuevo.";
  }
}

const email = z.string().trim().toLowerCase().email("Correo no válido").max(120);
const password = z
  .string()
  .min(8, "Mínimo 8 caracteres")
  .max(72, "Máximo 72 caracteres")
  .regex(/[A-Za-z]/, "Incluye al menos una letra")
  .regex(/\d/, "Incluye al menos un número");

// ─────────────────────────── Ingresar ───────────────────────────

export async function signIn(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const values = { email: String(form.get("email") ?? "") };
  const parsed = z.object({ email, password: z.string().min(1, "Ingresa tu contraseña") }).safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { message: authMessage(error.code, error.message), values };

  const profile = await db.profile.findUnique({ where: { id: data.user.id }, select: { active: true } });
  if (profile && !profile.active) {
    await supabase.auth.signOut();
    return { message: authMessage("user_banned"), values };
  }

  const next = safeNext(form.get("next"));
  if (next) redirect(next);
  const user = await getCurrentUser();
  redirect(user && isStaff(user.role) ? "/admin" : user && ["PROPIETARIO", "AGENTE", "INMOBILIARIA"].includes(user.role) ? "/panel" : "/cuenta");
}

// ─────────────────────────── Registro ───────────────────────────

const phoneEc = /^(\+?593|0)?9\d{8}$/;

const signUpSchema = z.object({
  fullName: z.string().trim().min(3, "Ingresa tu nombre y apellido").max(80),
  email,
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .refine((v) => phoneEc.test(v), "Celular no válido (ej.: 0991234567)"),
  password,
  intent: z.enum(["CLIENTE", "PROPIETARIO", "AGENTE"]),
  terms: z.literal(true, { error: "Debes aceptar los términos y la política de privacidad" }),
  marketing: z.boolean(),
});

export async function signUp(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const values = {
    fullName: String(form.get("fullName") ?? ""),
    email: String(form.get("email") ?? ""),
    phone: String(form.get("phone") ?? ""),
    intent: String(form.get("intent") ?? "CLIENTE"),
  };
  const parsed = signUpSchema.safeParse({
    fullName: form.get("fullName"),
    email: form.get("email"),
    phone: form.get("phone"),
    password: form.get("password"),
    intent: form.get("intent"),
    terms: form.get("terms") === "on",
    marketing: form.get("marketing") === "on",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const d = parsed.data;

  const supabase = await createSupabaseServer();
  const next = safeNext(form.get("next")) || (d.intent === "CLIENTE" ? "/cuenta" : "/panel");
  const { data, error } = await supabase.auth.signUp({
    email: d.email,
    password: d.password,
    options: {
      data: { full_name: d.fullName },
      emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { message: authMessage(error.code, error.message), values };

  // Si el correo ya existe, Supabase devuelve un usuario "ofuscado" sin identidades.
  if (!data.user || data.user.identities?.length === 0) {
    return { message: "Ya existe una cuenta con ese correo. Ingresa o recupera tu contraseña.", values };
  }

  // El trigger handle_new_user ya creó el perfil; completamos los datos del registro.
  await db.profile.update({
    where: { id: data.user.id },
    data: {
      fullName: d.fullName,
      phone: d.phone,
      whatsapp: d.phone,
      role: d.intent,
      acceptedTermsAt: new Date(),
      marketingConsent: d.marketing,
    },
  });
  await audit(data.user.id, "user.signup", "profile", data.user.id, { role: d.intent });

  // Con confirmación de correo activada no hay sesión hasta que el usuario hace clic en el enlace.
  if (!data.session) {
    return { ok: true, message: `Te enviamos un enlace de confirmación a ${d.email}. Ábrelo para activar tu cuenta.` };
  }
  redirect(next);
}

// ─────────────────────────── Recuperar contraseña ───────────────────────────

export async function requestPasswordReset(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const values = { email: String(form.get("email") ?? "") };
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { errors: { email: parsed.error.issues[0].message }, values };

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${SITE_URL}/auth/callback?next=/nueva-clave`,
  });
  if (error && error.code?.startsWith("over_")) return { message: authMessage(error.code), values };

  // Misma respuesta exista o no la cuenta (no revelamos qué correos están registrados).
  return { ok: true, message: `Si ${parsed.data} tiene una cuenta, recibirás un enlace para crear una nueva contraseña.` };
}

export async function updatePassword(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = z
    .object({ password, confirm: z.string() })
    .refine((d) => d.password === d.confirm, { message: "Las contraseñas no coinciden", path: ["confirm"] })
    .safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createSupabaseServer();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { message: "El enlace venció. Solicita uno nuevo desde «¿Olvidaste tu contraseña?»." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { message: authMessage(error.code, error.message) };

  await audit(claims.claims.sub, "user.password_change", "profile", claims.claims.sub);
  return { ok: true, message: "Tu contraseña se actualizó." };
}

// ─────────────────────────── Salir ───────────────────────────

export async function signOut() {
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  redirect("/");
}
