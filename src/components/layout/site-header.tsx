"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, Menu, UserRound } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useFavorites } from "@/components/property/favorites-store";
import { useSessionName } from "./use-session";

const NAV = [
  { href: "/venta/terrenos", label: "Terrenos" },
  { href: "/venta/casas", label: "Casas" },
  { href: "/proyectos", label: "Proyectos" },
  { href: "/financiamiento", label: "Financiamiento" },
  { href: "/asesoria", label: "Asesoría" },
];

type SiteHeaderProps = {
  /** Transparente sobre el hero de la portada; sólido en el resto de páginas. */
  overlay?: boolean;
};

export function SiteHeader({ overlay = false }: SiteHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const sessionName = useSessionName();
  const favorites = useFavorites();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = !overlay || scrolled;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        solid
          ? "bg-brand-black/95 shadow-lg shadow-black/20 backdrop-blur"
          : "bg-gradient-to-b from-black/60 to-transparent",
      )}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Spropio, ir al inicio" className="text-white">
          <Logo className="h-9 sm:h-10" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Principal">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/favoritos"
            aria-label={favorites.length ? `Favoritos (${favorites.length})` : "Favoritos"}
            className="relative grid size-10 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white"
          >
            <Heart className="size-5" />
            {favorites.length > 0 && (
              <span className="absolute top-0.5 right-0.5 grid min-w-4.5 place-items-center rounded-full bg-brand-orange px-1 text-[10px] leading-4.5 font-bold text-white">
                {favorites.length > 99 ? "99+" : favorites.length}
              </span>
            )}
          </Link>
          <Link
            href={sessionName ? "/cuenta" : "/ingresar"}
            className="flex max-w-44 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white"
          >
            <UserRound className="size-4 shrink-0" />
            <span className="truncate">{sessionName ?? "Ingresar"}</span>
          </Link>
          <Button asChild className="rounded-full bg-brand-orange px-5 font-semibold hover:bg-brand-orange-hover">
            <Link href="/publicar">Publica gratis</Link>
          </Button>
        </div>

        <Sheet>
          <SheetTrigger asChild>
            <button
              className="grid size-11 place-items-center rounded-full text-white hover:bg-white/10 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="size-6" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80 border-l-white/10 bg-brand-black text-white">
            <SheetTitle className="sr-only">Menú</SheetTitle>
            <div className="flex h-full flex-col gap-8 p-6">
              <Logo className="h-9 text-white" />
              <nav className="flex flex-col gap-1" aria-label="Principal móvil">
                <Link href="/favoritos" className="flex items-center justify-between rounded-lg px-3 py-3 text-base font-medium text-white/85 hover:bg-white/10 hover:text-white">
                  Favoritos {favorites.length > 0 && <span className="rounded-full bg-brand-orange px-2 text-xs font-bold text-white">{favorites.length}</span>}
                </Link>
                {NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-lg px-3 py-3 text-base font-medium text-white/85 hover:bg-white/10 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-3">
                <Button asChild variant="outline" className="rounded-full border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white">
                  <Link href={sessionName ? "/cuenta" : "/ingresar"}>{sessionName ? "Mi cuenta" : "Ingresar"}</Link>
                </Button>
                <Button asChild className="rounded-full bg-brand-orange font-semibold hover:bg-brand-orange-hover">
                  <Link href="/publicar">Publica gratis</Link>
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
