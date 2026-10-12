"use client";

import { useState } from "react";
import { Calculator, Info } from "lucide-react";
import { formatUSD, monthlyPayment } from "@/lib/format";
import { cn } from "@/lib/utils";

type Mode = "directo" | "banco" | "biess";

type Props = {
  price: number;
  direct?: { minDownPct: number; maxMonths: number; ratePct: number };
  acceptsBank: boolean;
  acceptsBiess: boolean;
  /** Tasas referenciales (configuración del panel). */
  rates?: { bank: number; biess: number };
};

// Plazos y entradas típicos para vivienda en Ecuador; las tasas vienen de la configuración y el usuario puede ajustarlas.
const BASE: Record<Exclude<Mode, "directo">, { rate: number; months: number; down: number; maxMonths: number }> = {
  banco: { rate: 9.5, months: 180, down: 30, maxMonths: 240 },
  biess: { rate: 7.9, months: 240, down: 20, maxMonths: 300 },
};

const LABEL: Record<Mode, string> = { directo: "Crédito directo", banco: "Banco", biess: "BIESS" };

export function CreditCalculator({ price, direct, acceptsBank, acceptsBiess, rates }: Props) {
  const DEFAULTS = {
    banco: { ...BASE.banco, rate: rates?.bank ?? BASE.banco.rate },
    biess: { ...BASE.biess, rate: rates?.biess ?? BASE.biess.rate },
  };
  const modes: Mode[] = [direct ? "directo" : null, "banco", acceptsBiess ? "biess" : null].filter(Boolean) as Mode[];
  const [mode, setMode] = useState<Mode>(modes[0]);

  const cfg =
    mode === "directo" && direct
      ? { rate: direct.ratePct, months: direct.maxMonths, down: direct.minDownPct, maxMonths: direct.maxMonths, minDown: direct.minDownPct, fixedRate: true }
      : { ...DEFAULTS[mode as "banco" | "biess"], minDown: 10, fixedRate: false };

  const [down, setDown] = useState(cfg.down);
  const [months, setMonths] = useState(cfg.months);
  const [rate, setRate] = useState(cfg.rate);

  const switchMode = (m: Mode) => {
    setMode(m);
    const c = m === "directo" && direct ? { rate: direct.ratePct, months: direct.maxMonths, down: direct.minDownPct } : DEFAULTS[m as "banco" | "biess"];
    setDown(c.down);
    setMonths(c.months);
    setRate(c.rate);
  };

  const downAmount = (price * down) / 100;
  const financed = price - downAmount;
  const quota = monthlyPayment(financed, rate / 100, months);
  const interest = quota * months - financed;

  const termOptions = Array.from(new Set([12, 24, 36, 48, 60, 72, 120, 180, 240, 300, cfg.maxMonths]))
    .filter((m) => m <= cfg.maxMonths)
    .sort((a, b) => a - b);

  return (
    <section className="rounded-3xl border border-border bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Calculator className="size-5 text-brand-orange" />
        ¿Cuánto pagarías al mes?
      </h2>

      <div className="mt-5 flex gap-1 rounded-xl bg-muted p-1">
        {modes.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={cn(
              "flex-1 rounded-lg py-2 text-sm font-semibold transition",
              mode === m ? "bg-white shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {LABEL[m]}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="space-y-5">
          <label className="block">
            <span className="flex justify-between text-sm">
              <span className="font-medium">Entrada</span>
              <span className="text-muted-foreground">
                {down}% · <strong className="text-foreground">{formatUSD(downAmount)}</strong>
              </span>
            </span>
            <input
              type="range"
              min={cfg.minDown}
              max={90}
              step={5}
              value={down}
              onChange={(e) => setDown(Number(e.target.value))}
              className="mt-3 w-full accent-[var(--color-brand-orange)]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium">Plazo</span>
            <select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="mt-2 h-11 w-full rounded-xl border border-input bg-white px-3 text-sm outline-none focus:border-brand-orange"
            >
              {termOptions.map((m) => (
                <option key={m} value={m}>
                  {m} meses {m >= 24 && m % 12 === 0 ? `(${m / 12} años)` : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium">Tasa de interés anual</span>
            <div className="relative mt-2">
              <input
                type="number"
                min={0}
                max={30}
                step={0.1}
                value={rate}
                disabled={cfg.fixedRate}
                onChange={(e) => setRate(Math.max(0, Number(e.target.value)))}
                className="h-11 w-full rounded-xl border border-input bg-white px-3 pr-8 text-sm outline-none focus:border-brand-orange disabled:bg-muted"
              />
              <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">%</span>
            </div>
            {cfg.fixedRate && (
              <span className="mt-1 block text-xs text-muted-foreground">
                {rate === 0 ? "Sin intereses: condición del vendedor." : "Tasa definida por el vendedor."}
              </span>
            )}
          </label>
        </div>

        <div className="flex flex-col justify-center rounded-2xl bg-brand-black p-6 text-white">
          <p className="text-sm text-white/60">Cuota mensual estimada</p>
          <p className="mt-1 font-display text-4xl font-extrabold text-brand-orange">{formatUSD(quota)}</p>
          <dl className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-white/60">Monto a financiar</dt>
              <dd className="font-semibold">{formatUSD(financed)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/60">Intereses totales</dt>
              <dd className="font-semibold">{formatUSD(interest)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/60">Total a pagar</dt>
              <dd className="font-semibold">{formatUSD(downAmount + quota * months)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <p className="mt-5 flex items-start gap-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Simulación referencial con amortización francesa. {mode !== "directo" && "Las tasas reales dependen de la entidad financiera y de tu perfil. "}
        {!acceptsBank && mode === "banco" && "Consulta al anunciante si acepta crédito bancario."}
      </p>
    </section>
  );
}
