import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MapPinned, MessageCircle } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { HERO_IMAGE } from "@/lib/home-content";

const POINTS = [
  { icon: MapPinned, text: "Terrenos, lotes y proyectos en las 24 provincias" },
  { icon: BadgeCheck, text: "Avisos revisados y propiedades verificadas" },
  { icon: MessageCircle, text: "Contacto directo por WhatsApp con el anunciante" },
];

// Pantalla dividida: foto y propuesta de valor a la izquierda (solo escritorio), formulario a la derecha.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] xl:grid-cols-[minmax(0,1fr)_640px]">
      <aside className="relative hidden overflow-hidden bg-brand-black lg:block">
        <Image src={HERO_IMAGE} alt="" fill priority sizes="60vw" className="object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/30" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link href="/" aria-label="Spropio, ir al inicio">
            <Logo className="h-10" />
          </Link>
          <div className="max-w-lg">
            <p className="font-display text-4xl leading-tight font-extrabold">
              Tu terreno <span className="text-brand-orange">más cerca</span> de ti.
            </p>
            <ul className="mt-8 space-y-4">
              {POINTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-white/85">
                  <span className="grid size-9 place-items-center rounded-full bg-white/10">
                    <Icon className="size-4.5 text-brand-orange" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <main className="flex flex-col bg-background">
        <div className="flex items-center justify-between px-6 py-5 lg:hidden">
          <Link href="/" aria-label="Spropio, ir al inicio" className="text-brand-black">
            <Logo className="h-8" />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
        <p className="px-6 pb-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Spropio · <Link href="/" className="hover:text-foreground">Volver al sitio</Link>
        </p>
      </main>
    </div>
  );
}
