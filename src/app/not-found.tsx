import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="grid min-h-[80svh] place-items-center bg-brand-black px-4 pt-20 text-center">
        <div className="max-w-lg">
          <p className="font-display text-8xl font-extrabold text-brand-orange">404</p>
          <h1 className="mt-4 text-3xl font-bold text-white">Esta sección está en construcción</h1>
          <p className="mt-3 text-white/60">
            Estamos preparando esta página. Mientras tanto, vuelve al inicio para explorar terrenos y
            proyectos en todo el Ecuador.
          </p>
          <Button asChild size="lg" className="mt-8 rounded-full bg-brand-orange px-8 font-semibold hover:bg-brand-orange-hover">
            <Link href="/">Volver al inicio</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
