// Datos de demostración (propiedades y proyectos de la portada).
// Uso: npm run db:seed:demo            → crea/actualiza los datos demo
//      npm run db:seed:demo -- --remove → elimina todo lo creado aquí
//
// Crea un usuario "anunciante demo" directamente en auth.users (bloqueado: no puede iniciar sesión).
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } }),
});

const DEMO_USER_ID = "00000000-0000-4000-a000-00000000d3e0";
const DEMO_EMAIL = "demo@spropio.com";
const DEMO_AGENCY_SLUG = "spropio-demo";
const demo = (id: string) => `/demo/${id}.jpg`;

type DemoProperty = Omit<Prisma.PropertyUncheckedCreateInput, "typeId" | "provinceId" | "cantonId" | "sectorId" | "publisherId"> & {
  type: string;
  province: string;
  canton: string;
  sector: string;
  image: string;
};

const PROPERTIES: DemoProperty[] = [
  {
    slug: "terreno-vista-al-mar-san-lorenzo-manta",
    title: "Terreno con vista al mar en San Lorenzo",
    description: "Lote de 500 m² con vista panorámica al océano Pacífico, a 5 minutos de la playa de San Lorenzo. Escrituras individuales y predios al día. Ideal para casa de playa o proyecto turístico.",
    type: "terrenos", operation: "VENTA", province: "manabi", canton: "manta", sector: "San Lorenzo",
    price: 38000, landArea: 500, frontage: 20, depth: 25,
    landUse: "RESIDENCIAL", topography: "SEMIPLANO", roadAccess: "LASTRADO",
    hasWater: true, hasElectricity: true, hasSewer: false, seaView: true, distanceToBeach: 800,
    titleStatus: "ESCRITURA_INDIVIDUAL", propertyTaxPaid: true,
    directCredit: true, minDownPaymentPct: 20, maxTermMonths: 48, directCreditRate: 0,
    latitude: -1.0559, longitude: -80.9036, verified: true, featuredLevel: "SUPER_DESTACADO",
    image: demo("1510414842594-a61c69b5ae57"),
  },
  {
    slug: "lote-urbanizacion-privada-via-a-la-costa",
    title: "Lote en urbanización privada, Vía a la Costa",
    description: "Lote de 360 m² en urbanización cerrada con seguridad 24/7, club house y áreas verdes. Todos los servicios básicos y redes soterradas.",
    type: "terrenos", operation: "VENTA", province: "guayas", canton: "guayaquil", sector: "Vía a la Costa",
    price: 52000, landArea: 360, frontage: 12, depth: 30,
    landUse: "RESIDENCIAL", topography: "PLANO", roadAccess: "ASFALTADO",
    hasWater: true, hasElectricity: true, hasSewer: true, hasInternet: true, gatedCommunity: true,
    titleStatus: "ESCRITURA_INDIVIDUAL", propertyTaxPaid: true,
    directCredit: true, minDownPaymentPct: 30, maxTermMonths: 36, directCreditRate: 8, acceptsBankCredit: true,
    latitude: -2.1789, longitude: -80.0152, verified: true, featuredLevel: "DESTACADO",
    image: demo("1500382017468-9049fed747ef"),
  },
  {
    slug: "terreno-frente-al-mar-olon",
    title: "Terreno frente al mar en Olón",
    description: "Terreno de 1.200 m² con frente directo a la playa de Olón. Uso de suelo turístico, perfecto para hostal o casa de playa.",
    type: "terrenos", operation: "VENTA", province: "santa-elena", canton: "santa-elena", sector: "Olón",
    price: 89000, landArea: 1200, frontage: 30, depth: 40,
    landUse: "TURISTICO", topography: "PLANO", roadAccess: "ASFALTADO",
    hasWater: true, hasElectricity: true, seaView: true, distanceToBeach: 0,
    titleStatus: "ESCRITURA_INDIVIDUAL", propertyTaxPaid: true,
    latitude: -1.7964, longitude: -80.7572, featuredLevel: "DESTACADO",
    image: demo("1505228395891-9a51e7e86bf6"),
  },
  {
    slug: "terreno-plano-tumbaco",
    title: "Terreno plano con vista a los volcanes, Tumbaco",
    description: "Lote plano de 1.000 m² en zona residencial de Tumbaco, con vista al Ilaló y a los volcanes. Calle adoquinada y todos los servicios.",
    type: "terrenos", operation: "VENTA", province: "pichincha", canton: "quito", sector: "Tumbaco",
    price: 115000, landArea: 1000, frontage: 25, depth: 40,
    landUse: "RESIDENCIAL", topography: "PLANO", roadAccess: "ADOQUINADO",
    hasWater: true, hasElectricity: true, hasSewer: true, hasInternet: true, mountainView: true,
    titleStatus: "ESCRITURA_INDIVIDUAL", propertyTaxPaid: true, acceptsBankCredit: true, acceptsBiess: true,
    latitude: -0.2125, longitude: -78.4011, verified: true, featuredLevel: "DESTACADO",
    image: demo("1464822759023-fed622ff2c3b"),
  },
  {
    slug: "casa-moderna-samborondon",
    title: "Casa moderna con piscina en Samborondón",
    description: "Casa de 320 m² de construcción en urbanización privada de La Puntilla: 4 habitaciones con baño privado, piscina, jardín y estudio.",
    type: "casas", operation: "VENTA", province: "guayas", canton: "samborondon", sector: "La Puntilla",
    price: 385000, landArea: 420, builtArea: 320, bedrooms: 4, bathrooms: 5, halfBaths: 1, parking: 3, floors: 2, yearBuilt: 2021,
    gatedCommunity: true, hoaFee: 180, acceptsBankCredit: true, acceptsBiess: true,
    attributes: { studio: true, pool: true, garden: true, serviceRoom: true },
    latitude: -2.1453, longitude: -79.8771, verified: true, featuredLevel: "DESTACADO",
    image: demo("1600596542815-ffad4c1539a9"),
  },
  {
    slug: "quinta-vilcabamba",
    title: "Quinta con árboles frutales en Vilcabamba",
    description: "Quinta de media hectárea en el valle de la longevidad, con árboles frutales, agua de riego y clima templado todo el año.",
    type: "quintas", operation: "VENTA", province: "loja", canton: "loja", sector: "Vilcabamba",
    price: 74000, landArea: 5000, landUse: "AGRICOLA", topography: "SEMIPLANO", roadAccess: "LASTRADO",
    hasWater: true, hasElectricity: true, mountainView: true,
    titleStatus: "ESCRITURA_INDIVIDUAL", propertyTaxPaid: true,
    directCredit: true, minDownPaymentPct: 25, maxTermMonths: 60, directCreditRate: 9,
    attributes: { hectares: 0.5, irrigationWater: true, crops: "Naranja, aguacate, café" },
    latitude: -4.2608, longitude: -79.2228, featuredLevel: "DESTACADO",
    image: demo("1500534314209-a25ddb2bd429"),
  },
];

const PROJECTS = [
  {
    slug: "brisas-de-montanita", name: "Brisas de Montañita", province: "santa-elena", canton: "santa-elena", sector: "Montañita",
    description: "Lotización a 5 minutos de la playa de Montañita, con club house, piscina y seguridad. Lotes desde 200 m² con crédito directo.",
    latitude: -1.8262, longitude: -80.7532, priceFrom: 18500, coverUrl: demo("1506953823976-52e1fdc0149a"),
    totalUnits: 60, progressPct: 35, lotSize: 200, pricePerM2: 92.5,
  },
  {
    slug: "mirador-del-pacifico", name: "Mirador del Pacífico", province: "manabi", canton: "manta", sector: "Barbasquillo",
    description: "Proyecto de lotes con vista al mar en Barbasquillo, Manta. Calles asfaltadas y redes soterradas.",
    latitude: -0.9497, longitude: -80.7469, priceFrom: 32000, coverUrl: demo("1580587771525-78b9dba3b914"),
    totalUnits: 40, progressPct: 60, lotSize: 300, pricePerM2: 106.7,
  },
  {
    slug: "valle-verde-cumbaya", name: "Valle Verde", province: "pichincha", canton: "quito", sector: "Cumbayá",
    description: "Conjunto cerrado de lotes residenciales en Cumbayá, rodeado de áreas verdes y senderos.",
    latitude: -0.2006, longitude: -78.4308, priceFrom: 64000, coverUrl: demo("1600585154340-be6161a56a0c"),
    totalUnits: 24, progressPct: 80, lotSize: 400, pricePerM2: 160,
  },
  {
    slug: "altos-de-puerto-santa-ana", name: "Altos de Puerto Santa Ana", province: "guayas", canton: "guayaquil", sector: "Puerto Santa Ana",
    description: "Residencias de lujo frente al río Guayas, en el corazón de Puerto Santa Ana.",
    latitude: -2.1836, longitude: -79.8786, priceFrom: 120000, coverUrl: demo("1613490493576-7fde63acd811"),
    totalUnits: 18, progressPct: 50, lotSize: 150, pricePerM2: 800,
  },
];

async function ensureDemoUser() {
  // Usuario bloqueado (banned_until lejano) que solo sirve como anunciante de los avisos demo.
  await db.$executeRaw`
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, banned_until,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    VALUES ('00000000-0000-0000-0000-000000000000', ${DEMO_USER_ID}::uuid, 'authenticated', 'authenticated',
      ${DEMO_EMAIL}, '', now(), '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Spropio Demo"}'::jsonb, now(), now(), '2999-01-01', '', '', '', '')
    ON CONFLICT (id) DO NOTHING`;

  const agency = await db.agency.upsert({
    where: { slug: DEMO_AGENCY_SLUG },
    update: {},
    create: { name: "Spropio Demo", slug: DEMO_AGENCY_SLUG, ruc: "9999999999001", verified: true, description: "Inmobiliaria de demostración." },
  });
  await db.profile.update({
    where: { id: DEMO_USER_ID },
    data: { role: "INMOBILIARIA", agencyId: agency.id, agencyRole: "OWNER", fullName: "Spropio Demo", verified: true },
  });
  return agency;
}

async function location(provinceSlug: string, cantonSlug: string, sectorName: string) {
  const canton = await db.canton.findFirstOrThrow({
    where: { slug: cantonSlug, province: { slug: provinceSlug } },
    include: { province: true },
  });
  const sector = await db.sector.findFirst({ where: { cantonId: canton.id, name: sectorName } });
  return { provinceId: canton.provinceId, cantonId: canton.id, sectorId: sector?.id ?? null };
}

async function seed() {
  const agency = await ensureDemoUser();
  const types = new Map((await db.propertyType.findMany()).map((t) => [t.slug, t.id]));

  for (const { type, province, canton, sector, image, ...data } of PROPERTIES) {
    const loc = await location(province, canton, sector);
    const values = {
      ...data,
      ...loc,
      typeId: types.get(type)!,
      publisherId: DEMO_USER_ID,
      agencyId: agency.id,
      status: "PUBLICADO" as const,
      publishedAt: new Date(),
      locationPrecision: "APROXIMADA" as const,
    };
    const property = await db.property.upsert({ where: { slug: data.slug }, update: values, create: values });
    await db.propertyMedia.deleteMany({ where: { propertyId: property.id } });
    await db.propertyMedia.create({ data: { propertyId: property.id, url: image, isCover: true } });
  }
  console.log(`  propiedades: ${PROPERTIES.length}`);

  for (const { province, canton, sector, lotSize, pricePerM2, ...p } of PROJECTS) {
    const loc = await location(province, canton, sector);
    const values = {
      ...p, ...loc, agencyId: agency.id, developerName: "Spropio Demo", status: "PREVENTA" as const,
      directCredit: true, minDownPaymentPct: 20, maxTermMonths: 60, directCreditRate: 0, featured: true, published: true,
    };
    const project = await db.project.upsert({ where: { slug: p.slug }, update: values, create: values });

    // Lotes del masterplan: manzanas de 10 lotes, algunos ya reservados o vendidos.
    const units = Array.from({ length: p.totalUnits }, (_, i) => {
      const block = Math.floor(i / 10) + 1;
      const lot = (i % 10) + 1;
      const isCorner = lot === 1 || lot === 10;
      const area = lotSize + (isCorner ? 40 : 0) + (i % 3) * 10;
      const status = i % 7 === 0 ? "VENDIDO" : i % 5 === 0 ? "RESERVADO" : "DISPONIBLE";
      return {
        projectId: project.id, code: `Mz ${block} - Lote ${lot}`, block: `Mz ${block}`, svgId: `mz${block}-l${lot}`,
        area, price: Math.round(area * pricePerM2), status: status as "VENDIDO" | "RESERVADO" | "DISPONIBLE", isCorner,
      };
    });
    await db.projectUnit.deleteMany({ where: { projectId: project.id } });
    await db.projectUnit.createMany({ data: units });
  }
  console.log(`  proyectos: ${PROJECTS.length} (con sus lotes)`);
}

async function remove() {
  await db.property.deleteMany({ where: { publisherId: DEMO_USER_ID } });
  await db.project.deleteMany({ where: { agency: { slug: DEMO_AGENCY_SLUG } } });
  await db.profile.updateMany({ where: { id: DEMO_USER_ID }, data: { agencyId: null } });
  await db.agency.deleteMany({ where: { slug: DEMO_AGENCY_SLUG } });
  await db.profile.deleteMany({ where: { id: DEMO_USER_ID } });
  await db.$executeRaw`DELETE FROM auth.users WHERE id = ${DEMO_USER_ID}::uuid`;
  console.log("  datos demo eliminados");
}

const removing = process.argv.includes("--remove");
console.log(removing ? "Eliminando datos demo…" : "Sembrando datos demo…");
(removing ? remove() : seed())
  .then(() => console.log("Listo."))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
