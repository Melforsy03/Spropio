"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ADMIN_ROLES, AuthError, assertRole, audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { Prisma } from "@/generated/prisma/client";
import {
  FeaturedLevel,
  LandUse,
  ListingStatus,
  LocationPrecision,
  Operation,
  RoadAccess,
  TitleStatus,
  Topography,
} from "@/generated/prisma/enums";

export type PropertyFormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

// ───────────────────────── Validación ─────────────────────────

const empty = (v: unknown) => v === "" || v == null;
const toNum = (v: unknown) => (empty(v) ? undefined : Number(String(v).replace(/\s/g, "").replace(",", ".")));

const optNum = (max: number, msg = "Número no válido") =>
  z.preprocess(toNum, z.number({ error: msg }).min(0, "No puede ser negativo").max(max, "Valor demasiado alto").optional());
const optInt = (max: number) =>
  z.preprocess(toNum, z.number({ error: "Número no válido" }).int("Debe ser un número entero").min(0).max(max, "Valor demasiado alto").optional());
const bool = z.preprocess((v) => v === "on" || v === "true", z.boolean());
const optEnum = <T extends Record<string, string>>(e: T) => z.preprocess((v) => (empty(v) ? undefined : v), z.enum(e).optional());
const optStr = (max: number) => z.preprocess((v) => (empty(v) ? undefined : String(v).trim()), z.string().max(max, `Máximo ${max} caracteres`).optional());
const optUrl = z.preprocess((v) => (empty(v) ? undefined : String(v).trim()), z.url("URL no válida").max(500).optional());
const optDate = z.preprocess((v) => (empty(v) ? undefined : new Date(`${v}T23:59:59-05:00`)), z.date().optional());

// Límites aproximados del Ecuador continental + Galápagos.
const lat = z.preprocess(toNum, z.number().min(-5.1, "Fuera del Ecuador").max(1.7, "Fuera del Ecuador").optional());
const lng = z.preprocess(toNum, z.number().min(-92.1, "Fuera del Ecuador").max(-75.1, "Fuera del Ecuador").optional());

const schema = z
  .object({
    title: z.string().trim().min(10, "Mínimo 10 caracteres").max(120, "Máximo 120 caracteres"),
    description: z.string().trim().min(30, "Describe el inmueble (mínimo 30 caracteres)").max(6000),
    operation: z.enum(Operation),
    typeId: z.coerce.number().int().positive("Elige el tipo"),
    status: z.enum(ListingStatus),

    price: z.preprocess(toNum, z.number({ error: "Ingresa el precio" }).positive("Ingresa el precio").max(100_000_000)),
    priceNegotiable: bool,
    hoaFee: optNum(100_000),

    landArea: optNum(100_000_000),
    builtArea: optNum(1_000_000),
    bedrooms: optInt(50),
    bathrooms: optInt(50),
    halfBaths: optInt(20),
    parking: optInt(100),
    floors: optInt(100),
    yearBuilt: z.preprocess(toNum, z.number().int().min(1800, "Año no válido").max(new Date().getFullYear() + 5, "Año no válido").optional()),
    furnished: bool,

    frontage: optNum(100_000),
    depth: optNum(100_000),
    landUse: optEnum(LandUse),
    topography: optEnum(Topography),
    roadAccess: optEnum(RoadAccess),
    titleStatus: optEnum(TitleStatus),
    hasWater: bool,
    hasElectricity: bool,
    hasSewer: bool,
    hasInternet: bool,
    gatedCommunity: bool,
    seaView: bool,
    mountainView: bool,
    propertyTaxPaid: bool,
    distanceToBeach: optInt(1_000_000),

    directCredit: bool,
    minDownPaymentPct: optNum(100),
    maxTermMonths: optInt(360),
    directCreditRate: optNum(50),
    acceptsBankCredit: bool,
    acceptsBiess: bool,
    acceptsVisVip: bool,

    provinceId: z.coerce.number().int().positive("Elige la provincia"),
    cantonId: z.coerce.number({ error: "Elige el cantón" }).int().positive("Elige el cantón"),
    parishId: z.preprocess(toNum, z.number().int().positive().optional()),
    sectorId: z.preprocess(toNum, z.number().int().positive().optional()),
    address: optStr(200),
    reference: optStr(300),
    latitude: lat,
    longitude: lng,
    locationPrecision: z.enum(LocationPrecision),

    videoUrl: optUrl,
    tourUrl: optUrl,
    agencyId: optStr(40),
    publisherEmail: optStr(120),
    featuredLevel: z.enum(FeaturedLevel),
    featuredUntil: optDate,
    pinnedHome: bool,
    verified: bool,
    expiresAt: optDate,
    metaTitle: optStr(70),
    metaDescription: optStr(170),
  })
  .refine((d) => (d.latitude == null) === (d.longitude == null), { message: "Marca la ubicación en el mapa", path: ["latitude"] })
  .refine((d) => !d.directCredit || (d.minDownPaymentPct != null && d.maxTermMonths), {
    message: "Indica entrada mínima y plazo del crédito directo",
    path: ["minDownPaymentPct"],
  });

type Parsed = z.infer<typeof schema>;


function readForm(form: FormData) {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) if (!k.startsWith("$") && typeof v === "string") raw[k] = v;
  return raw;
}

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

/** Atributos dinámicos del tipo (attr.<key>) validados contra PropertyType.attributeSchema. */
type AttrField = { key: string; type: "number" | "boolean" | "text" | "select"; options?: string[] };
function readAttributes(form: FormData, fields: AttrField[]) {
  const out: Record<string, string | number | boolean> = {};
  for (const f of fields) {
    const v = form.get(`attr.${f.key}`);
    if (f.type === "boolean") {
      if (v === "on") out[f.key] = true;
    } else if (typeof v === "string" && v.trim() !== "") {
      if (f.type === "number") {
        const n = Number(v.replace(",", "."));
        if (Number.isFinite(n)) out[f.key] = n;
      } else if (f.type === "select") {
        if (f.options?.includes(v)) out[f.key] = v;
      } else out[f.key] = v.trim().slice(0, 200);
    }
  }
  return out;
}

const nul = <T,>(v: T | undefined) => (v === undefined ? null : v);

function toData(d: Parsed, isLand: boolean) {
  return {
    title: d.title,
    description: d.description,
    operation: d.operation,
    price: d.price,
    priceNegotiable: d.priceNegotiable,
    hoaFee: nul(d.hoaFee),
    landArea: nul(d.landArea),
    builtArea: isLand ? null : nul(d.builtArea),
    bedrooms: isLand ? null : nul(d.bedrooms),
    bathrooms: isLand ? null : nul(d.bathrooms),
    halfBaths: isLand ? null : nul(d.halfBaths),
    parking: isLand ? null : nul(d.parking),
    floors: isLand ? null : nul(d.floors),
    yearBuilt: isLand ? null : nul(d.yearBuilt),
    furnished: isLand ? null : d.furnished,
    frontage: nul(d.frontage),
    depth: nul(d.depth),
    landUse: nul(d.landUse),
    topography: nul(d.topography),
    roadAccess: nul(d.roadAccess),
    titleStatus: nul(d.titleStatus),
    hasWater: d.hasWater,
    hasElectricity: d.hasElectricity,
    hasSewer: d.hasSewer,
    hasInternet: d.hasInternet,
    gatedCommunity: d.gatedCommunity,
    seaView: d.seaView,
    mountainView: d.mountainView,
    propertyTaxPaid: d.propertyTaxPaid,
    distanceToBeach: nul(d.distanceToBeach),
    directCredit: d.directCredit,
    minDownPaymentPct: d.directCredit ? nul(d.minDownPaymentPct) : null,
    maxTermMonths: d.directCredit ? nul(d.maxTermMonths) : null,
    directCreditRate: d.directCredit ? (d.directCreditRate ?? 0) : null,
    acceptsBankCredit: d.acceptsBankCredit,
    acceptsBiess: d.acceptsBiess,
    acceptsVisVip: d.acceptsVisVip,
    address: nul(d.address),
    reference: nul(d.reference),
    latitude: nul(d.latitude),
    longitude: nul(d.longitude),
    locationPrecision: d.locationPrecision,
    videoUrl: nul(d.videoUrl),
    tourUrl: nul(d.tourUrl),
    featuredLevel: d.featuredLevel,
    featuredUntil: d.featuredLevel === "NINGUNO" ? null : nul(d.featuredUntil),
    pinnedHome: d.pinnedHome,
    expiresAt: nul(d.expiresAt),
    metaTitle: nul(d.metaTitle),
    metaDescription: nul(d.metaDescription),
  } satisfies Prisma.PropertyUncheckedUpdateInput;
}

/** Fechas que acompañan a cada estado (primera publicación, vencimiento, venta). */
async function statusDates(status: ListingStatus, prev?: { status: ListingStatus; publishedAt: Date | null; expiresAt: Date | null; soldAt: Date | null }) {
  const out: { publishedAt?: Date; expiresAt?: Date; soldAt?: Date | null; rejectionReason?: null } = {};
  if (status === "PUBLICADO") {
    out.rejectionReason = null;
    if (!prev?.publishedAt) out.publishedAt = new Date();
    if (!prev?.expiresAt) {
      const setting = await db.setting.findUnique({ where: { key: "listings" } });
      const days = (setting?.value as { defaultDurationDays?: number } | null)?.defaultDurationDays ?? 60;
      out.expiresAt = new Date(Date.now() + days * 86_400_000);
    }
  }
  if ((status === "VENDIDO" || status === "ALQUILADO") && !prev?.soldAt) out.soldAt = new Date();
  return out;
}

function revalidatePublic(slug?: string) {
  revalidatePath("/");
  if (slug) revalidatePath(`/inmueble/${slug}`);
  revalidatePath("/admin/propiedades");
}

// ───────────────────────── Guardar ─────────────────────────

export async function saveProperty(id: string | null, _prev: PropertyFormState, form: FormData): Promise<PropertyFormState> {
  let user;
  try {
    user = await assertRole(ADMIN_ROLES);
  } catch (e) {
    return { message: e instanceof AuthError ? e.message : "Sesión no válida." };
  }

  const parsed = schema.safeParse(readForm(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Revisa los campos marcados." };
  const d = parsed.data;

  // Coherencia de catálogos y ubicación.
  const [type, canton, parish, sector] = await Promise.all([
    db.propertyType.findUnique({ where: { id: d.typeId } }),
    db.canton.findUnique({ where: { id: d.cantonId }, select: { provinceId: true } }),
    d.parishId ? db.parish.findUnique({ where: { id: d.parishId }, select: { cantonId: true } }) : null,
    d.sectorId ? db.sector.findUnique({ where: { id: d.sectorId }, select: { cantonId: true } }) : null,
  ]);
  const errors: Record<string, string> = {};
  if (!type) errors.typeId = "Tipo no válido";
  if (!canton || canton.provinceId !== d.provinceId) errors.cantonId = "El cantón no pertenece a la provincia";
  if (d.parishId && parish?.cantonId !== d.cantonId) errors.parishId = "La parroquia no pertenece al cantón";
  if (d.sectorId && sector?.cantonId !== d.cantonId) errors.sectorId = "El sector no pertenece al cantón";
  const isLand = type?.slug === "terrenos" || type?.slug === "quintas";
  if (isLand && !d.landArea) errors.landArea = "Indica la superficie del terreno";
  if (!isLand && !d.builtArea && !d.landArea) errors.builtArea = "Indica el área de construcción";

  let publisherId = user.id;
  if (d.publisherEmail) {
    const publisher = await db.profile.findUnique({ where: { email: d.publisherEmail.toLowerCase() }, select: { id: true } });
    if (!publisher) errors.publisherEmail = "No existe un usuario con ese correo";
    else publisherId = publisher.id;
  }
  if (Object.keys(errors).length) return { errors, message: "Revisa los campos marcados." };

  const attrFields = ((type!.attributeSchema as { fields?: AttrField[] } | null)?.fields ?? []) as AttrField[];
  const amenityIds = form.getAll("amenities").map(Number).filter((n) => Number.isInteger(n) && n > 0);

  const base = {
    ...toData(d, isLand),
    attributes: readAttributes(form, attrFields),
    type: { connect: { id: d.typeId } },
    province: { connect: { id: d.provinceId } },
    canton: { connect: { id: d.cantonId } },
    parish: d.parishId ? { connect: { id: d.parishId } } : { disconnect: true },
    sector: d.sectorId ? { connect: { id: d.sectorId } } : { disconnect: true },
    agency: d.agencyId ? { connect: { id: d.agencyId } } : { disconnect: true },
    publisher: { connect: { id: publisherId } },
    amenities: { set: amenityIds.map((aid) => ({ id: aid })) },
  } satisfies Prisma.PropertyUpdateInput;

  if (id) {
    const prev = await db.property.findUnique({ where: { id }, select: { slug: true, status: true, publishedAt: true, expiresAt: true, soldAt: true, verified: true } });
    if (!prev) return { message: "El inmueble ya no existe." };
    const updated = await db.property.update({
      where: { id },
      data: {
        ...base,
        status: d.status,
        ...(await statusDates(d.status, prev)),
        verified: d.verified,
        verifiedAt: d.verified && !prev.verified ? new Date() : d.verified ? undefined : null,
      },
      select: { slug: true },
    });
    await audit(user.id, "property.update", "property", id, { status: d.status !== prev.status ? [prev.status, d.status] : undefined });
    revalidatePublic(updated.slug);
    return { ok: true, message: "Cambios guardados." };
  }

  // Alta: slug único a partir del título (+ sufijo si ya existe).
  const baseSlug = slugify(d.title) || "inmueble";
  let slug = baseSlug;
  for (let i = 2; await db.property.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${baseSlug}-${i}`;

  const created = await db.property.create({
    data: {
      ...base,
      amenities: { connect: amenityIds.map((aid) => ({ id: aid })) },
      parish: d.parishId ? { connect: { id: d.parishId } } : undefined,
      sector: d.sectorId ? { connect: { id: d.sectorId } } : undefined,
      agency: d.agencyId ? { connect: { id: d.agencyId } } : undefined,
      slug,
      status: d.status,
      ...(await statusDates(d.status)),
      verified: d.verified,
      verifiedAt: d.verified ? new Date() : null,
    },
    select: { id: true },
  });
  await audit(user.id, "property.create", "property", created.id, { status: d.status });
  revalidatePublic();
  redirect(`/admin/propiedades/${created.id}?creado=1#fotos`);
}

// ───────────────────────── Acciones rápidas ─────────────────────────

async function guard() {
  return assertRole(ADMIN_ROLES);
}

export async function setPropertyStatus(id: string, status: ListingStatus, reason?: string) {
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
  revalidatePublic(prev.slug);
  revalidatePath("/admin/moderacion");
}

export async function setPropertyFeatured(id: string, level: FeaturedLevel) {
  const user = await guard();
  const p = await db.property.update({
    where: { id },
    data: { featuredLevel: level, featuredUntil: level === "NINGUNO" ? null : undefined },
    select: { slug: true },
  });
  await audit(user.id, "property.featured", "property", id, { level });
  revalidatePublic(p.slug);
}

export async function setPropertyVerified(id: string, verified: boolean) {
  const user = await guard();
  const p = await db.property.update({ where: { id }, data: { verified, verifiedAt: verified ? new Date() : null }, select: { slug: true } });
  await audit(user.id, verified ? "property.verify" : "property.unverify", "property", id);
  revalidatePublic(p.slug);
}

export async function deleteProperty(id: string) {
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
export async function addPropertyMedia(propertyId: string, files: { path: string; width: number; height: number }[]) {
  const user = await guard();
  const items = mediaInput.parse(files);
  if (items.some((f) => !f.path.startsWith(`properties/${propertyId}/`))) throw new Error("Ruta de archivo no válida.");

  const [count, hasCover] = await Promise.all([
    db.propertyMedia.count({ where: { propertyId } }),
    db.propertyMedia.count({ where: { propertyId, isCover: true } }),
  ]);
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

export async function reorderPropertyMedia(propertyId: string, ids: string[]) {
  await guard();
  await db.$transaction(ids.map((mid, i) => db.propertyMedia.update({ where: { id: mid, propertyId }, data: { sortOrder: i } })));
  await revalidateMedia(propertyId);
}

export async function setPropertyCover(propertyId: string, mediaId: string) {
  await guard();
  await db.$transaction([
    db.propertyMedia.updateMany({ where: { propertyId }, data: { isCover: false } }),
    db.propertyMedia.update({ where: { id: mediaId, propertyId }, data: { isCover: true } }),
  ]);
  await revalidateMedia(propertyId);
}

export async function deletePropertyMedia(propertyId: string, mediaId: string) {
  const user = await guard();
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
  revalidatePublic(p?.slug);
}

// ───────────────────────── Ubicación (selects encadenados) ─────────────────────────

export async function getLocationOptions(cantonId: number) {
  await guard();
  const [parishes, sectors] = await Promise.all([
    db.parish.findMany({ where: { cantonId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.sector.findMany({ where: { cantonId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return { parishes, sectors };
}

export async function getCantonOptions(provinceId: number) {
  await guard();
  return db.canton.findMany({ where: { provinceId }, orderBy: { name: "asc" }, select: { id: true, name: true, latitude: true, longitude: true } });
}
