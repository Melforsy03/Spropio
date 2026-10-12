// Copia el web worker de MapLibre a public/vendor (los bundlers no lo resuelven solos).
// Se ejecuta en `postinstall`; src/lib/maplibre.ts apunta a esta copia con setWorkerUrl().
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public/vendor", { recursive: true });
copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/vendor/maplibre-gl-worker.mjs");
console.log("maplibre-gl-worker.mjs → public/vendor/");
