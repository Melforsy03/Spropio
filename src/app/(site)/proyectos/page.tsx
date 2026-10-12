import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Building2 } from "lucide-react";
import { formatUSD } from "@/lib/format";
import { PROJECT_STATUS } from "@/lib/labels";
import { listProjects, projectProvinces } from "@/lib/queries/projects";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Proyectos y lotizaciones en Ecuador",
  description: "Lotizaciones, urbanizaciones y proyectos inmobiliarios en preventa en todo el Ecuador. Elige tu lote en el masterplan interactivo y financia con crédito directo.",
  alternates: { canonical: "/proyectos" },
};

type Props = { searchParams: Promise<{ provincia?: string }> };

export default async function ProjectsPage({ searchParams }: Props) {
  const { provincia } = await searchParams;
  const [projects, provinces] = await Promise.all([listProjects(provincia), projectProvinces()]);

  return (
    <>
      <section className="bg-brand-black">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="mb-3 flex items-center gap-3 text-sm font-semibold tracking-[0.2em] text-brand-orange uppercase">
            <span className="h-px w-10 bg-brand-orange" /> Proyectos
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-white sm:text-5xl">Lotizaciones y proyectos en preventa</h1>
          <p className="mt-4 max-w-2xl text-white/65">
            Elige tu lote directamente en el masterplan, mira en tiempo real cuáles están disponibles y calcula tu cuota con crédito directo.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {[{ slug: undefined, name: "Todas", count: undefined }, ...provinces].map((p) => (
              <Link
                key={p.slug ?? "todas"}
                href={p.slug ? `/proyectos?provincia=${p.slug}` : "/proyectos"}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm transition",
                  provincia === p.slug ? "border-brand-orange bg-brand-orange text-white" : "border-white/15 text-white/80 hover:border-white/40",
                )}
              >
                {p.name}
                {p.count != null && <span className="opacity-60"> ({p.count})</span>}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center">
            <Building2 className="size-10 text-muted-foreground" />
            <p className="mt-4 font-semibold">Aún no hay proyectos publicados en esta provincia.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <Link key={p.id} href={`/proyectos/${p.slug}`} className="group overflow-hidden rounded-3xl border border-border bg-white transition hover:-translate-y-1 hover:shadow-xl">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image src={p.image} alt={p.name} fill sizes="(min-width: 1024px) 33vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  <span className="absolute top-3 left-3 rounded-full bg-brand-black/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                    {PROJECT_STATUS[p.status]}
                  </span>
                  <span className="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-brand-orange text-white transition group-hover:rotate-45">
                    <ArrowUpRight className="size-5" />
                  </span>
                </div>
                <div className="p-5">
                  <h2 className="text-lg font-bold">{p.name}</h2>
                  <p className="text-sm text-muted-foreground">{p.location}</p>
                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Lotes desde</p>
                      <p className="font-display text-xl font-bold text-brand-orange">{formatUSD(p.priceFrom)}</p>
                    </div>
                    <p className="text-sm">
                      <strong>{p.lotsAvailable}</strong> <span className="text-muted-foreground">disponibles</span>
                    </p>
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Avance de obra</span>
                      <span>{p.progressPct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-brand-orange" style={{ width: `${p.progressPct}%` }} />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
