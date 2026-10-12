import "server-only";
import { db } from "@/lib/db";
import { formatPlace } from "@/lib/format";

export type ProjectCard = {
  id: string;
  slug: string;
  name: string;
  location: string;
  image: string;
  lotsAvailable: number;
  priceFrom: number;
};

export async function getFeaturedProjects(limit = 4): Promise<ProjectCard[]> {
  const projects = await db.project.findMany({
    where: { published: true, featured: true },
    orderBy: { createdAt: "asc" },
    take: limit,
    include: {
      province: { select: { name: true } },
      canton: { select: { name: true } },
      sector: { select: { name: true } },
      _count: { select: { units: { where: { status: "DISPONIBLE" } } } },
    },
  });

  // Precio desde: el lote disponible más barato (o el precio declarado del proyecto).
  const minPrices = await db.projectUnit.groupBy({
    by: ["projectId"],
    where: { projectId: { in: projects.map((p) => p.id) }, status: "DISPONIBLE" },
    _min: { price: true },
  });
  const minPrice = new Map(minPrices.map((m) => [m.projectId, m._min.price?.toNumber()]));

  return projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    location: formatPlace(p.sector?.name ?? p.canton.name, p.province.name),
    image: p.coverUrl ?? "/brand/spropio-isotipo.svg",
    lotsAvailable: p._count.units,
    priceFrom: minPrice.get(p.id) ?? p.priceFrom?.toNumber() ?? 0,
  }));
}

export async function listProjects(provinceSlug?: string) {
  const projects = await db.project.findMany({
    where: { published: true, province: provinceSlug ? { slug: provinceSlug } : undefined },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    include: {
      province: { select: { name: true, slug: true } },
      canton: { select: { name: true } },
      sector: { select: { name: true } },
      _count: { select: { units: { where: { status: "DISPONIBLE" } } } },
    },
  });
  return projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    status: p.status,
    location: formatPlace(p.sector?.name ?? p.canton.name, p.province.name),
    image: p.coverUrl ?? "/brand/spropio-isotipo.svg",
    priceFrom: p.priceFrom?.toNumber() ?? 0,
    lotsAvailable: p._count.units,
    totalUnits: p.totalUnits,
    progressPct: p.progressPct ?? 0,
    directCredit: p.directCredit,
  }));
}

export async function projectProvinces() {
  const rows = await db.project.groupBy({ by: ["provinceId"], where: { published: true }, _count: true });
  const provinces = await db.province.findMany({ where: { id: { in: rows.map((r) => r.provinceId) } }, select: { id: true, slug: true, name: true } });
  return provinces.map((p) => ({ ...p, count: rows.find((r) => r.provinceId === p.id)!._count }));
}

export async function getProjectBySlug(slug: string) {
  return db.project.findFirst({
    where: { slug, published: true },
    include: {
      province: { select: { name: true, slug: true } },
      canton: { select: { name: true, slug: true } },
      sector: { select: { name: true } },
      agency: { select: { name: true, logoUrl: true, phone: true, whatsapp: true, verified: true } },
      amenities: { orderBy: { name: "asc" } },
      units: { orderBy: [{ block: "asc" }, { code: "asc" }] },
    },
  });
}
