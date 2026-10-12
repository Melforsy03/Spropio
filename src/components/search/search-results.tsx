"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, Map as MapIcon, SearchX, SlidersHorizontal, X } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { FiltersPanel, type FiltersPanelProps } from "@/components/search/filters-panel";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { ListingCard, MapPoint } from "@/lib/queries/listings";
import { SORTS, activeFilterCount, filtersToUrl, type SortKey } from "@/lib/search/filters";
import { cn } from "@/lib/utils";
import { SaveSearchButton } from "./save-search";

// MapLibre usa window: se carga solo en el navegador.
const ResultsMap = dynamic(() => import("./results-map").then((m) => m.ResultsMap), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-2xl bg-muted" />,
});

type SearchResultsProps = FiltersPanelProps & {
  items: ListingCard[];
  total: number;
  page: number;
  pages: number;
  mapPoints: MapPoint[] | null;
  /** Título de la búsqueda (nombre por defecto de la alerta). */
  title: string;
};

function Pagination({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav aria-label="Paginación" className="mt-10 flex items-center justify-center gap-1.5">
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
          <Link
            href={href(n)}
            aria-current={n === page ? "page" : undefined}
            className={cn(
              "grid size-10 place-items-center rounded-full text-sm font-semibold transition",
              n === page ? "bg-brand-orange text-white" : "bg-white text-foreground hover:bg-muted",
            )}
          >
            {n}
          </Link>
        </span>
      ))}
    </nav>
  );
}

export function SearchResults({ items, total, page, pages, mapPoints, title, ...panel }: SearchResultsProps) {
  const { filters } = panel;
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [hovered, setHovered] = useState<string>();
  const isMap = filters.view === "mapa";
  const nFilters = activeFilterCount(filters);
  const go = (url: string) => startTransition(() => router.push(url, { scroll: false }));

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <Sheet>
        <SheetTrigger asChild>
          <button className="flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold lg:hidden">
            <SlidersHorizontal className="size-4" />
            Filtros{nFilters > 0 && <span className="grid size-5 place-items-center rounded-full bg-brand-orange text-xs text-white">{nFilters}</span>}
          </button>
        </SheetTrigger>
        <SheetContent side="left" className="w-full overflow-y-auto bg-background p-0 sm:max-w-sm">
          <div className="sticky top-0 z-10 border-b border-border bg-background px-5 py-4">
            <SheetTitle className="font-display text-lg">Filtros</SheetTitle>
          </div>
          <div className="px-5 pb-28">
            <FiltersPanel {...panel} />
          </div>
        </SheetContent>
      </Sheet>

      <label className="flex h-10 items-center gap-2 rounded-full border border-border bg-white pr-2 pl-4 text-sm">
        <span className="text-muted-foreground">Ordenar:</span>
        <select
          aria-label="Ordenar resultados"
          value={filters.sort}
          onChange={(e) => go(filtersToUrl(filters, { sort: e.target.value as SortKey }))}
          className="cursor-pointer bg-transparent font-semibold outline-none"
        >
          {Object.entries(SORTS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <div className="flex h-10 items-center rounded-full border border-border bg-white p-1" role="group" aria-label="Vista">
        {(
          [
            ["lista", LayoutGrid, "Lista"],
            ["mapa", MapIcon, "Mapa"],
          ] as const
        ).map(([v, Icon, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={filters.view === v}
            onClick={() => go(filtersToUrl(filters, { view: v, bbox: undefined, page: filters.page }))}
            className={cn(
              "flex h-full items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition",
              filters.view === v ? "bg-brand-black text-white" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      <SaveSearchButton title={title} />

      {filters.bbox && (
        <button
          type="button"
          onClick={() => go(filtersToUrl(filters, { bbox: undefined }))}
          className="flex h-10 items-center gap-1.5 rounded-full bg-brand-orange-soft px-4 text-sm font-semibold text-brand-orange"
        >
          Zona del mapa
          <X className="size-4" />
        </button>
      )}
    </div>
  );

  const grid =
    items.length === 0 ? (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center">
        <SearchX className="size-10 text-muted-foreground" />
        <h2 className="mt-4 text-lg font-bold">No encontramos propiedades con esos filtros</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Prueba ampliando la zona, quitando algunos filtros o crea una alerta para enterarte cuando se publique algo así.
        </p>
      </div>
    ) : (
      <div className={cn("grid gap-6", isMap ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3")}>
        {items.map((l) => (
          <div key={l.id} onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered(undefined)}>
            <PropertyCard listing={l} />
          </div>
        ))}
      </div>
    );

  return (
    <div className="flex gap-8">
      <aside className="hidden w-72 shrink-0 lg:block">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-border bg-white px-5 pb-3">
          <FiltersPanel {...panel} />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">{total.toLocaleString("es-EC")}</strong> {total === 1 ? "resultado" : "resultados"}
          </p>
          {toolbar}
        </div>

        {isMap ? (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="order-2 xl:order-1">
              {grid}
              <Pagination page={page} pages={pages} href={(p) => filtersToUrl(filters, { page: p })} />
            </div>
            <div className="order-1 h-[60vh] xl:sticky xl:top-24 xl:order-2 xl:h-[calc(100vh-7rem)]">
              <ResultsMap
                points={mapPoints ?? []}
                bbox={filters.bbox}
                highlightedId={hovered}
                onSearchArea={(bbox) => go(filtersToUrl(filters, { bbox }))}
              />
            </div>
          </div>
        ) : (
          <>
            {grid}
            <Pagination page={page} pages={pages} href={(p) => filtersToUrl(filters, { page: p })} />
          </>
        )}
      </div>
    </div>
  );
}
