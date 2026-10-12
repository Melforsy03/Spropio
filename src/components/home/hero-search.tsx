"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Home, MapPin, Search, Wallet } from "lucide-react";
import { PROVINCES } from "@/lib/ecuador";
import { ENABLED_PROPERTY_TYPES, OPERATIONS, type OperationSlug } from "@/lib/property-types";
import { cn } from "@/lib/utils";

const BUDGETS = [
  { value: "", label: "Cualquier precio" },
  { value: "0-20000", label: "Hasta $20.000" },
  { value: "20000-50000", label: "$20.000 – $50.000" },
  { value: "50000-100000", label: "$50.000 – $100.000" },
  { value: "100000-250000", label: "$100.000 – $250.000" },
  { value: "250000-", label: "Más de $250.000" },
];

function Field({
  icon: Icon,
  label,
  children,
  className,
}: {
  icon: typeof MapPin;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("group relative flex min-w-0 flex-1 items-center gap-3 px-5 py-3", className)}>
      <Icon className="size-5 shrink-0 text-brand-orange" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{label}</span>
        {children}
      </span>
    </label>
  );
}

const selectClass =
  "w-full cursor-pointer appearance-none truncate bg-transparent pr-6 text-[15px] font-medium text-neutral-900 outline-none";

export function HeroSearch() {
  const router = useRouter();
  const [operation, setOperation] = useState<OperationSlug>("venta");
  const [type, setType] = useState("terrenos");
  const [province, setProvince] = useState("");
  const [budget, setBudget] = useState("");

  function onSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // URL semántica: /venta/terrenos/manabi?precio=20000-50000
    if (operation === "proyectos") {
      router.push(`/proyectos${province ? `?provincia=${province}` : ""}`);
      return;
    }
    const path = [operation, type, province].filter(Boolean).join("/");
    router.push(`/${path}${budget ? `?precio=${budget}` : ""}`);
  }

  return (
    <div className="w-full max-w-4xl">
      <div className="mb-3 flex gap-1" role="tablist" aria-label="Tipo de operación">
        {OPERATIONS.map((op) => (
          <button
            key={op.slug}
            type="button"
            role="tab"
            aria-selected={operation === op.slug}
            onClick={() => setOperation(op.slug)}
            className={cn(
              "rounded-full px-5 py-2 text-sm font-semibold transition",
              operation === op.slug
                ? "bg-white text-brand-black"
                : "bg-white/10 text-white backdrop-blur hover:bg-white/20",
            )}
          >
            {op.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={onSubmit}
        className="flex flex-col divide-y divide-neutral-200 overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30 md:flex-row md:items-center md:divide-x md:divide-y-0 md:rounded-full md:pr-2"
      >
        <Field icon={Home} label="Tipo">
          <select
            aria-label="Tipo de inmueble"
            className={selectClass}
            value={type}
            onChange={(e) => setType(e.target.value)}
            disabled={operation === "proyectos"}
          >
            {ENABLED_PROPERTY_TYPES.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 bottom-4 size-4 text-neutral-400" />
        </Field>

        <Field icon={MapPin} label="Ubicación">
          <select
            aria-label="Provincia"
            className={selectClass}
            value={province}
            onChange={(e) => setProvince(e.target.value)}
          >
            <option value="">Todo Ecuador</option>
            {PROVINCES.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 bottom-4 size-4 text-neutral-400" />
        </Field>

        <Field icon={Wallet} label="Presupuesto">
          <select
            aria-label="Presupuesto"
            className={selectClass}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          >
            {BUDGETS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 bottom-4 size-4 text-neutral-400" />
        </Field>

        <div className="p-3 md:p-0">
          <button
            type="submit"
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-brand-orange px-8 font-semibold text-white transition hover:bg-brand-orange-hover md:w-auto"
          >
            <Search className="size-5" />
            Buscar
          </button>
        </div>
      </form>
    </div>
  );
}
