import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, GitCompareArrows, Minus } from "lucide-react";
import { CompareFromStorage, RemoveFromCompare, SyncCompare } from "@/components/property/compare-controls";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/dates";
import { formatArea, formatPlace, formatUSD, monthlyPayment } from "@/lib/format";
import { LAND_USE, LISTING_STATUS, OPERATION, ROAD_ACCESS, TITLE_STATUS, TOPOGRAPHY, propertyCode } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Comparar inmuebles", robots: { index: false } };

const VISIBLE = ["PUBLICADO", "RESERVADO", "VENDIDO", "ALQUILADO"] as const;

async function load(ids: string[]) {
  const rows = await db.property.findMany({
    where: { id: { in: ids }, status: { in: [...VISIBLE] } },
    include: {
      type: { select: { singular: true } },
      province: { select: { name: true } },
      canton: { select: { name: true } },
      sector: { select: { name: true } },
      parish: { select: { name: true } },
      media: { where: { type: "FOTO" }, orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } },
    },
  });
  const n = (v: { toNumber(): number } | null) => (v == null ? null : v.toNumber());
  return ids
    .map((id) => rows.find((r) => r.id === id))
    .filter((r): r is (typeof rows)[number] => !!r)
    .map((r) => ({
      ...r,
      priceN: r.price.toNumber(),
      ppm2: n(r.pricePerM2),
      land: n(r.landArea),
      built: n(r.builtArea),
      frontageN: n(r.frontage),
      depthN: n(r.depth),
      quota:
        r.directCredit && r.maxTermMonths
          ? monthlyPayment(r.price.toNumber() * (1 - (n(r.minDownPaymentPct) ?? 0) / 100), (n(r.directCreditRate) ?? 0) / 100, r.maxTermMonths)
          : null,
    }));
}

type Item = Awaited<ReturnType<typeof load>>[number];

const yes = (v: boolean | null) =>
  v ? <Check className="mx-auto size-5 text-green-600" aria-label="Sí" /> : <Minus className="mx-auto size-4 text-muted-foreground" aria-label={v === false ? "No" : "Sin dato"} />;

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const raw = (await searchParams).ids;
  const ids = [...new Set((raw ?? "").split(",").filter((x) => /^[a-z0-9]{10,40}$/i.test(x)))].slice(0, 4);
  const items = ids.length ? await load(ids) : [];

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        {!raw && <CompareFromStorage />}
        <GitCompareArrows className="mx-auto size-12 text-brand-orange" />
        <h1 className="mt-4 font-display text-3xl font-extrabold">Compara hasta 4 inmuebles</h1>
        <p className="mt-2 text-muted-foreground">Toca el botón de comparar en los avisos que te interesan y verás precio, superficie, servicios y financiamiento lado a lado.</p>
        <Link href="/venta/terrenos" className="mt-6 inline-flex h-11 items-center rounded-full bg-brand-orange px-6 text-sm font-semibold text-white hover:bg-brand-orange-hover">
          Buscar terrenos
        </Link>
      </div>
    );
  }

  // Mejor valor por fila (solo si hay al menos dos con dato).
  const best = (values: (number | null)[], pick: "min" | "max") => {
    const nums = values.filter((v): v is number => v != null);
    if (nums.length < 2) return null;
    return pick === "min" ? Math.min(...nums) : Math.max(...nums);
  };
  const bestPrice = best(items.map((i) => i.priceN), "min");
  const bestPpm2 = best(items.map((i) => i.ppm2), "min");
  const bestLand = best(items.map((i) => i.land), "max");
  const bestBuilt = best(items.map((i) => i.built), "max");
  const anyBuilt = items.some((i) => i.built != null || i.bedrooms != null);

  type Row = { label: string; cell: (i: Item) => React.ReactNode; highlight?: (i: Item) => boolean; hidden?: boolean };
  const rows: Row[] = [
    { label: "Precio", cell: (i) => <strong>{formatUSD(i.priceN)}</strong>, highlight: (i) => i.priceN === bestPrice },
    { label: "Precio por m²", cell: (i) => (i.ppm2 ? formatUSD(i.ppm2) : "—"), highlight: (i) => i.ppm2 != null && i.ppm2 === bestPpm2 },
    { label: "Superficie del terreno", cell: (i) => (i.land ? formatArea(i.land) : "—"), highlight: (i) => i.land != null && i.land === bestLand },
    { label: "Área construida", cell: (i) => (i.built ? formatArea(i.built) : "—"), highlight: (i) => i.built != null && i.built === bestBuilt, hidden: !anyBuilt },
    { label: "Habitaciones / baños", cell: (i) => (i.bedrooms != null || i.bathrooms != null ? `${i.bedrooms ?? "—"} / ${i.bathrooms ?? "—"}` : "—"), hidden: !anyBuilt },
    { label: "Frente × fondo", cell: (i) => (i.frontageN && i.depthN ? `${i.frontageN} × ${i.depthN} m` : "—") },
    { label: "Ubicación", cell: (i) => formatPlace(i.sector?.name ?? i.parish?.name, i.canton.name, i.province.name) },
    { label: "Uso de suelo", cell: (i) => (i.landUse ? LAND_USE[i.landUse] : "—") },
    { label: "Topografía", cell: (i) => (i.topography ? TOPOGRAPHY[i.topography] : "—") },
    { label: "Vía de acceso", cell: (i) => (i.roadAccess ? ROAD_ACCESS[i.roadAccess] : "—") },
    { label: "Agua potable", cell: (i) => yes(i.hasWater) },
    { label: "Luz eléctrica", cell: (i) => yes(i.hasElectricity) },
    { label: "Alcantarillado", cell: (i) => yes(i.hasSewer) },
    { label: "Internet", cell: (i) => yes(i.hasInternet) },
    { label: "Vista al mar", cell: (i) => yes(i.seaView) },
    { label: "Urbanización cerrada", cell: (i) => yes(i.gatedCommunity) },
    { label: "Distancia a la playa", cell: (i) => (i.distanceToBeach != null ? (i.distanceToBeach === 0 ? "Frente al mar" : `${i.distanceToBeach.toLocaleString("es-EC")} m`) : "—") },
    { label: "Situación legal", cell: (i) => (i.titleStatus ? TITLE_STATUS[i.titleStatus] : "—") },
    { label: "Predios al día", cell: (i) => yes(i.propertyTaxPaid) },
    { label: "Crédito directo", cell: (i) => (i.quota ? <span>Sí · <strong>{formatUSD(i.quota)}/mes</strong></span> : yes(false)) },
    { label: "Acepta BIESS", cell: (i) => yes(i.acceptsBiess) },
    { label: "Acepta crédito bancario", cell: (i) => yes(i.acceptsBankCredit) },
    { label: "Spropio Verificado", cell: (i) => yes(i.verified) },
    { label: "Publicado", cell: (i) => (i.publishedAt ? timeAgo(i.publishedAt) : "—") },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SyncCompare ids={items.map((i) => i.id)} />
      <h1 className="font-display text-3xl font-extrabold">Comparar inmuebles</h1>
      <p className="mt-1 mb-8 text-muted-foreground">
        En naranja, el mejor valor de cada fila. <span className="hidden sm:inline">Comparte esta página copiando el enlace.</span>
      </p>

      <div className="overflow-x-auto rounded-3xl border border-border bg-white">
        <table className="w-full min-w-[720px] table-fixed text-sm">
          <colgroup>
            <col className="w-44" />
            {items.map((i) => (
              <col key={i.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="sticky left-0 bg-white p-4" />
              {items.map((i) => (
                <th key={i.id} className="p-3 align-top font-normal">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                    {i.media[0] && <Image src={i.media[0].url} alt="" fill sizes="280px" className="object-cover" />}
                    <RemoveFromCompare id={i.id} ids={items.map((x) => x.id)} />
                    {i.status !== "PUBLICADO" && (
                      <span className="absolute bottom-2 left-2 rounded-full bg-white px-3 py-1 text-xs font-bold">{LISTING_STATUS[i.status]}</span>
                    )}
                  </div>
                  <Link href={`/inmueble/${i.slug}`} className="mt-3 line-clamp-2 block text-left font-semibold hover:text-brand-orange">
                    {i.title}
                  </Link>
                  <p className="mt-0.5 text-left text-xs text-muted-foreground">
                    {propertyCode(i.code)} · {i.type.singular} en {OPERATION[i.operation].toLowerCase()}
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows
              .filter((r) => !r.hidden)
              .map((r) => (
                <tr key={r.label}>
                  <th scope="row" className="sticky left-0 bg-white p-4 text-left font-medium text-muted-foreground">
                    {r.label}
                  </th>
                  {items.map((i) => (
                    <td key={i.id} className={cn("p-4 text-center", r.highlight?.(i) && "bg-brand-orange-soft font-semibold text-brand-orange")}>
                      {r.cell(i)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
