import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Calculator,
  CircleDollarSign,
  Handshake,
  Home,
  MapPin,
  LandPlot,
  ShieldCheck,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/brand/social-icons";
import { HeroSearch } from "@/components/home/hero-search";
import { ProjectsShowcase } from "@/components/home/projects-showcase";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WhatsAppFloat } from "@/components/layout/whatsapp-float";
import { CompareBar } from "@/components/property/compare-bar";
import { PropertyCard } from "@/components/property/property-card";
import { Button } from "@/components/ui/button";
import { HERO_IMAGE, POPULAR_LOCATIONS, STATS } from "@/lib/home-content";
import { getFeaturedListings } from "@/lib/queries/listings";
import { getFeaturedProjects } from "@/lib/queries/projects";

// La portada se regenera cada 5 minutos con los destacados de la base de datos.
export const revalidate = 300;

const CATEGORIES = [
  { icon: MapPin, label: "Terrenos", text: "Lotes urbanos, de playa y agrícolas", href: "/venta/terrenos" },
  { icon: Home, label: "Casas", text: "Casas y departamentos listos", href: "/venta/casas" },
  { icon: Building2, label: "Proyectos", text: "Lotizaciones y preventas", href: "/proyectos" },
  { icon: CircleDollarSign, label: "Financiamiento", text: "Crédito directo y bancario", href: "/financiamiento" },
  { icon: Handshake, label: "Asesoría", text: "Legal, avalúos y trámites", href: "/asesoria" },
];

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: "Sello Spropio Verificado",
    text: "Revisamos escrituras, gravámenes y pago de predios para que compres con tranquilidad.",
  },
  {
    icon: Calculator,
    title: "Sabes cuánto pagas al mes",
    text: "Cada terreno muestra su cuota con crédito directo o bancario, sin sorpresas.",
  },
  {
    icon: WhatsAppIcon,
    title: "Contacto directo por WhatsApp",
    text: "Habla con el vendedor o con un asesor Spropio en segundos.",
  },
  {
    icon: LandPlot,
    title: "Masterplan interactivo",
    text: "Elige tu lote sobre el plano de la lotización y ve en tiempo real cuáles están disponibles.",
  },
];

function SectionHeading({
  eyebrow,
  title,
  text,
  dark = false,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  dark?: boolean;
}) {
  return (
    <div className="max-w-2xl">
      <p className="mb-3 flex items-center gap-3 text-sm font-semibold tracking-[0.2em] text-brand-orange uppercase">
        <span className="h-px w-10 bg-brand-orange" />
        {eyebrow}
      </p>
      <h2 className={`text-3xl font-bold sm:text-4xl ${dark ? "text-white" : "text-brand-black"}`}>{title}</h2>
      {text && <p className={`mt-4 text-base ${dark ? "text-white/65" : "text-muted-foreground"}`}>{text}</p>}
    </div>
  );
}

export default async function HomePage() {
  const [listings, projects] = await Promise.all([getFeaturedListings(6), getFeaturedProjects(4)]);

  return (
    <>
      <SiteHeader overlay />

      <main>
        {/* HERO */}
        <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-brand-black">
          <Image
            src={HERO_IMAGE}
            alt="Atardecer en la costa ecuatoriana"
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover opacity-80"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/50 to-black/10" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-brand-black to-transparent" />

          <div className="mx-auto w-full max-w-7xl px-4 pt-28 pb-20 sm:px-6 lg:px-8">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm text-white backdrop-blur">
              <BadgeCheck className="size-4 text-brand-orange" />
              El portal de terrenos del Ecuador
            </p>
            <h1 className="max-w-3xl text-4xl leading-[1.05] font-extrabold text-white sm:text-6xl lg:text-7xl">
              Tu terreno <span className="text-brand-orange">más cerca</span> de ti
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/75">
              Terrenos, casas y proyectos en las 24 provincias. Con financiamiento directo, documentos
              verificados y asesoría en cada paso.
            </p>
            <div className="mt-10">
              <HeroSearch />
            </div>
          </div>
        </section>

        {/* ESTADÍSTICAS */}
        <section className="bg-brand-black">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden border-y border-white/10 bg-white/10 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="bg-brand-black px-6 py-10 text-center">
                <p className="font-display text-4xl font-extrabold text-white sm:text-5xl">
                  {s.value.toLocaleString("es-EC")}
                  <span className="text-brand-orange">{s.suffix}</span>
                </p>
                <p className="mt-2 text-sm text-white/60">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CATEGORÍAS */}
        <section className="bg-brand-black pt-16 pb-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {CATEGORIES.map(({ icon: Icon, label, text, href }) => (
                <Link
                  key={label}
                  href={href}
                  className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition last:col-span-2 sm:last:col-span-1 hover:border-brand-orange/60 hover:bg-white/[0.06]"
                >
                  <span className="grid size-12 place-items-center rounded-xl bg-brand-orange/15 text-brand-orange transition group-hover:bg-brand-orange group-hover:text-white">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-white">{label}</h3>
                  <p className="mt-1 text-sm text-white/55">{text}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* DESTACADOS */}
        <section className="py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                eyebrow="Destacados"
                title="Terrenos y propiedades destacadas"
                text="Una selección de oportunidades en la costa, sierra y oriente, muchas con crédito directo."
              />
              <Link
                href="/venta/terrenos"
                className="group flex shrink-0 items-center gap-2 font-semibold text-brand-black hover:text-brand-orange"
              >
                Ver todos
                <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <PropertyCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </section>

        {/* PROYECTOS */}
        <section className="bg-brand-black py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                dark
                eyebrow="Proyectos"
                title="Lotizaciones y proyectos en preventa"
                text="Elige tu lote directamente sobre el masterplan y asegura el mejor precio de lanzamiento."
              />
              <Link
                href="/proyectos"
                className="group flex shrink-0 items-center gap-2 font-semibold text-white hover:text-brand-orange"
              >
                Ver proyectos
                <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="mt-12">
              <ProjectsShowcase projects={projects} />
            </div>
          </div>
        </section>

        {/* UBICACIONES POPULARES */}
        <section className="py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Explora"
              title="Las zonas más buscadas"
              text="Desde la playa hasta la sierra: encuentra terrenos en las ciudades con mayor plusvalía del país."
            />
            <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-6">
              {POPULAR_LOCATIONS.map((loc, i) => (
                <Link
                  key={loc.name}
                  href={loc.href}
                  className={`group relative h-56 overflow-hidden rounded-2xl md:h-64 ${
                    i < 2 ? "md:col-span-3" : "md:col-span-2"
                  } ${i === POPULAR_LOCATIONS.length - 1 ? "col-span-2 md:col-span-2" : ""}`}
                >
                  <Image
                    src={loc.image}
                    alt={`Terrenos en ${loc.name}`}
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/0" />
                  <div className="absolute bottom-0 p-5 text-white">
                    <h3 className="text-2xl font-bold">{loc.name}</h3>
                    <p className="text-sm text-white/75">
                      {loc.province} · {loc.count} propiedades
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* BENEFICIOS */}
        <section className="border-y border-border bg-white py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="¿Por qué Spropio?" title="Comprar un terreno nunca fue tan claro" />
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {BENEFITS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl border border-border p-6 transition hover:border-brand-orange/50 hover:shadow-lg">
                  <span className="grid size-12 place-items-center rounded-xl bg-brand-orange-soft text-brand-orange">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA PUBLICAR */}
        <section className="py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-brand-black px-8 py-16 sm:px-16">
              <div className="absolute -top-24 -right-24 size-80 rounded-full bg-brand-orange/25 blur-3xl" />
              <div className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-brand-orange/10 blur-3xl" />
              <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <h2 className="text-3xl font-bold text-white sm:text-4xl">
                    ¿Tienes un terreno para vender? <span className="text-brand-orange">Publícalo gratis.</span>
                  </h2>
                  <p className="mt-4 text-white/65">
                    Llega a miles de compradores en todo el Ecuador. Dueños directos, agentes e inmobiliarias:
                    elige el plan que mejor se adapte a ti.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button asChild size="lg" className="h-13 rounded-full bg-brand-orange px-8 text-base font-semibold hover:bg-brand-orange-hover">
                    <Link href="/publicar">Publicar ahora</Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="h-13 rounded-full border-white/25 bg-transparent px-8 text-base text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link href="/planes">Ver planes</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      <WhatsAppFloat />
      <CompareBar />
    </>
  );
}
