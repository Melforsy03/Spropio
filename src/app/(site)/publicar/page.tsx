import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, BarChart3, Camera, MapPinned, MessageCircle, ShieldCheck } from "lucide-react";
import { PlansGrid, toPlanCards } from "@/components/panel/plans-grid";
import { db } from "@/lib/db";
import { HERO_IMAGE } from "@/lib/home-content";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Publica tu terreno o propiedad gratis",
  description: "Vende o alquila tu terreno, casa o departamento en Ecuador. Publica gratis en Spropio y recibe consultas por WhatsApp.",
};

export const revalidate = 600;

const STEPS = [
  { icon: MapPinned, title: "Cuéntanos del inmueble", text: "Tipo, ubicación en el mapa, características y precio. Te guiamos paso a paso." },
  { icon: Camera, title: "Sube tus fotos", text: "Las optimizamos y les ponemos la marca de agua de Spropio automáticamente." },
  { icon: ShieldCheck, title: "Lo revisamos", text: "Verificamos cada aviso para que los compradores confíen. Normalmente en menos de 24 horas." },
  { icon: MessageCircle, title: "Recibe consultas", text: "Te escriben por WhatsApp o formulario, y las gestionas desde tu panel." },
];

const BENEFITS = [
  { icon: BarChart3, title: "Estadísticas", text: "Vistas, contactos y clics de WhatsApp de cada aviso, día por día." },
  { icon: BadgeCheck, title: "Sello Verificado", text: "Valida tus documentos y destaca frente a los demás anuncios." },
  { icon: MessageCircle, title: "Mini CRM", text: "Organiza a tus interesados, registra llamadas y agenda visitas." },
];

export default async function PublishPage() {
  const [plans, faqs, settings] = await Promise.all([
    db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.faq.findMany({ where: { category: "Anunciantes", active: true }, orderBy: { sortOrder: "asc" } }),
    getSettings(),
  ]);

  return (
    <>
      <section className="relative overflow-hidden bg-brand-black text-white">
        <Image src={HERO_IMAGE} alt="" fill priority sizes="100vw" className="object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <p className="text-sm font-semibold tracking-wider text-brand-orange uppercase">Para dueños, agentes e inmobiliarias</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight font-extrabold sm:text-5xl">
            Vende tu terreno <span className="text-brand-orange">más rápido</span>, sin intermediarios.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-white/75">Tu primer aviso es gratis. Llega a compradores de todo el Ecuador y del exterior.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/panel/avisos/nuevo" className="inline-flex h-12 items-center rounded-full bg-brand-orange px-7 font-semibold hover:bg-brand-orange-hover">
              Publicar gratis
            </Link>
            <a href="#planes" className="inline-flex h-12 items-center rounded-full border border-white/25 px-7 font-semibold hover:bg-white/10">
              Ver planes
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center font-display text-3xl font-extrabold">Publicar es así de fácil</h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="rounded-3xl border border-border bg-white p-6">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-orange-soft">
                <Icon className="size-6 text-brand-orange" />
              </span>
              <p className="mt-4 text-xs font-bold text-muted-foreground">PASO {i + 1}</p>
              <h3 className="mt-1 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4 rounded-3xl bg-muted/60 p-6">
              <Icon className="size-6 shrink-0 text-brand-orange" />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="planes" className="scroll-mt-24 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-3xl font-extrabold">Planes para cada anunciante</h2>
          <p className="mx-auto mt-2 mb-10 max-w-2xl text-center text-muted-foreground">Precios en dólares, más IVA. Sin permanencia: cambias o cancelas cuando quieras.</p>
          <PlansGrid plans={toPlanCards(plans)} whatsapp={settings.contact.whatsapp} />
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="mb-6 font-display text-3xl font-extrabold">Preguntas frecuentes</h2>
          <div className="divide-y divide-border rounded-3xl border border-border bg-white">
            {faqs.map((f) => (
              <details key={f.id} className="group p-5">
                <summary className="cursor-pointer list-none font-semibold marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {f.question}
                    <span className="text-brand-orange transition group-open:rotate-45">+</span>
                  </span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
