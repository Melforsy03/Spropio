"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// El worker se sirve desde public/vendor (ver scripts/copy-maplibre-worker.mjs).
maplibregl.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);

export { maplibregl };
