import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, Search } from "lucide-react";
import { AlertControls } from "@/components/auth/alert-controls";
import { findNewMatches, type SavedFilters } from "@/lib/alerts";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { emailEnabled } from "@/lib/email";

export const metadata: Metadata = { title: "Mis alertas", robots: { index: false } };

export default async function AlertsPage() {
  const user = await requireUser("/cuenta/alertas");
  const searches = await db.savedSearch.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  // Cuántos avisos nuevos hay desde el último aviso de cada búsqueda.
  const fresh = await Promise.all(searches.map((s) => findNewMatches(s.filters as SavedFilters, s.lastNotifiedAt ?? s.createdAt, 0).then((r) => r.total)));

  if (searches.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-white p-12 text-center">
        <BellRing className="mx-auto size-10 text-brand-orange" />
        <p className="mt-4 font-semibold">Aún no tienes alertas</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Haz una búsqueda con los filtros que te interesan y toca «Crear alerta». Te avisaremos cuando se publique algo nuevo.
        </p>
        <Link href="/venta/terrenos" className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-6 text-sm font-semibold text-white hover:bg-brand-orange-hover">
          <Search className="size-4" /> Buscar terrenos
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        {emailEnabled() ? "Te avisamos por correo y aquí en Notificaciones." : "Te avisamos en Notificaciones (los avisos por correo se activarán pronto)."} Máximo 20 alertas.
      </p>
      <ul className="space-y-3">
        {searches.map((s, i) => {
          const f = s.filters as SavedFilters;
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-white p-5">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {s.name}
                  {fresh[i] > 0 && <span className="rounded-full bg-brand-orange px-2 py-0.5 text-xs font-bold text-white">{fresh[i]} {fresh[i] === 1 ? "nuevo" : "nuevos"}</span>}
                </p>
                {f.title !== s.name && <p className="text-sm text-muted-foreground">{f.title}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  Creada el {formatDate(s.createdAt)}
                  {s.lastNotifiedAt && s.lastNotifiedAt > s.createdAt && ` · último aviso el ${formatDate(s.lastNotifiedAt)}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={f.url} className="inline-flex h-10 items-center rounded-full bg-brand-black px-4 text-sm font-semibold text-white hover:bg-brand-graphite">
                  Ver resultados
                </Link>
                <AlertControls id={s.id} name={s.name} frequency={s.frequency} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
