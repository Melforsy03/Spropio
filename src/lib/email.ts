import "server-only";

// Envío de correos con Resend (API HTTP, sin SDK). Si no hay RESEND_API_KEY, no se envía nada y la
// app sigue funcionando con las notificaciones del panel (ver README → Producción).

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const emailEnabled = () => !!process.env.RESEND_API_KEY;

export async function sendEmail({ to, subject, html, text }: { to: string; subject: string; html: string; text?: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Spropio <avisos@spropio.com>", to, subject, html, text }),
    });
    if (!res.ok) console.error("resend", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("resend", e);
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const abs = (url: string) => (url.startsWith("http") ? url : `${SITE}${url}`);

export type EmailItem = { title: string; subtitle?: string; price?: string; url: string; image?: string };

/** Plantilla de marca: encabezado negro, contenido claro, botón naranja. Estilos en línea para clientes de correo. */
export function brandEmail({ heading, intro, items = [], cta, footer }: { heading: string; intro?: string; items?: EmailItem[]; cta?: { label: string; url: string }; footer?: string }) {
  const rows = items
    .map(
      (i) => `<tr><td style="padding:12px 0;border-bottom:1px solid #eee">
        <a href="${esc(abs(i.url))}" style="text-decoration:none;color:#111">
          ${i.image ? `<img src="${esc(abs(i.image))}" width="120" height="90" alt="" style="float:left;margin-right:14px;border-radius:8px;object-fit:cover">` : ""}
          <div style="font-weight:700;font-size:15px">${esc(i.title)}</div>
          ${i.price ? `<div style="color:#F26B1D;font-weight:800;font-size:16px;margin-top:2px">${esc(i.price)}</div>` : ""}
          ${i.subtitle ? `<div style="color:#666;font-size:13px;margin-top:2px">${esc(i.subtitle)}</div>` : ""}
        </a></td></tr>`,
    )
    .join("");
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f6f6f4;font-family:Arial,Helvetica,sans-serif;color:#111">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" style="max-width:600px;background:#fff;border-radius:16px;overflow:hidden">
      <tr><td style="background:#111;padding:20px 28px;font-size:24px;font-weight:800;color:#fff"><span style="color:#F26B1D">s</span>propio<span style="color:#F26B1D">.</span>com</td></tr>
      <tr><td style="padding:28px">
        <h1 style="margin:0 0 8px;font-size:22px">${esc(heading)}</h1>
        ${intro ? `<p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.5">${esc(intro)}</p>` : ""}
        ${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>` : ""}
        ${cta ? `<p style="margin:24px 0 0"><a href="${esc(abs(cta.url))}" style="display:inline-block;background:#F26B1D;color:#fff;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:999px">${esc(cta.label)}</a></p>` : ""}
      </td></tr>
      <tr><td style="padding:16px 28px;background:#fafafa;color:#888;font-size:12px">${esc(footer ?? "Recibes este correo por tu cuenta en Spropio.")}</td></tr>
    </table>
  </td></tr></table></body></html>`;
}
