// Seed de catálogos (idempotente: se puede ejecutar varias veces).
// Uso: npm run db:seed
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } }),
});

type Dpa = {
  provinces: { code: string; name: string; slug: string; region: "costa" | "sierra" | "amazonia" | "insular"; lat: number; lng: number }[];
  cantons: { code: string; name: string; slug: string; provinceCode: string; lat: number; lng: number }[];
  parishes: { code: string; name: string; slug: string; cantonCode: string; urban: boolean; lat: number; lng: number }[];
};

// ───────────────────────── Geografía (INEC) ─────────────────────────
async function seedGeography() {
  const dpa: Dpa = JSON.parse(readFileSync(path.join(__dirname, "data/dpa-ecuador.json"), "utf8"));

  await db.province.createMany({
    data: dpa.provinces.map((p) => ({
      code: p.code, name: p.name, slug: p.slug, region: p.region, latitude: p.lat, longitude: p.lng,
    })),
    skipDuplicates: true,
  });
  const provinceId = new Map((await db.province.findMany()).map((p) => [p.code, p.id]));

  await db.canton.createMany({
    data: dpa.cantons.map((c) => ({
      code: c.code, name: c.name, slug: c.slug, provinceId: provinceId.get(c.provinceCode)!, latitude: c.lat, longitude: c.lng,
    })),
    skipDuplicates: true,
  });
  const cantonId = new Map((await db.canton.findMany({ select: { id: true, code: true } })).map((c) => [c.code, c.id]));

  await db.parish.createMany({
    data: dpa.parishes.map((p) => ({
      code: p.code, name: p.name, slug: p.slug, urban: p.urban, cantonId: cantonId.get(p.cantonCode)!, latitude: p.lat, longitude: p.lng,
    })),
    skipDuplicates: true,
  });

  // Sincroniza nombres y slugs si el archivo de datos se corrigió después del primer seed.
  await db.$executeRaw`
    UPDATE cantons c SET name = v.name, slug = v.slug
    FROM unnest(${dpa.cantons.map((c) => c.code)}::text[], ${dpa.cantons.map((c) => c.name)}::text[], ${dpa.cantons.map((c) => c.slug)}::text[]) AS v(code, name, slug)
    WHERE c.code = v.code AND (c.name <> v.name OR c.slug <> v.slug)`;
  await db.$executeRaw`
    UPDATE parishes p SET name = v.name, slug = v.slug
    FROM unnest(${dpa.parishes.map((p) => p.code)}::text[], ${dpa.parishes.map((p) => p.name)}::text[], ${dpa.parishes.map((p) => p.slug)}::text[]) AS v(code, name, slug)
    WHERE p.code = v.code AND (p.name <> v.name OR p.slug <> v.slug)`;

  console.log(`  geografía: ${dpa.provinces.length} provincias, ${dpa.cantons.length} cantones, ${dpa.parishes.length} parroquias`);
}

// ───────────────────────── Tipos de inmueble ─────────────────────────
// attributeSchema describe los campos extra de cada tipo (para formularios y validación).
const PROPERTY_TYPES: Prisma.PropertyTypeCreateInput[] = [
  {
    slug: "terrenos", name: "Terrenos", singular: "Terreno", icon: "map-pin", isPrimary: true, sortOrder: 1,
    attributeSchema: { fields: [
      { key: "shape", label: "Forma del lote", type: "select", options: ["Regular", "Irregular", "Esquinero"] },
      { key: "maxFloors", label: "Pisos permitidos", type: "number" },
      { key: "cos", label: "COS (%)", type: "number" },
      { key: "cus", label: "CUS (%)", type: "number" },
    ] },
  },
  {
    slug: "casas", name: "Casas", singular: "Casa", icon: "home", sortOrder: 2,
    attributeSchema: { fields: [
      { key: "studio", label: "Estudio", type: "boolean" },
      { key: "serviceRoom", label: "Cuarto de servicio", type: "boolean" },
      { key: "garden", label: "Jardín", type: "boolean" },
      { key: "pool", label: "Piscina", type: "boolean" },
    ] },
  },
  {
    slug: "departamentos", name: "Departamentos", singular: "Departamento", icon: "building", sortOrder: 3,
    attributeSchema: { fields: [
      { key: "floor", label: "Piso", type: "number" },
      { key: "elevator", label: "Ascensor", type: "boolean" },
      { key: "balcony", label: "Balcón", type: "boolean" },
      { key: "storage", label: "Bodega", type: "boolean" },
    ] },
  },
  {
    slug: "quintas", name: "Quintas y haciendas", singular: "Quinta", icon: "trees", sortOrder: 4,
    attributeSchema: { fields: [
      { key: "hectares", label: "Hectáreas", type: "number" },
      { key: "irrigationWater", label: "Agua de riego", type: "boolean" },
      { key: "crops", label: "Cultivos", type: "text" },
      { key: "stable", label: "Establo", type: "boolean" },
    ] },
  },
  { slug: "locales", name: "Locales comerciales", singular: "Local", icon: "store", enabled: false, sortOrder: 5 },
  { slug: "oficinas", name: "Oficinas", singular: "Oficina", icon: "briefcase", enabled: false, sortOrder: 6 },
  { slug: "bodegas", name: "Bodegas y galpones", singular: "Bodega", icon: "warehouse", enabled: false, sortOrder: 7 },
];

async function seedPropertyTypes() {
  for (const t of PROPERTY_TYPES) {
    await db.propertyType.upsert({ where: { slug: t.slug }, update: t, create: t });
  }
  console.log(`  tipos de inmueble: ${PROPERTY_TYPES.length}`);
}

// ───────────────────────── Amenidades ─────────────────────────
const AMENITIES: [slug: string, name: string, category: string][] = [
  ["seguridad-24-7", "Seguridad 24/7", "seguridad"],
  ["acceso-controlado", "Acceso controlado", "seguridad"],
  ["cerramiento", "Cerramiento", "seguridad"],
  ["camaras", "Cámaras de vigilancia", "seguridad"],
  ["piscina", "Piscina", "recreacion"],
  ["club-house", "Club house", "recreacion"],
  ["gimnasio", "Gimnasio", "recreacion"],
  ["area-bbq", "Área BBQ", "recreacion"],
  ["canchas", "Canchas deportivas", "recreacion"],
  ["parque-infantil", "Parque infantil", "recreacion"],
  ["areas-verdes", "Áreas verdes", "recreacion"],
  ["senderos", "Senderos", "recreacion"],
  ["salon-comunal", "Salón comunal", "recreacion"],
  ["playa-privada", "Acceso a playa privada", "recreacion"],
  ["lago", "Lago o laguna", "recreacion"],
  ["pet-friendly", "Pet friendly", "recreacion"],
  ["ascensor", "Ascensor", "servicios"],
  ["generador", "Generador eléctrico", "servicios"],
  ["cisterna", "Cisterna", "servicios"],
  ["redes-soterradas", "Redes eléctricas soterradas", "servicios"],
  ["alumbrado", "Alumbrado público", "servicios"],
  ["parqueadero-visitas", "Parqueadero de visitas", "servicios"],
  ["coworking", "Coworking", "servicios"],
  ["paneles-solares", "Paneles solares", "servicios"],
];

async function seedAmenities() {
  for (const [slug, name, category] of AMENITIES) {
    await db.amenity.upsert({ where: { slug }, update: { name, category }, create: { slug, name, category } });
  }
  console.log(`  amenidades: ${AMENITIES.length}`);
}

// ───────────────────────── Sectores populares ─────────────────────────
// [provincia, cantón, sector]
const SECTORS: [string, string, string][] = [
  ["guayas", "guayaquil", "Vía a la Costa"],
  ["guayas", "guayaquil", "Los Ceibos"],
  ["guayas", "guayaquil", "Urdesa"],
  ["guayas", "guayaquil", "Puerto Santa Ana"],
  ["guayas", "samborondon", "La Puntilla"],
  ["guayas", "samborondon", "Ciudad Celeste"],
  ["guayas", "daule", "La Aurora"],
  ["guayas", "playas", "General Villamil"],
  ["pichincha", "quito", "Cumbayá"],
  ["pichincha", "quito", "Tumbaco"],
  ["pichincha", "quito", "Puembo"],
  ["pichincha", "quito", "Nayón"],
  ["pichincha", "quito", "González Suárez"],
  ["pichincha", "quito", "La Carolina"],
  ["pichincha", "ruminahui", "Valle de los Chillos"],
  ["manabi", "manta", "San Lorenzo"],
  ["manabi", "manta", "Barbasquillo"],
  ["manabi", "manta", "Santa Marianita"],
  ["manabi", "manta", "Umiña"],
  ["manabi", "puerto-lopez", "Puerto López"],
  ["santa-elena", "santa-elena", "Olón"],
  ["santa-elena", "santa-elena", "Montañita"],
  ["santa-elena", "santa-elena", "Ayangue"],
  ["santa-elena", "salinas", "Chipipe"],
  ["santa-elena", "salinas", "Punta Carnero"],
  ["azuay", "cuenca", "Challuabamba"],
  ["azuay", "cuenca", "Ricaurte"],
  ["esmeraldas", "atacames", "Tonsupa"],
  ["esmeraldas", "atacames", "Same"],
  ["loja", "loja", "Vilcabamba"],
  ["imbabura", "ibarra", "Yahuarcocha"],
];

const slugify = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function seedSectors() {
  for (const [provinceSlug, cantonSlug, name] of SECTORS) {
    const canton = await db.canton.findFirst({ where: { slug: cantonSlug, province: { slug: provinceSlug } } });
    if (!canton) throw new Error(`Cantón no encontrado: ${provinceSlug}/${cantonSlug}`);
    const slug = slugify(name);
    await db.sector.upsert({
      where: { cantonId_slug: { cantonId: canton.id, slug } },
      update: { name },
      create: { name, slug, cantonId: canton.id },
    });
  }
  console.log(`  sectores: ${SECTORS.length}`);
}

// ───────────────────────── Planes ─────────────────────────
// Precios propuestos en USD (sin IVA). Se ajustan desde el panel admin.
const PLANS: Prisma.PlanCreateInput[] = [
  {
    slug: "gratis", name: "Gratis", audience: "PROPIETARIO", sortOrder: 1,
    description: "Para dueños que venden una propiedad.",
    priceMonthly: 0, maxActiveListings: 1, maxPhotosPerListing: 10, listingDurationDays: 60,
    features: ["1 aviso activo", "Hasta 10 fotos", "60 días de publicación", "Contacto por WhatsApp"],
  },
  {
    slug: "agente-basico", name: "Básico", audience: "AGENTE", sortOrder: 2,
    description: "Para agentes independientes que empiezan.",
    priceMonthly: 19.99, priceYearly: 199, maxActiveListings: 15, maxPhotosPerListing: 20,
    featuredSlots: 1, listingDurationDays: 90,
    features: ["15 avisos activos", "20 fotos por aviso", "1 aviso destacado", "Estadísticas de avisos"],
  },
  {
    slug: "agente-pro", name: "Destacado", audience: "AGENTE", sortOrder: 3,
    description: "Más visibilidad y CRM para agentes.",
    priceMonthly: 39.99, priceYearly: 399, maxActiveListings: 40, maxPhotosPerListing: 30,
    featuredSlots: 5, superFeaturedSlots: 1, listingDurationDays: 90, includesCrm: true,
    features: ["40 avisos activos", "5 destacados + 1 súper destacado", "CRM de leads", "Video y tour 360°"],
  },
  {
    slug: "inmobiliaria-premium", name: "Premium", audience: "INMOBILIARIA", sortOrder: 4,
    description: "Para inmobiliarias con equipo de agentes.",
    priceMonthly: 99, priceYearly: 990, maxActiveListings: 150, maxPhotosPerListing: 40,
    featuredSlots: 15, superFeaturedSlots: 5, listingDurationDays: 120, includesCrm: true, maxAgents: 10,
    features: ["150 avisos activos", "15 destacados + 5 súper destacados", "Hasta 10 agentes", "Perfil de empresa", "CRM y reportes"],
  },
  {
    slug: "promotora-proyectos", name: "Proyectos", audience: "PROMOTORA", sortOrder: 5,
    description: "Lotizaciones y proyectos con masterplan interactivo.",
    priceMonthly: 149, priceYearly: 1490, maxActiveListings: 300, maxPhotosPerListing: 50,
    featuredSlots: 10, superFeaturedSlots: 5, listingDurationDays: 180, includesCrm: true, includesProjects: true, maxAgents: 20,
    features: ["Página de proyecto", "Masterplan interactivo de lotes", "Simulador de crédito directo", "Hasta 20 agentes"],
  },
];

async function seedPlans() {
  for (const p of PLANS) {
    await db.plan.upsert({ where: { slug: p.slug }, update: p, create: p });
  }
  console.log(`  planes: ${PLANS.length}`);
}

// ───────────────────────── Configuración y FAQ ─────────────────────────
async function seedSettings() {
  const settings: Record<string, Prisma.InputJsonValue> = {
    contact: { email: "hola@spropio.com", phone: "+593 99 000 0000", whatsapp: "593990000000" },
    social: { facebook: "", instagram: "", tiktok: "" },
    billing: { ivaRate: 15, currency: "USD" },
    listings: { moderationRequired: true, defaultDurationDays: 60 },
  };
  for (const [key, value] of Object.entries(settings)) {
    await db.setting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({
      data: [
        { category: "Compradores", sortOrder: 1, question: "¿Qué significa el sello Spropio Verificado?", answer: "Que nuestro equipo revisó la escritura, el certificado de gravámenes y el pago del impuesto predial del inmueble." },
        { category: "Compradores", sortOrder: 2, question: "¿Qué es el crédito directo?", answer: "Es un financiamiento que ofrece el mismo vendedor: pagas una entrada y el saldo en cuotas mensuales, sin pasar por un banco." },
        { category: "Compradores", sortOrder: 3, question: "¿Puedo usar mi crédito del BIESS?", answer: "Sí. En cada aviso indicamos si el vendedor acepta crédito BIESS o bancario." },
        { category: "Anunciantes", sortOrder: 1, question: "¿Cuánto cuesta publicar?", answer: "Los dueños directos publican 1 propiedad gratis. Agentes e inmobiliarias tienen planes mensuales." },
        { category: "Anunciantes", sortOrder: 2, question: "¿Cuánto tarda en aprobarse mi aviso?", answer: "Revisamos cada aviso para evitar fraudes; normalmente en menos de 24 horas hábiles." },
      ],
    });
  }
  console.log("  configuración y preguntas frecuentes");
}

async function main() {
  console.log("Sembrando catálogos…");
  await seedGeography();
  await seedPropertyTypes();
  await seedAmenities();
  await seedSectors();
  await seedPlans();
  await seedSettings();
  console.log("Listo.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
