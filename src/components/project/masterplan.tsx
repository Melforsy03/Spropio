"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, CornerDownRight, MousePointerClick } from "lucide-react";
import { ContactCard, type ContactCardProps } from "@/components/property/contact-card";
import { formatArea, formatUSD, monthlyPayment } from "@/lib/format";
import { UNIT_STATUS } from "@/lib/labels";
import type { UnitStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export type MasterplanUnit = {
  id: string;
  code: string;
  block: string | null;
  area: number;
  frontage: number | null;
  depth: number | null;
  price: number;
  status: UnitStatus;
  isCorner: boolean;
};

type Props = {
  units: MasterplanUnit[];
  credit?: { minDownPct: number; maxMonths: number; ratePct: number };
  contact: Omit<ContactCardProps, "unitId" | "defaultMessage" | "whatsappMessage">;
  projectName: string;
};

const COLORS: Record<UnitStatus, { fill: string; stroke: string; dot: string }> = {
  DISPONIBLE: { fill: "#dcfce7", stroke: "#16a34a", dot: "bg-green-600" },
  RESERVADO: { fill: "#fef3c7", stroke: "#d97706", dot: "bg-amber-500" },
  VENDIDO: { fill: "#fee2e2", stroke: "#dc2626", dot: "bg-red-600" },
  BLOQUEADO: { fill: "#e5e5e5", stroke: "#a3a3a3", dot: "bg-neutral-400" },
};

// Medidas del dibujo (unidades SVG).
const LOT_W = 56;
const LOT_H = 76;
const PER_ROW = 5;
const STREET = 36;
const BLOCKS_PER_ROW = 2;

const lastNumber = (s: string) => Number(s.match(/(\d+)(?!.*\d)/)?.[1] ?? 0);

export function Masterplan({ units, credit, contact, projectName }: Props) {
  const [selectedId, setSelectedId] = useState<string>();
  const [hidden, setHidden] = useState<Set<UnitStatus>>(new Set());
  const [interested, setInterested] = useState(false);

  // Agrupar por manzana y ordenar numéricamente (Mz 2 antes que Mz 10).
  const blocks = useMemo(() => {
    const map = new Map<string, MasterplanUnit[]>();
    for (const u of units) {
      const key = u.block ?? "Lotes";
      map.set(key, [...(map.get(key) ?? []), u]);
    }
    return [...map.entries()]
      .sort(([a], [b]) => lastNumber(a) - lastNumber(b))
      .map(([name, list]) => ({ name, units: list.sort((a, b) => lastNumber(a.code) - lastNumber(b.code)) }));
  }, [units]);

  const blockW = PER_ROW * LOT_W;
  const blockH = (n: number) => Math.ceil(n / PER_ROW) * LOT_H;
  const LABEL = 22; // espacio para el nombre de la manzana
  const rowH = Math.max(...blocks.map((b) => blockH(b.units.length)), LOT_H) + LABEL;
  const width = BLOCKS_PER_ROW * blockW + (BLOCKS_PER_ROW + 1) * STREET;
  const height = Math.ceil(blocks.length / BLOCKS_PER_ROW) * (rowH + STREET) + STREET;

  const counts = units.reduce<Record<string, number>>((acc, u) => ({ ...acc, [u.status]: (acc[u.status] ?? 0) + 1 }), {});
  const selected = units.find((u) => u.id === selectedId);
  const quota =
    selected && credit
      ? monthlyPayment(selected.price * (1 - credit.minDownPct / 100), credit.ratePct / 100, credit.maxMonths)
      : null;

  const toggleStatus = (s: UnitStatus) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="rounded-3xl border border-border bg-white p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap gap-2">
          {(["DISPONIBLE", "RESERVADO", "VENDIDO"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggleStatus(s)}
              aria-pressed={!hidden.has(s)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition",
                hidden.has(s) ? "border-dashed border-border text-muted-foreground" : "border-border bg-white font-medium",
              )}
            >
              <span className={cn("size-3 rounded-full", COLORS[s].dot, hidden.has(s) && "opacity-30")} />
              {UNIT_STATUS[s]} <span className="text-muted-foreground">({counts[s] ?? 0})</span>
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-2xl bg-[#eef1ea]">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[560px]" role="img" aria-label={`Masterplan de ${projectName}`}>
            {/* Calles */}
            <rect width={width} height={height} fill="#d6dbd0" />
            {blocks.map((block, bi) => {
              const col = bi % BLOCKS_PER_ROW;
              const row = Math.floor(bi / BLOCKS_PER_ROW);
              const x0 = STREET + col * (blockW + STREET);
              const y0 = STREET + LABEL + row * (rowH + STREET);
              return (
                <g key={block.name}>
                  {/* Manzana */}
                  <rect x={x0 - 6} y={y0 - LABEL} width={blockW + 12} height={blockH(block.units.length) + LABEL + 6} rx={8} fill="#eef1ea" />
                  <text x={x0} y={y0 - 7} className="fill-neutral-500 text-[11px] font-semibold">
                    {block.name}
                  </text>
                  {block.units.map((u, i) => {
                    const x = x0 + (i % PER_ROW) * LOT_W;
                    const y = y0 + Math.floor(i / PER_ROW) * LOT_H;
                    const c = COLORS[u.status];
                    const isSel = u.id === selectedId;
                    const dim = hidden.has(u.status);
                    return (
                      <g
                        key={u.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${u.code}, ${UNIT_STATUS[u.status]}, ${formatUSD(u.price)}`}
                        onClick={() => {
                          setSelectedId(u.id);
                          setInterested(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(u.id);
                            setInterested(false);
                          }
                        }}
                        className="cursor-pointer outline-none"
                        opacity={dim ? 0.2 : 1}
                      >
                        <rect
                          x={x + 1.5}
                          y={y + 1.5}
                          width={LOT_W - 3}
                          height={LOT_H - 3}
                          rx={3}
                          fill={isSel ? "#F26B1D" : c.fill}
                          stroke={isSel ? "#111" : c.stroke}
                          strokeWidth={isSel ? 2.5 : 1.2}
                          className="transition-[fill] duration-150 hover:brightness-95"
                        />
                        <text
                          x={x + LOT_W / 2}
                          y={y + LOT_H / 2 + 4}
                          textAnchor="middle"
                          className={cn("pointer-events-none text-[13px] font-bold", isSel ? "fill-white" : "fill-neutral-700")}
                        >
                          {lastNumber(u.code)}
                        </text>
                        {u.isCorner && (
                          <circle cx={x + LOT_W - 9} cy={y + 9} r={3} fill={isSel ? "#fff" : c.stroke} className="pointer-events-none" />
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Plano esquemático referencial. El punto en la esquina indica lote esquinero.</p>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        {!selected ? (
          <div className="flex h-full min-h-60 flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-white p-8 text-center">
            <MousePointerClick className="size-10 text-brand-orange" />
            <p className="mt-4 font-semibold">Elige un lote en el plano</p>
            <p className="mt-1 text-sm text-muted-foreground">Verás su superficie, precio y la cuota mensual con crédito directo.</p>
          </div>
        ) : interested ? (
          <div>
            <button type="button" onClick={() => setInterested(false)} className="mb-3 flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" /> Volver al lote
            </button>
            <ContactCard
              key={selected.id}
              {...contact}
              unitId={selected.id}
              whatsappMessage={`Hola, me interesa el ${selected.code} del proyecto ${projectName} (${formatUSD(selected.price)}). ¿Sigue disponible?`}
              defaultMessage={`Hola, me interesa el ${selected.code} del proyecto ${projectName}. ¿Podrían enviarme información y planes de pago?`}
            />
          </div>
        ) : (
          <div className="rounded-3xl border border-border bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-bold">{selected.code}</h3>
              <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                <span className={cn("size-2.5 rounded-full", COLORS[selected.status].dot)} />
                {UNIT_STATUS[selected.status]}
              </span>
            </div>
            <p className="mt-4 font-display text-3xl font-extrabold text-brand-orange">{formatUSD(selected.price)}</p>
            <p className="text-sm text-muted-foreground">{formatUSD(selected.price / selected.area)}/m²</p>

            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between border-b border-border pb-2">
                <dt className="text-muted-foreground">Superficie</dt>
                <dd className="font-semibold">{formatArea(selected.area)}</dd>
              </div>
              {selected.frontage && selected.depth && (
                <div className="flex justify-between border-b border-border pb-2">
                  <dt className="text-muted-foreground">Frente × fondo</dt>
                  <dd className="font-semibold">
                    {selected.frontage} × {selected.depth} m
                  </dd>
                </div>
              )}
              {selected.isCorner && (
                <div className="flex items-center gap-1.5 text-brand-orange">
                  <CornerDownRight className="size-4" /> Lote esquinero
                </div>
              )}
            </dl>

            {quota != null && credit && selected.status === "DISPONIBLE" && (
              <div className="mt-5 rounded-2xl bg-brand-black p-4 text-white">
                <p className="text-xs text-white/60">Con crédito directo</p>
                <p className="font-display text-2xl font-bold text-brand-orange">{formatUSD(quota)}/mes</p>
                <p className="mt-1 text-xs text-white/60">
                  Entrada {credit.minDownPct}% ({formatUSD((selected.price * credit.minDownPct) / 100)}) · {credit.maxMonths} meses
                  {credit.ratePct === 0 ? " · sin intereses" : ` · ${credit.ratePct}% anual`}
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={selected.status !== "DISPONIBLE"}
              onClick={() => setInterested(true)}
              className="mt-5 h-12 w-full rounded-full bg-brand-orange font-semibold text-white transition hover:bg-brand-orange-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
            >
              {selected.status === "DISPONIBLE" ? "Me interesa este lote" : `Lote ${UNIT_STATUS[selected.status].toLowerCase()}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
