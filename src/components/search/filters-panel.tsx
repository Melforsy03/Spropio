"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RotateCcw, Search } from "lucide-react";
import { PROVINCES } from "@/lib/ecuador";
import { ENABLED_PROPERTY_TYPES } from "@/lib/property-types";
import {
  FLAGS,
  LAND_USES,
  SERVICES,
  TOPOGRAPHIES,
  filtersToUrl,
  type FlagKey,
  type Range,
  type SearchFilters,
  type ServiceKey,
} from "@/lib/search/filters";
import { cn } from "@/lib/utils";

type Option = { slug: string; name: string };

export type FiltersPanelProps = {
  filters: SearchFilters;
  cantons: Option[];
  sectors: Option[];
  /** Terrenos y quintas muestran filtros de lote; el resto, habitaciones y baños. */
  isLand: boolean;
};

const PRICE_PRESETS: { label: string; range: Range }[] = [
  { label: "Hasta $20k", range: { max: 20000 } },
  { label: "$20k–50k", range: { min: 20000, max: 50000 } },
  { label: "$50k–100k", range: { min: 50000, max: 100000 } },
  { label: "$100k–250k", range: { min: 100000, max: 250000 } },
  { label: "+$250k", range: { min: 250000 } },
];

const FEATURE_FLAGS: FlagKey[] = ["vista-mar", "cerrada", "escrituras"];
const FINANCE_FLAGS: FlagKey[] = ["credito-directo", "biess", "banco"];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title} className="border-b border-border py-5 last:border-0">
      <p className="mb-3 text-sm font-semibold text-foreground">{title}</p>
      {children}
    </div>
  );
}

const selectClass =
  "h-11 w-full rounded-xl border border-input bg-white px-3 text-sm outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 disabled:opacity-50";

function CheckRow({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-1.5 text-sm text-foreground/85 hover:text-foreground">
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-md border transition",
          checked ? "border-brand-orange bg-brand-orange text-white" : "border-input bg-white",
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}

function RangeInputs({
  value,
  onCommit,
  prefix,
  suffix,
}: {
  value: Range;
  onCommit: (r: Range) => void;
  prefix?: string;
  suffix?: string;
}) {
  const [min, setMin] = useState(value.min?.toString() ?? "");
  const [max, setMax] = useState(value.max?.toString() ?? "");
  const commit = () => {
    const n = (s: string) => (s.trim() === "" ? undefined : Math.max(0, Number(s.replace(/\D/g, ""))));
    const next = { min: n(min), max: n(max) };
    if (next.min !== value.min || next.max !== value.max) onCommit(next);
  };
  const input = (v: string, set: (s: string) => void, label: string) => (
    <label className="relative flex-1">
      <span className="sr-only">{label}</span>
      {prefix && <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">{prefix}</span>}
      <input
        inputMode="numeric"
        placeholder={label}
        value={v}
        onChange={(e) => set(e.target.value.replace(/[^\d]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className={cn(selectClass, prefix && "pl-7", suffix && "pr-9")}
      />
      {suffix && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span>}
    </label>
  );
  return (
    <div className="flex items-center gap-2">
      {input(min, setMin, "Mínimo")}
      <span className="text-muted-foreground">–</span>
      {input(max, setMax, "Máximo")}
    </div>
  );
}

export function FiltersPanel({ filters, cantons, sectors, isLand }: FiltersPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q ?? "");

  const go = (patch: Partial<SearchFilters>) =>
    startTransition(() => router.push(filtersToUrl(filters, patch), { scroll: false }));

  const toggleIn = <T extends string>(list: T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  const toggleFlag = (flag: FlagKey) => go({ flags: toggleIn(filters.flags, flag) });

  const sameRange = (a: Range, b: Range) => a.min === b.min && a.max === b.max;

  return (
    <div className="relative">
      {pending && (
        <div className="absolute top-0 right-0 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> Actualizando
        </div>
      )}

      <Section title="Operación">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
          {(["venta", "alquiler", "anticresis"] as const).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => go({ operation: op })}
              className={cn(
                "rounded-lg py-2 text-sm font-medium capitalize transition",
                filters.operation === op ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {op}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Tipo de inmueble">
        <select aria-label="Tipo de inmueble" className={selectClass} value={filters.type} onChange={(e) => go({ type: e.target.value })}>
          {ENABLED_PROPERTY_TYPES.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.label}
            </option>
          ))}
        </select>
      </Section>

      <Section title="Ubicación">
        <div className="space-y-2">
          <select
            aria-label="Provincia"
            className={selectClass}
            value={filters.province ?? ""}
            onChange={(e) => go({ province: e.target.value || undefined, bbox: undefined })}
          >
            <option value="">Todo Ecuador</option>
            {PROVINCES.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Cantón"
            className={selectClass}
            value={filters.canton ?? ""}
            disabled={!filters.province}
            onChange={(e) => go({ canton: e.target.value || undefined, bbox: undefined })}
          >
            <option value="">{filters.province ? "Todos los cantones" : "Elige una provincia"}</option>
            {cantons.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          {sectors.length > 0 && (
            <select
              aria-label="Sector"
              className={selectClass}
              value={filters.sector ?? ""}
              onChange={(e) => go({ sector: e.target.value || undefined })}
            >
              <option value="">Todos los sectores</option>
              {sectors.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </Section>

      <Section title="Palabra clave">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: q.trim() || undefined });
          }}
          className="relative"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ej.: playa, esquinero, lotización"
            className={cn(selectClass, "pr-10")}
            aria-label="Palabra clave"
          />
          <button type="submit" aria-label="Buscar" className="absolute top-1/2 right-2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-brand-orange">
            <Search className="size-4" />
          </button>
        </form>
      </Section>

      <Section title="Precio (USD)">
        <RangeInputs key={`p${filters.price.min}-${filters.price.max}`} value={filters.price} prefix="$" onCommit={(price) => go({ price })} />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((p) => {
            const active = sameRange(filters.price, p.range);
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => go({ price: active ? {} : p.range })}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition",
                  active ? "border-brand-orange bg-brand-orange-soft text-brand-orange" : "border-border bg-white hover:border-foreground/30",
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title={isLand ? "Superficie del terreno" : "Área de construcción"}>
        <RangeInputs key={`a${filters.area.min}-${filters.area.max}`} value={filters.area} suffix="m²" onCommit={(area) => go({ area })} />
      </Section>

      {!isLand && (
        <Section title="Habitaciones y baños">
          {(
            [
              ["bedrooms", "Habitaciones"],
              ["bathrooms", "Baños"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="mb-3 last:mb-0">
              <p className="mb-1.5 text-xs text-muted-foreground">{label}</p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => go({ [key]: filters[key] === n ? undefined : n })}
                    className={cn(
                      "h-9 flex-1 rounded-lg border text-sm font-medium transition",
                      filters[key] === n ? "border-brand-orange bg-brand-orange-soft text-brand-orange" : "border-border bg-white hover:border-foreground/30",
                    )}
                  >
                    {n}+
                  </button>
                ))}
              </div>
            </div>
          ))}
        </Section>
      )}

      {isLand && (
        <>
          <Section title="Uso de suelo">
            {Object.entries(LAND_USES).map(([key, { label }]) => (
              <CheckRow key={key} label={label} checked={filters.landUse.includes(key)} onChange={() => go({ landUse: toggleIn(filters.landUse, key) })} />
            ))}
          </Section>
          <Section title="Topografía">
            {Object.entries(TOPOGRAPHIES).map(([key, { label }]) => (
              <CheckRow key={key} label={label} checked={filters.topography.includes(key)} onChange={() => go({ topography: toggleIn(filters.topography, key) })} />
            ))}
          </Section>
          <Section title="Servicios básicos">
            {(Object.entries(SERVICES) as [ServiceKey, string][]).map(([key, label]) => (
              <CheckRow key={key} label={label} checked={filters.services.includes(key)} onChange={() => go({ services: toggleIn(filters.services, key) })} />
            ))}
          </Section>
        </>
      )}

      <Section title="Características">
        {FEATURE_FLAGS.map((flag) => (
          <CheckRow key={flag} label={FLAGS[flag]} checked={filters.flags.includes(flag)} onChange={() => toggleFlag(flag)} />
        ))}
      </Section>

      <Section title="Financiamiento">
        {FINANCE_FLAGS.map((flag) => (
          <CheckRow key={flag} label={FLAGS[flag]} checked={filters.flags.includes(flag)} onChange={() => toggleFlag(flag)} />
        ))}
      </Section>

      <Section title="Confianza">
        <CheckRow label={FLAGS.verificado} checked={filters.flags.includes("verificado")} onChange={() => toggleFlag("verificado")} />
      </Section>

      <button
        type="button"
        onClick={() => {
          setQ("");
          go({
            q: undefined, sector: undefined, price: {}, area: {}, bedrooms: undefined, bathrooms: undefined,
            landUse: [], topography: [], services: [], flags: [], bbox: undefined,
          });
        }}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <RotateCcw className="size-4" />
        Limpiar filtros
      </button>
    </div>
  );
}
