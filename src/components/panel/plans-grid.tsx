import Link from "next/link";
import { Check } from "lucide-react";
import { whatsappLink } from "@/lib/contact";
import { cn } from "@/lib/utils";

type Plan = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceMonthly: number;
  priceYearly: number | null;
  features: string[];
};

const usd = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 });

/**
 * Tarjetas de planes. Hasta tener pasarela de pago (Fase 7), los planes de pago se solicitan por
 * WhatsApp y el equipo los activa desde el panel de administración.
 */
export function PlansGrid({ plans, currentSlug, whatsapp, ctaHref }: { plans: Plan[]; currentSlug?: string; whatsapp: string; ctaHref?: string }) {
  const highlight = "agente-pro";
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {plans.map((p) => {
        const current = p.slug === currentSlug;
        const featured = p.slug === highlight;
        return (
          <article
            key={p.id}
            className={cn(
              "relative flex flex-col rounded-3xl border bg-white p-6",
              featured ? "border-brand-orange shadow-xl shadow-brand-orange/10" : "border-border",
              current && "ring-2 ring-brand-black",
            )}
          >
            {featured && <span className="absolute -top-3 left-6 rounded-full bg-brand-orange px-3 py-1 text-xs font-bold text-white">Más elegido</span>}
            <h3 className="font-display text-xl font-extrabold">{p.name}</h3>
            {p.description && <p className="mt-1 min-h-10 text-sm text-muted-foreground">{p.description}</p>}
            <p className="mt-4">
              <span className="font-display text-3xl font-extrabold">{p.priceMonthly === 0 ? "Gratis" : usd.format(p.priceMonthly)}</span>
              {p.priceMonthly > 0 && <span className="text-sm text-muted-foreground"> /mes + IVA</span>}
            </p>
            {p.priceYearly ? <p className="text-xs text-muted-foreground">o {usd.format(p.priceYearly)} al año</p> : <p className="text-xs">&nbsp;</p>}
            <ul className="mt-5 flex-1 space-y-2 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand-orange" /> {f}
                </li>
              ))}
            </ul>
            {current ? (
              <span className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-muted text-sm font-semibold">Tu plan actual</span>
            ) : p.priceMonthly === 0 ? (
              <Link href={ctaHref ?? "/panel/avisos/nuevo"} className="mt-6 inline-flex h-11 items-center justify-center rounded-full border border-border text-sm font-semibold hover:bg-muted">
                Publicar gratis
              </Link>
            ) : (
              <a
                href={whatsappLink(whatsapp, `Hola Spropio, quiero contratar el plan ${p.name} (${usd.format(p.priceMonthly)}/mes).`)}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  "mt-6 inline-flex h-11 items-center justify-center rounded-full text-sm font-semibold",
                  featured ? "bg-brand-orange text-white hover:bg-brand-orange-hover" : "bg-brand-black text-white hover:bg-brand-graphite",
                )}
              >
                Contratar
              </a>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function toPlanCards(plans: { id: string; slug: string; name: string; description: string | null; priceMonthly: unknown; priceYearly: unknown; features: unknown }[]): Plan[] {
  return plans.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    priceMonthly: Number(p.priceMonthly),
    priceYearly: p.priceYearly == null ? null : Number(p.priceYearly),
    features: Array.isArray(p.features) ? (p.features as string[]) : [],
  }));
}
