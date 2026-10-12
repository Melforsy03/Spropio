// Datos de contacto de Spropio. En la Fase 3 se leerán de la tabla `settings` (editable desde el admin).
export const SPROPIO_WHATSAPP = "593990000000";
export const SPROPIO_PHONE = "+593 99 000 0000";
export const SPROPIO_EMAIL = "hola@spropio.com";

/** Normaliza un número ecuatoriano (09xxxxxxxx, +593 9…) al formato de wa.me (5939xxxxxxxx). */
export function normalizeEcPhone(phone?: string | null) {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("593")) return digits;
  if (digits.startsWith("0")) return `593${digits.slice(1)}`;
  return digits.length === 9 ? `593${digits}` : digits;
}

export function whatsappLink(phone: string | null | undefined, message: string) {
  const number = normalizeEcPhone(phone) ?? SPROPIO_WHATSAPP;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
