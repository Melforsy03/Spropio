// Catálogo de tipos de inmueble. Terrenos es el foco del portal; el resto se
// activa cambiando `enabled` (en la Fase 1 este catálogo vivirá en la base de datos).
export const PROPERTY_TYPES = [
  { slug: "terrenos", label: "Terrenos", singular: "Terreno", enabled: true, primary: true },
  { slug: "casas", label: "Casas", singular: "Casa", enabled: true, primary: false },
  { slug: "departamentos", label: "Departamentos", singular: "Departamento", enabled: true, primary: false },
  { slug: "quintas", label: "Quintas y haciendas", singular: "Quinta", enabled: true, primary: false },
  { slug: "locales", label: "Locales comerciales", singular: "Local", enabled: false, primary: false },
  { slug: "oficinas", label: "Oficinas", singular: "Oficina", enabled: false, primary: false },
  { slug: "bodegas", label: "Bodegas y galpones", singular: "Bodega", enabled: false, primary: false },
] as const;

export type PropertyTypeSlug = (typeof PROPERTY_TYPES)[number]["slug"];

export const ENABLED_PROPERTY_TYPES = PROPERTY_TYPES.filter((t) => t.enabled);

export const OPERATIONS = [
  { slug: "venta", label: "Comprar" },
  { slug: "alquiler", label: "Alquilar" },
  { slug: "proyectos", label: "Proyectos" },
] as const;

export type OperationSlug = (typeof OPERATIONS)[number]["slug"];
