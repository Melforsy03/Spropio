"use client";

import { useEffect, useRef } from "react";
import { maplibregl } from "@/lib/maplibre";

const STYLE = "https://tiles.openfreemap.org/styles/liberty";

type Props = {
  value: { lat: number; lng: number } | null;
  onChange: (v: { lat: number; lng: number }) => void;
  /** Centro sugerido cuando aún no hay punto (cantón o provincia elegidos). */
  center: { lat: number; lng: number; zoom: number };
};

/** Mapa para marcar la ubicación: clic para poner el pin y arrastrarlo para ajustar. */
export function LocationPicker({ value, onChange, center }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    if (!ref.current) return;
    const start = value ?? center;
    const map = new maplibregl.Map({
      container: ref.current,
      style: STYLE,
      center: [start.lng, start.lat],
      zoom: value ? 15 : center.zoom,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.getCanvas().style.cursor = "crosshair";
    map.on("click", (e) => onChangeRef.current({ lat: +e.lngLat.lat.toFixed(6), lng: +e.lngLat.lng.toFixed(6) }));
    mapRef.current = map;
    // El asistente oculta los pasos con `hidden`: al mostrarse, el mapa debe recalcular su tamaño.
    const ro = new ResizeObserver(() => map.resize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // El mapa se crea una sola vez; los cambios se aplican en los efectos de abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pin sincronizado con el valor.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const marker = new maplibregl.Marker({ color: "#F26B1D", draggable: true }).setLngLat([value.lng, value.lat]).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLngLat();
        onChangeRef.current({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat([value.lng, value.lat]);
    }
  }, [value]);

  // Al cambiar de cantón/provincia sin punto marcado, centrar ahí.
  useEffect(() => {
    if (!value) mapRef.current?.flyTo({ center: [center.lng, center.lat], zoom: center.zoom, duration: 800 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center.lat, center.lng, center.zoom]);

  return <div ref={ref} className="h-80 w-full overflow-hidden rounded-xl border border-border bg-muted" />;
}
