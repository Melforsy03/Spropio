"use client";

import { useEffect, useRef, useState } from "react";
import { maplibregl } from "@/lib/maplibre";
import { Search } from "lucide-react";
import { formatUSD } from "@/lib/format";
import type { MapPoint } from "@/lib/queries/listings";

export const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
const ECUADOR_CENTER: [number, number] = [-78.4, -1.6];

const compactUSD = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `$${Math.round(n / 1000)}k` : formatUSD(n);

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type ResultsMapProps = {
  points: MapPoint[];
  bbox?: [number, number, number, number];
  onSearchArea: (bbox: [number, number, number, number]) => void;
  highlightedId?: string;
};

export function ResultsMap({ points, bbox, onSearchArea, highlightedId }: ResultsMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, HTMLElement>());
  const [moved, setMoved] = useState(false);

  // Crear el mapa una sola vez.
  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      style: MAP_STYLE,
      center: ECUADOR_CENTER,
      zoom: 5.6,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("dragend", () => setMoved(true));
    map.on("zoomend", (e: { originalEvent?: unknown }) => {
      if (e.originalEvent) setMoved(true);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Pintar marcadores y encuadrar cuando cambian los resultados.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const added: maplibregl.Marker[] = [];
    markers.current.clear();

    for (const p of points) {
      const el = document.createElement("button");
      el.type = "button";
      el.className =
        "rounded-full bg-brand-black px-2.5 py-1 text-xs font-bold text-white shadow-lg ring-2 ring-white transition hover:z-10 hover:scale-110 hover:bg-brand-orange";
      el.textContent = compactUSD(p.price);
      el.setAttribute("aria-label", `${p.title}, ${formatUSD(p.price)}`);

      const popup = new maplibregl.Popup({ offset: 18, closeButton: false, maxWidth: "260px" }).setHTML(
        `<a href="/inmueble/${encodeURIComponent(p.slug)}" class="block overflow-hidden rounded-xl">
           <img src="${escapeHtml(p.image)}" alt="" class="h-32 w-full object-cover" />
           <span class="block p-3">
             <span class="block font-display text-base font-bold text-brand-orange">${formatUSD(p.price)}</span>
             <span class="mt-0.5 block text-sm font-medium leading-snug text-neutral-900">${escapeHtml(p.title)}</span>
           </span>
         </a>`,
      );

      added.push(new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).setPopup(popup).addTo(map));
      markers.current.set(p.id, el);
    }

    if (bbox) {
      map.fitBounds([[bbox[0], bbox[1]], [bbox[2], bbox[3]]], { padding: 20, duration: 0 });
    } else if (points.length === 1) {
      map.jumpTo({ center: [points[0].lng, points[0].lat], zoom: 12 });
    } else if (points.length > 1) {
      const b = new maplibregl.LngLatBounds();
      points.forEach((p) => b.extend([p.lng, p.lat]));
      map.fitBounds(b, { padding: 60, maxZoom: 13, duration: 0 });
    }
    setMoved(false);

    return () => added.forEach((m) => m.remove());
  }, [points, bbox]);

  // Resaltar el marcador de la tarjeta sobre la que está el cursor.
  useEffect(() => {
    markers.current.forEach((el, id) => {
      const on = id === highlightedId;
      el.classList.toggle("!bg-brand-orange", on);
      el.classList.toggle("scale-110", on);
      el.style.zIndex = on ? "10" : "";
    });
  }, [highlightedId]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-border bg-muted">
      <div ref={container} className="h-full w-full" />
      {moved && (
        <button
          type="button"
          onClick={() => {
            const b = mapRef.current?.getBounds();
            if (b) onSearchArea([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
          }}
          className="absolute top-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold shadow-lg hover:bg-brand-black hover:text-white"
        >
          <Search className="size-4" />
          Buscar en esta zona
        </button>
      )}
    </div>
  );
}
