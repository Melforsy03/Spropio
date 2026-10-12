import Link from "next/link";
import { cn } from "@/lib/utils";

/** Medidor de cupo: el relleno pasa a ámbar y rojo al acercarse al límite. */
export function Meter({ label, used, total }: { label: string; used: number; total: number }) {
  const pct = total ? Math.min(100, (used / total) * 100) : 100;
  const tone = total === 0 ? "bg-neutral-300" : pct >= 100 ? "bg-red-600" : pct >= 80 ? "bg-amber-500" : "bg-brand-orange";
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">
          {used} <span className="font-normal text-muted-foreground">de {total}</span>
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-orange-soft" role="meter" aria-valuemin={0} aria-valuemax={total} aria-valuenow={used} aria-label={label}>
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function PlanUsage({
  plan,
  active,
  featured,
  endsAt,
}: {
  plan: { name: string; maxActiveListings: number; featuredSlots: number; maxPhotosPerListing: number; listingDurationDays: number };
  active: number;
  featured: number;
  endsAt?: Date | null;
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Tu plan</p>
          <p className="font-display text-xl font-extrabold">{plan.name}</p>
          {endsAt && <p className="text-xs text-muted-foreground">Vence el {endsAt.toLocaleDateString("es-EC", { dateStyle: "long" })}</p>}
        </div>
        <Link href="/panel/plan" className="rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted">
          Mejorar
        </Link>
      </div>
      <div className="space-y-4">
        <Meter label="Avisos activos" used={active} total={plan.maxActiveListings} />
        <Meter label="Destacados" used={featured} total={plan.featuredSlots} />
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Hasta {plan.maxPhotosPerListing} fotos por aviso · {plan.listingDurationDays} días de publicación
      </p>
    </section>
  );
}
