"use client";

import dynamic from "next/dynamic";

// MapLibre necesita `window`: se carga solo en el navegador.
export const LocationMapLazy = dynamic(() => import("./location-map").then((m) => m.LocationMap), {
  ssr: false,
  loading: () => <div className="h-80 w-full animate-pulse rounded-2xl bg-muted" />,
});
