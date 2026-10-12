"use client";

import { useEffect, useRef } from "react";
import { maplibregl } from "@/lib/maplibre";

const STYLE = "https://tiles.openfreemap.org/styles/liberty";

/** Mapa de ubicación. Si la ubicación es aproximada se dibuja un área de ~400 m en vez de un pin. */
export function LocationMap({ lat, lng, approximate }: { lat: number; lng: number; approximate: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: STYLE,
      center: [lng, lat],
      zoom: approximate ? 14 : 15,
      cooperativeGestures: true,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    if (approximate) {
      map.on("load", () => {
        // Círculo aproximado como polígono de 64 lados.
        const r = 400;
        const coords = Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * 2 * Math.PI;
          const dLat = (r * Math.cos(a)) / 111320;
          const dLng = (r * Math.sin(a)) / (111320 * Math.cos((lat * Math.PI) / 180));
          return [lng + dLng, lat + dLat];
        });
        map.addSource("area", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [coords] } } });
        map.addLayer({ id: "area-fill", type: "fill", source: "area", paint: { "fill-color": "#F26B1D", "fill-opacity": 0.18 } });
        map.addLayer({ id: "area-line", type: "line", source: "area", paint: { "line-color": "#F26B1D", "line-width": 2 } });
      });
    } else {
      new maplibregl.Marker({ color: "#F26B1D" }).setLngLat([lng, lat]).addTo(map);
    }
    return () => map.remove();
  }, [lat, lng, approximate]);

  return <div ref={ref} className="h-80 w-full overflow-hidden rounded-2xl border border-border bg-muted" />;
}
