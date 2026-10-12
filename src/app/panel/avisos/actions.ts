"use server";

import { attempt, type ActionResult } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PropertyFormState } from "@/app/admin/propiedades/actions";
import { ACTIVE_STATUSES, getUsage, isAdvertiser, listingScope } from "@/lib/advertiser";
import { audit, getCurrentUser, isStaff, type CurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildListingData, fieldErrors, forCreate, listingSchema, readForm, statusDates, uniqueSlug } from "@/lib/property-input";
import { scheduleInstantAlerts } from "@/lib/alerts";
import { getSettings } from "@/lib/settings";
import { slugify } from "@/lib/slug";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { FeaturedLevel, ListingStatus } from "@/generated/prisma/enums";

class PanelError extends Error {}

async function advertiser() {
  const u = await getCurrentUser();
  if (!u) throw new PanelError("Tu sesión expiró. Vuelve a ingresar.");
  if (!isAdvertiser(u.role)) throw new PanelError("Activa tu cuenta de anunciante para publicar.");
  return u;
}

async function ownListing(u: CurrentUser, id: string) {
  const p = await db.property.findFirst({
    where: { id, ...listingScope(u) },
    select: { id: true, slug: true, status: true, title: true, description: true, typeId: true, cantonId: true, publishedAt: true, expiresAt: true, soldAt: true, featuredLevel: true, _count: { select: { media: true } } },
  });
  if (!p) throw new PanelError("No encontramos este aviso en tu cuenta.");
  return p;
}

function refresh(id?: string, slug?: string) {
  revalidatePath("/panel", "layout");
  if (id) revalidatePath(`/panel/avisos/${id}`);
  revalidatePath("/admin/moderacion");
  revalidatePath("/admin/propiedades");
  revalidatePath("/");
  if (slug) revalidatePath(`/inmueble/${slug}`);
}

/** ¿Queda cupo en el plan para un aviso activo más? (el staff no tiene límite) */
async function assertQuota(u: CurrentUser, excludeId?: string) {
  if (isStaff(u.role)) return;
  const usage = await getUsage(u);
  const current = await db.property.count({ where: { ...usage.owner, status: { in: ACTIVE_STATUSES }, ...(excludeId ? { id: { not: excludeId } } : {}) } });
  if (current >= usage.plan.maxActiveListings) {
    throw new PanelError(
      `Tu plan ${usage.plan.name} permite ${usage.plan.maxActiveListings} ${usage.plan.maxActiveListings === 1 ? "aviso activo" : "avisos activos"}. Pausa otro aviso o mejora tu plan.`,
    );
  }
}

/** Estado al que pasa un aviso enviado: revisión o publicado, según la configuración. */
async function submitStatus(): Promise<ListingStatus> {
  const { listings } = await getSettings();
  return listings.moderationRequired ? "EN_REVISION" : "PUBLICADO";
}

// ───────────────────────── Guardar (asistente) ─────────────────────────

export async function saveListing(id: string | null, _prev: PropertyFormState, form: FormData): Promise<PropertyFormState> {
  let u: CurrentUser;
  try {
    u = await advertiser();
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Sesión no válida." };
  }
  const intent = String(form.get("intent") ?? "guardar");

  const parsed = listingSchema.safeParse(readForm(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Revisa los campos marcados." };
  const built = await buildListingData(parsed.data, form);
  if (!built.data) return { errors: built.errors, message: "Revisa los campos marcados." };

  // ── Alta: siempre como borrador; las fotos se suben en el paso siguiente.
  if (!id) {
    const drafts = await db.property.count({ where: { publisherId: u.id, status: "BORRADOR" } });
    if (drafts >= 20 && !isStaff(u.role)) return { message: "Tienes demasiados borradores. Elimina o publica alguno antes de crear otro." };
    const created = await db.property.create({
      data: {
        ...forCreate(built.data, built.amenityIds),
        slug: await uniqueSlug(parsed.data.title, slugify),
        status: "BORRADOR",
        publisher: { connect: { id: u.id } },
        ...(u.agencyId ? { agency: { connect: { id: u.agencyId } } } : {}),
      },
      select: { id: true },
    });
    await audit(u.id, "listing.create", "property", created.id);
    refresh();
    redirect(`/panel/avisos/${created.id}?paso=6`);
  }

  // ── Edición
  let prev;
  try {
    prev = await ownListing(u, id);
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Aviso no encontrado." };
  }

  let status: ListingStatus = prev.status;
  let message = "Cambios guardados.";
  const { listings } = await getSettings();

  if (intent === "enviar" && ["BORRADOR", "RECHAZADO", "PAUSADO", "VENCIDO"].includes(prev.status)) {
    if (prev._count.media < 1) return { message: "Sube al menos una foto antes de enviar el aviso." };
    try {
      await assertQuota(u, id);
    } catch (e) {
      return { message: e instanceof Error ? e.message : "Sin cupo." };
    }
    status = await submitStatus();
    message = status === "EN_REVISION" ? "¡Listo! Enviamos tu aviso a revisión. Te avisaremos cuando esté publicado." : "¡Tu aviso ya está publicado!";
  } else if (listings.moderationRequired && prev.status === "PUBLICADO" && !isStaff(u.role)) {
    // Cambios de fondo en un aviso ya aprobado vuelven a revisión (evita aprobar algo y luego cambiarlo).
    const d = parsed.data;
    const material = d.title !== prev.title || d.description !== prev.description || d.typeId !== prev.typeId || d.cantonId !== prev.cantonId;
    if (material) {
      status = "EN_REVISION";
      message = "Cambios guardados. Como modificaste datos principales, el aviso vuelve a revisión.";
    }
  }

  const { plan } = await getUsage(u);
  await db.property.update({
    where: { id },
    data: { ...built.data, status, ...(await statusDates(status, prev, plan.listingDurationDays)) },
  });
  await audit(u.id, intent === "enviar" ? "listing.submit" : "listing.update", "property", id, status !== prev.status ? { from: prev.status, to: status } : undefined);
  if (status === "PUBLICADO" && !prev.publishedAt) scheduleInstantAlerts(id);
  refresh(id, prev.slug);
  return { ok: true, message };
}

// ───────────────────────── Acciones rápidas ─────────────────────────

const ALLOWED: Partial<Record<ListingStatus, ListingStatus[]>> = {
  // Desde → hacia (lo que el anunciante puede hacer por su cuenta).
  PUBLICADO: ["PAUSADO", "RESERVADO", "VENDIDO", "ALQUILADO"],
  RESERVADO: ["PUBLICADO", "VENDIDO", "ALQUILADO", "PAUSADO"],
  PAUSADO: ["PUBLICADO", "VENDIDO", "ALQUILADO"],
  VENCIDO: ["PUBLICADO"],
  EN_REVISION: ["BORRADOR"],
};

async function _changeListingStatus(id: string, to: ListingStatus) {
  const u = await advertiser();
  const p = await ownListing(u, id);
  if (!ALLOWED[p.status]?.includes(to)) throw new PanelError("Ese cambio de estado no está permitido.");

  let target = to;
  if (to === "PUBLICADO") {
    await assertQuota(u, id);
    // Reactivar un aviso vencido pasa por revisión si la moderación está activa.
    if (p.status === "VENCIDO") target = await submitStatus();
  }
  const { plan } = await getUsage(u);
  await db.property.update({
    where: { id },
    data: {
      status: target,
      ...(await statusDates(target, p.status === "VENCIDO" ? { ...p, expiresAt: null } : p, plan.listingDurationDays)),
      ...(target !== "PUBLICADO" ? { featuredLevel: "NINGUNO" as const } : {}),
    },
  });
  await audit(u.id, "listing.status", "property", id, { from: p.status, to: target });
  refresh(id, p.slug);
}

/** Destacar con los cupos del plan. */
async function _setListingFeatured(id: string, level: FeaturedLevel) {
  const u = await advertiser();
  const p = await ownListing(u, id);
  if (level !== "NINGUNO") {
    if (p.status !== "PUBLICADO") throw new PanelError("Solo puedes destacar avisos publicados.");
    if (!isStaff(u.role)) {
      const usage = await getUsage(u);
      const used = level === "DESTACADO" ? usage.featured : usage.superFeatured;
      const slots = level === "DESTACADO" ? usage.plan.featuredSlots : usage.plan.superFeaturedSlots;
      const already = p.featuredLevel === level ? 1 : 0;
      if (used - already >= slots) {
        throw new PanelError(slots === 0 ? `Tu plan ${usage.plan.name} no incluye avisos destacados.` : `Ya usaste tus ${slots} cupos de ${level === "DESTACADO" ? "destacado" : "súper destacado"}.`);
      }
    }
  }
  await db.property.update({ where: { id }, data: { featuredLevel: level, featuredUntil: null } });
  await audit(u.id, "listing.featured", "property", id, { level });
  refresh(id, p.slug);
}

async function _deleteListing(id: string) {
  const u = await advertiser();
  const p = await ownListing(u, id);
  const media = await db.propertyMedia.findMany({ where: { propertyId: id }, select: { publicId: true } });
  const paths = media.map((m) => m.publicId).filter((x): x is string => !!x);
  if (paths.length) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.storage.from("media").remove(paths);
    if (error) console.error("storage.remove", error);
  }
  await db.property.delete({ where: { id } });
  await audit(u.id, "listing.delete", "property", id, { title: p.title });
  refresh(undefined, p.slug);
  redirect("/panel/avisos?eliminado=1");
}

/** Para un CLIENTE que quiere publicar: pasa a dueño directo (o agente). */
async function _becomeAdvertiser(role: "PROPIETARIO" | "AGENTE") {
  const u = await getCurrentUser();
  if (!u) throw new PanelError("Ingresa para continuar.");
  if (u.role !== "CLIENTE") return;
  await db.profile.update({ where: { id: u.id }, data: { role } });
  await audit(u.id, "user.become_advertiser", "profile", u.id, { role });
  revalidatePath("/panel", "layout");
  redirect("/panel/avisos/nuevo");
}


export async function changeListingStatus(id: string, to: ListingStatus): Promise<ActionResult> {
  return attempt(() => _changeListingStatus(id, to));
}

export async function setListingFeatured(id: string, level: FeaturedLevel): Promise<ActionResult> {
  return attempt(() => _setListingFeatured(id, level));
}

export async function deleteListing(id: string): Promise<ActionResult> {
  return attempt(() => _deleteListing(id));
}

export async function becomeAdvertiser(role: "PROPIETARIO" | "AGENTE"): Promise<ActionResult> {
  return attempt(() => _becomeAdvertiser(role));
}
