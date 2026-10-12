// Utilidades de contacto. Los datos de Spropio (WhatsApp, teléfono, correo) viven en la tabla
// `settings` y se editan en /admin/configuracion (ver src/lib/settings.ts).

/** Normaliza un número ecuatoriano (09xxxxxxxx, +593 9…) al formato de wa.me (5939xxxxxxxx). */
export function normalizeEcPhone(phone?: string | null) {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("593")) return digits;
  if (digits.startsWith("0")) return `593${digits.slice(1)}`;
  return digits.length === 9 ? `593${digits}` : digits;
}

export function whatsappLink(phone: string | null | undefined, message: string) {
  const number = normalizeEcPhone(phone) ?? "";
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
