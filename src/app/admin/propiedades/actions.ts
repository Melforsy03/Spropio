"use server";

import { attempt, type ActionResult } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ADMIN_ROLES, AuthError, assertRole, audit, getCurrentUser, isAdmin } from "@/lib/auth";
import { getPlan, listingScope } from "@/lib/advertiser";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { Prisma } from "@/generated/prisma/client";
import type { FeaturedLevel, ListingStatus } from "@/generated/prisma/enums";
import { scheduleInstantAlerts } from "@/lib/alerts";
import { notifyStatus } from "@/lib/notifications";
import { adminPropertySchema, buildListingData, fieldErrors, forCreate, readForm, statusDates, uniqueSlug } from "@/lib/property-input";

export type PropertyFormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

function revalidatePublic(slug?: string) {
  revalidatePath("/");
  if (slug) revalidatePath(`/inmueble/${slug}`);
  revalidatePath("/admin/propiedades");
  revalidatePath("/panel", "layout");
}

// ───────────────────────── Guardar ─────────────────────────

export async function saveProperty(id: string | null, _prev: PropertyFormState, form: FormData): Promise<PropertyFormState> {
  let user;
  try {
    user = await assertRole(ADMIN_ROLES);
  } catch (e) {
    return { message: e instanceof AuthError ? e.message : "Sesión no válida." };
  }

  const parsed = adminPropertySchema.safeParse(readForm(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Revisa los campos marcados." };
  const d = parsed.data;

  const built = await buildListingData(d, form);
  const errors: Record<string, string> = { ...built.errors };
  let publisherId = user.id;
  if (d.publisherEmail) {
    const publisher = await db.profile.findUnique({ where: { email: d.publisherEmail.toLowerCase() }, select: { id: true } });
    if (!publisher) errors.publisherEmail = "No existe un usuario con ese correo";
    else publisherId = publisher.id;
  }
  if (Object.keys(errors).length || !built.data) return { errors, message: "Revisa los campos marcados." };

  const admin = {
    featuredLevel: d.featuredLevel,
    featuredUntil: d.featuredLevel === "NINGUNO" ? null : (d.featuredUntil ?? null),
    pinnedHome: d.pinnedHome,
    expiresAt: d.expiresAt ?? null,
    metaTitle: d.metaTitle ?? null,
    metaDescription: d.metaDescription ?? null,
    agency: d.agencyId ? { connect: { id: d.agencyId } } : { disconnect: true },
    publisher: { connect: { id: publisherId } },
  } satisfies Prisma.PropertyUpdateInput;

  if (id) {
    const prev = await db.property.findUnique({ where: { id }, select: { slug: true, status: true, publishedAt: true, expiresAt: true, soldAt: true, verified: true } });
    if (!prev) return { message: "El inmueble ya no existe." };
    const updated = await db.property.update({
      where: { id },
      data: {
        ...built.data,
        ...admin,
        status: d.status,
        ...(await statusDates(d.status, prev)),
        ...(d.expiresAt ? { expiresAt: d.expiresAt } : {}),
        verified: d.verified,
        verifiedAt: d.verified && !prev.verified ? new Date() : d.verified ? undefined : null,
      },
      select: { slug: true },
    });
    await audit(user.id, "property.update", "property", id, { status: d.status !== prev.status ? [prev.status, d.status] : undefined });
    if (d.status !== prev.status) await notifyStatus(id, d.status);
    if (d.status === "PUBLICADO" && !prev.publishedAt) scheduleInstantAlerts(id);
    revalidatePublic(updated.slug);
    return { ok: true, message: "Cambios guardados." };
  }

  const created = await db.property.create({
    data: {
      ...forCreate(built.data, built.amenityIds),
      ...admin,
      agency: d.agencyId ? { connect: { id: d.agencyId } } : undefined,
      slug: await uniqueSlug(d.title, slugify),
      status: d.status,
      ...(await statusDates(d.status)),
      ...(d.expiresAt ? { expiresAt: d.expiresAt } : {}),
      verified: d.verified,
      verifiedAt: d.verified ? new Date() : null,
    },
    select: { id: true },
  });
  await audit(user.id, "property.create", "property", created.id, { status: d.status });
  if (d.status === "PUBLICADO") scheduleInstantAlerts(created.id);
  revalidatePublic();
  redirect(`/admin/propiedades/${created.id}?creado=1#fotos`);
}

// ───────────────────────── Acciones rápidas ─────────────────────────

async function guard() {
  return assertRole(ADMIN_ROLES);
}

async function _setPropertyStatus(id: string, status: ListingStatus, reason?: string) {
  const user = await guard();
  const prev = await db.property.findUnique({ where: { id }, select: { status: true, publishedAt: true, expiresAt: true, soldAt: true, slug: true } });
  if (!prev) throw new Error("El inmueble ya no existe.");
  if (status === "RECHAZADO" && !reason?.trim()) throw new Error("Indica el motivo del rechazo.");
  await db.property.update({
    where: { id },
    data: {
      status,
      ...(await statusDates(status, prev)),
      ...(status === "RECHAZADO" ? { rejectionReason: reason!.trim().slice(0, 500) } : {}),
    },
  });
  await audit(user.id, `property.status`, "property", id, { from: prev.status, to: status, reason });
  await notifyStatus(id, status, reason);
  if (status === "PUBLICADO" && !prev.publishedAt) scheduleInstantAlerts(id);
  revalidatePublic(prev.slug);
  revalidatePath("/admin/moderacion");
}

async function _setPropertyFeatured(id: string, level: FeaturedLevel) {
  const user = await guard();
  const p = await db.property.update({
    where: { id },
    data: { featuredLevel: level, featuredUntil: level === "NINGUNO" ? null : undefined },
    select: { slug: true },
  });
  await audit(user.id, "property.featured", "property", id, { level });
  revalidatePublic(p.slug);
}

async function _setPropertyVerified(id: string, verified: boolean) {
  const user = await guard();
  const p = await db.property.update({ where: { id }, data: { verified, verifiedAt: verified ? new Date() : null }, select: { slug: true } });
  await audit(user.id, verified ? "property.verify" : "property.unverify", "property", id);
  revalidatePublic(p.slug);
}

async function _deleteProperty(id: string) {
  const user = await guard();
  const p = await db.property.findUnique({ where: { id }, select: { slug: true, title: true, code: true, media: { select: { publicId: true } } } });
  if (!p) return;

  // Fotos en Storage (publicId = ruta dentro del bucket). Las de demostración no tienen ruta.
  const paths = p.media.map((m) => m.publicId).filter((x): x is string => !!x);
  if (paths.length) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.storage.from("media").remove(paths);
    if (error) console.error("storage.remove", error);
  }
  await db.property.delete({ where: { id } });
  await audit(user.id, "property.delete", "property", id, { title: p.title, code: p.code });
  revalidatePublic(p.slug);
  redirect("/admin/propiedades?eliminado=1");
}

// ───────────────────────── Fotos ─────────────────────────

const mediaInput = z.array(
  z.object({
    path: z.string().regex(/^properties\/[a-z0-9]+\/[\w.-]+$/i),
    width: z.number().int().positive().max(10000),
    height: z.number().int().positive().max(10000),
  }),
).max(40);

/** Registra fotos ya subidas a Storage desde el navegador. */
/** Staff, o el anunciante dueño del aviso (o el administrador de su inmobiliaria). */
async function guardListing(propertyId: string) {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Tu sesión expiró. Vuelve a ingresar.");
  if (isAdmin(user.role)) return user;
  const own = await db.property.findFirst({ where: { id: propertyId, ...listingScope(user) }, select: { id: true } });
  if (!own) throw new AuthError("No puedes modificar este aviso.");
  return user;
}

async function _addPropertyMedia(propertyId: string, files: { path: string; width: number; height: number }[]) {
  const user = await guardListing(propertyId);
  const items = mediaInput.parse(files);
  if (items.some((f) => !f.path.startsWith(`properties/${propertyId}/`))) throw new Error("Ruta de archivo no válida.");

  const [count, hasCover] = await Promise.all([
    db.propertyMedia.count({ where: { propertyId } }),
    db.propertyMedia.count({ where: { propertyId, isCover: true } }),
  ]);
  if (!isAdmin(user.role)) {
    const { plan } = await getPlan(user);
    if (count + items.length > plan.maxPhotosPerListing) {
      throw new Error(`Tu plan ${plan.name} permite hasta ${plan.maxPhotosPerListing} fotos por aviso.`);
    }
  }
  const supabase = await createSupabaseServer();
  await db.propertyMedia.createMany({
    data: items.map((f, i) => ({
      propertyId,
      type: "FOTO" as const,
      url: supabase.storage.from("media").getPublicUrl(f.path).data.publicUrl,
      publicId: f.path,
      width: f.width,
      height: f.height,
      sortOrder: count + i,
      isCover: !hasCover && i === 0,
    })),
  });
  await audit(user.id, "property.media_add", "property", propertyId, { count: items.length });
  await revalidateMedia(propertyId);
}

async function _reorderPropertyMedia(propertyId: string, ids: string[]) {
  await guardListing(propertyId);
  await db.$transaction(ids.map((mid, i) => db.propertyMedia.update({ where: { id: mid, propertyId }, data: { sortOrder: i } })));
  await revalidateMedia(propertyId);
}

async function _setPropertyCover(propertyId: string, mediaId: string) {
  await guardListing(propertyId);
  await db.$transaction([
    db.propertyMedia.updateMany({ where: { propertyId }, data: { isCover: false } }),
    db.propertyMedia.update({ where: { id: mediaId, propertyId }, data: { isCover: true } }),
  ]);
  await revalidateMedia(propertyId);
}

async function _deletePropertyMedia(propertyId: string, mediaId: string) {
  const user = await guardListing(propertyId);
  const m = await db.propertyMedia.findUnique({ where: { id: mediaId, propertyId } });
  if (!m) return;
  if (m.publicId) {
    const supabase = await createSupabaseServer();
    await supabase.storage.from("media").remove([m.publicId]);
  }
  await db.propertyMedia.delete({ where: { id: mediaId } });
  // Si era la portada, la siguiente foto pasa a serlo.
  if (m.isCover) {
    const next = await db.propertyMedia.findFirst({ where: { propertyId }, orderBy: { sortOrder: "asc" } });
    if (next) await db.propertyMedia.update({ where: { id: next.id }, data: { isCover: true } });
  }
  await audit(user.id, "property.media_delete", "property", propertyId, { mediaId });
  await revalidateMedia(propertyId);
}

async function revalidateMedia(propertyId: string) {
  const p = await db.property.findUnique({ where: { id: propertyId }, select: { slug: true } });
  revalidatePath(`/admin/propiedades/${propertyId}`);
  revalidatePath(`/panel/avisos/${propertyId}`);
  revalidatePublic(p?.slug);
}

export async function setPropertyStatus(id: string, status: ListingStatus, reason?: string): Promise<ActionResult> {
  return attempt(() => _setPropertyStatus(id, status, reason));
}

export async function setPropertyFeatured(id: string, level: FeaturedLevel): Promise<ActionResult> {
  return attempt(() => _setPropertyFeatured(id, level));
}

export async function setPropertyVerified(id: string, verified: boolean): Promise<ActionResult> {
  return attempt(() => _setPropertyVerified(id, verified));
}

export async function deleteProperty(id: string): Promise<ActionResult> {
  return attempt(() => _deleteProperty(id));
}

export async function addPropertyMedia(propertyId: string, files: { path: string; width: number; height: number }[]): Promise<ActionResult> {
  return attempt(() => _addPropertyMedia(propertyId, files));
}

export async function reorderPropertyMedia(propertyId: string, ids: string[]): Promise<ActionResult> {
  return attempt(() => _reorderPropertyMedia(propertyId, ids));
}

export async function setPropertyCover(propertyId: string, mediaId: string): Promise<ActionResult> {
  return attempt(() => _setPropertyCover(propertyId, mediaId));
}

export async function deletePropertyMedia(propertyId: string, mediaId: string): Promise<ActionResult> {
  return attempt(() => _deletePropertyMedia(propertyId, mediaId));
}
