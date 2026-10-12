import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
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

// Validación y armado de datos de un inmueble, compartidos por el panel admin y el del anunciante.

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

/** Campos que puede editar cualquier anunciante. */
const listingShape = {
  title: z.string().trim().min(10, "Mínimo 10 caracteres").max(120, "Máximo 120 caracteres"),
  description: z.string().trim().min(30, "Describe el inmueble (mínimo 30 caracteres)").max(6000),
  operation: z.enum(Operation, { error: "Elige la operación" }),
  typeId: z.coerce.number().int().positive("Elige el tipo"),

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
};

/** Campos exclusivos del panel admin. */
const adminShape = {
  status: z.enum(ListingStatus),
  agencyId: optStr(40),
  publisherEmail: optStr(120),
  featuredLevel: z.enum(FeaturedLevel),
  featuredUntil: optDate,
  pinnedHome: bool,
  verified: bool,
  expiresAt: optDate,
  metaTitle: optStr(70),
  metaDescription: optStr(170),
};

type Base = { latitude?: number; longitude?: number; directCredit: boolean; minDownPaymentPct?: number; maxTermMonths?: number };
const refine = <S extends z.ZodType<Base>>(s: S) =>
  s
    .refine((d) => (d.latitude == null) === (d.longitude == null), { message: "Marca la ubicación en el mapa", path: ["latitude"] })
    .refine((d) => !d.directCredit || (d.minDownPaymentPct != null && d.maxTermMonths), {
      message: "Indica entrada mínima y plazo del crédito directo",
      path: ["minDownPaymentPct"],
    });

export const listingSchema = refine(z.object(listingShape));
export const adminPropertySchema = refine(z.object({ ...listingShape, ...adminShape }));
export type ListingInput = z.infer<typeof listingSchema>;
export type AdminPropertyInput = z.infer<typeof adminPropertySchema>;

export function readForm(form: FormData) {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) if (!k.startsWith("$") && typeof v === "string") raw[k] = v;
  return raw;
}

export function fieldErrors(error: z.ZodError) {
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

/**
 * Comprueba catálogos y ubicación, y arma los datos comunes para Prisma.
 * Devuelve `errors` si algo no cuadra.
 */
export async function buildListingData(d: ListingInput, form: FormData) {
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
  if (Object.keys(errors).length || !type) return { errors };

  const attrFields = ((type.attributeSchema as { fields?: AttrField[] } | null)?.fields ?? []) as AttrField[];
  const amenityIds = form.getAll("amenities").map(Number).filter((n) => Number.isInteger(n) && n > 0);

  const data = {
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
    attributes: readAttributes(form, attrFields),
    type: { connect: { id: d.typeId } },
    province: { connect: { id: d.provinceId } },
    canton: { connect: { id: d.cantonId } },
    parish: d.parishId ? { connect: { id: d.parishId } } : { disconnect: true },
    sector: d.sectorId ? { connect: { id: d.sectorId } } : { disconnect: true },
    amenities: { set: amenityIds.map((id) => ({ id })) },
  } satisfies Prisma.PropertyUpdateInput;

  return { data, amenityIds };
}

/** Datos de alta: en create no existen `set` ni `disconnect`. */
export function forCreate(data: Prisma.PropertyUpdateInput, amenityIds: number[]) {
  const { parish, sector, amenities: _a, ...rest } = data as Record<string, unknown> & Prisma.PropertyUpdateInput;
  void _a;
  return {
    ...rest,
    parish: parish && "connect" in parish ? parish : undefined,
    sector: sector && "connect" in sector ? sector : undefined,
    amenities: { connect: amenityIds.map((id) => ({ id })) },
  } as unknown as Omit<Prisma.PropertyCreateInput, "slug" | "publisher">;
}

/** Slug único a partir del título (+ sufijo si ya existe). */
export async function uniqueSlug(title: string, slugify: (s: string) => string) {
  const base = slugify(title) || "inmueble";
  let slug = base;
  for (let i = 2; await db.property.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${base}-${i}`;
  return slug;
}

/** Fechas que acompañan a cada estado (primera publicación, vencimiento, venta). */
export async function statusDates(
  status: ListingStatus,
  prev?: { status: ListingStatus; publishedAt: Date | null; expiresAt: Date | null; soldAt: Date | null },
  durationDays?: number,
) {
  const out: { publishedAt?: Date; expiresAt?: Date; soldAt?: Date | null; rejectionReason?: null } = {};
  if (status === "PUBLICADO") {
    out.rejectionReason = null;
    if (!prev?.publishedAt) out.publishedAt = new Date();
    if (!prev?.expiresAt || prev.expiresAt < new Date()) {
      let days = durationDays;
      if (!days) {
        const setting = await db.setting.findUnique({ where: { key: "listings" } });
        days = (setting?.value as { defaultDurationDays?: number } | null)?.defaultDurationDays ?? 60;
      }
      out.expiresAt = new Date(Date.now() + days * 86_400_000);
    }
  }
  if ((status === "VENDIDO" || status === "ALQUILADO") && !prev?.soldAt) out.soldAt = new Date();
  return out;
}
