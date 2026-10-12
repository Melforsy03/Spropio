import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/brand/social-icons";
import { getSettings } from "@/lib/settings";

const COLUMNS = [
  {
    title: "Buscar",
    links: [
      { href: "/venta/terrenos", label: "Terrenos en venta" },
      { href: "/venta/casas", label: "Casas en venta" },
      { href: "/venta/departamentos", label: "Departamentos" },
      { href: "/alquiler/casas", label: "Alquileres" },
      { href: "/proyectos", label: "Proyectos y lotizaciones" },
    ],
  },
  {
    title: "Anunciantes",
    links: [
      { href: "/publicar", label: "Publica gratis" },
      { href: "/publicar#planes", label: "Planes para inmobiliarias" },
      { href: "/panel", label: "Panel del anunciante" },
      { href: "/verificacion", label: "Sello Verificado" },
    ],
  },
  {
    title: "Herramientas",
    links: [
      { href: "/financiamiento", label: "Simulador de crédito" },
      { href: "/precio-m2", label: "Precio del m² por sector" },
      { href: "/guias", label: "Guías de sectores" },
      { href: "/blog", label: "Blog" },
    ],
  },
  {
    title: "Spropio",
    links: [
      { href: "/nosotros", label: "Nosotros" },
      { href: "/contacto", label: "Contacto" },
      { href: "/preguntas-frecuentes", label: "Preguntas frecuentes" },
      { href: "/terminos", label: "Términos y condiciones" },
      { href: "/privacidad", label: "Política de privacidad" },
    ],
  },
];

export async function SiteFooter() {
  const { contact, social } = await getSettings();
  return (
    <footer className="bg-brand-black text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_3fr]">
          <div className="space-y-5">
            <Logo className="h-11 text-white" />
            <p className="max-w-xs text-sm text-white/60">
              Tu terreno más cerca de ti. El portal inmobiliario del Ecuador para comprar, vender y
              financiar terrenos, casas y proyectos.
            </p>
            <ul className="space-y-2 text-sm text-white/70">
              <li className="flex items-center gap-2">
                <MapPin className="size-4 text-brand-orange" /> Ecuador
              </li>
              <li className="flex items-center gap-2">
                <Phone className="size-4 text-brand-orange" /> {contact.phone}
              </li>
              <li className="flex items-center gap-2">
                <Mail className="size-4 text-brand-orange" /> {contact.email}
              </li>
            </ul>
            <div className="flex gap-2">
              {[
                { Icon: FacebookIcon, label: "Facebook", href: social.facebook },
                { Icon: InstagramIcon, label: "Instagram", href: social.instagram },
                { Icon: TikTokIcon, label: "TikTok", href: social.tiktok },
              ]
                .filter((s) => s.href)
                .map(({ Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid size-10 place-items-center rounded-full border border-white/15 text-white/80 transition hover:border-brand-orange hover:bg-brand-orange hover:text-white"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="mb-4 text-sm font-semibold tracking-wider text-brand-orange uppercase">
                  {col.title}
                </h3>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-sm text-white/65 transition hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-white/45 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Spropio.com · Todos los derechos reservados.</p>
          <p>Datos personales tratados conforme a la LOPDP del Ecuador.</p>
        </div>
      </div>
    </footer>
  );
}
