import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatUSD } from "@/lib/format";
import type { ProjectCard } from "@/lib/queries/projects";

// Columnas verticales numeradas que se expanden al pasar el cursor (estilo moodboard "Agressov").
export function ProjectsShowcase({ projects }: { projects: ProjectCard[] }) {
  return (
    <div className="flex flex-col gap-2 md:h-[560px] md:flex-row">
      {projects.map((project, i) => (
        <Link
          key={project.id}
          href={`/proyectos/${project.slug}`}
          className="group relative h-72 overflow-hidden rounded-2xl md:h-full md:flex-1 md:transition-[flex-grow] md:duration-700 md:ease-out md:hover:flex-[2.2]"
        >
          <Image
            src={project.image}
            alt={project.name}
            fill
            sizes="(min-width: 768px) 40vw, 100vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/20 to-black/80" />
          <div className="absolute inset-0 flex flex-col justify-between p-6 text-white">
            <div>
              <span className="font-display text-sm font-semibold tracking-[0.3em] text-brand-orange">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-2xl font-bold">{project.name}</h3>
              <p className="text-sm text-white/75">{project.location}</p>
            </div>
            <div className="flex items-end justify-between gap-4">
              <div className="text-sm">
                <p className="text-white/70">Lotes desde</p>
                <p className="font-display text-xl font-bold">{formatUSD(project.priceFrom)}</p>
                <p className="mt-1 text-white/70">{project.lotsAvailable} disponibles</p>
              </div>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-orange transition group-hover:rotate-45">
                <ArrowUpRight className="size-5" />
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
