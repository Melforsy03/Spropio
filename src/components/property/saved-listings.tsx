"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, History, Loader2 } from "lucide-react";
import { getListingsByIds } from "@/app/actions/listings";
import { PropertyCard } from "@/components/property/property-card";
import { useFavorites } from "@/components/property/favorites-store";
import { recentList } from "@/components/property/local-list";
import type { ListingCard } from "@/lib/queries/listings";

/** Carga las tarjetas de una lista de ids (en ese orden) y las vuelve a pedir si la lista cambia. */
function useCards(ids: string[]) {
  const key = ids.join(",");
  const [state, setState] = useState<{ key: string; cards: ListingCard[] } | null>(null);
  useEffect(() => {
    let alive = true;
    if (!key) return;
    getListingsByIds(key.split(",")).then((cards) => alive && setState({ key, cards }));
    return () => {
      alive = false;
    };
  }, [key]);
  if (!key) return { loading: false, cards: [] as ListingCard[] };
  // Al quitar un favorito, se oculta al instante sin esperar al servidor.
  const cards = (state?.cards ?? []).filter((c) => ids.includes(c.id));
  return { loading: state?.key !== key && !state, cards };
}

export function FavoritesView({ loggedIn }: { loggedIn: boolean }) {
  const favorites = useFavorites();
  const recent = recentList.use();
  const fav = useCards(favorites);
  const seen = useCards(recent.filter((id) => !favorites.includes(id)).slice(0, 6));

  return (
    <div className="space-y-12">
      <section>
        <h2 className="mb-1 flex items-center gap-2 text-xl font-bold">
          <Heart className="size-5 text-brand-orange" /> Guardados {favorites.length > 0 && <span className="text-muted-foreground">({favorites.length})</span>}
        </h2>
        <p className="mb-6 text-sm text-muted-foreground">
          {loggedIn ? "Se guardan en tu cuenta y los ves en cualquier dispositivo." : (
            <>
              Se guardan en este navegador. <Link href="/ingresar?next=/favoritos" className="font-medium text-brand-orange hover:underline">Ingresa</Link> para tenerlos en todos tus dispositivos.
            </>
          )}
        </p>
        {fav.loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Cargando…
          </p>
        ) : fav.cards.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-white p-12 text-center">
            <Heart className="mx-auto size-10 text-muted-foreground" />
            <p className="mt-4 font-semibold">Aún no guardas inmuebles</p>
            <p className="mt-1 text-sm text-muted-foreground">Toca el corazón en cualquier aviso para guardarlo aquí.</p>
            <Link href="/venta/terrenos" className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-orange px-6 text-sm font-semibold text-white hover:bg-brand-orange-hover">
              Ver terrenos
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {fav.cards.map((c) => (
              <PropertyCard key={c.id} listing={c} />
            ))}
          </div>
        )}
      </section>

      {seen.cards.length > 0 && (
        <section>
          <h2 className="mb-6 flex items-center gap-2 text-xl font-bold">
            <History className="size-5 text-brand-orange" /> Vistos recientemente
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {seen.cards.map((c) => (
              <PropertyCard key={c.id} listing={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
