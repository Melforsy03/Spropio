// División territorial del Ecuador. Los cantones y parroquias completos (INEC)
// se cargarán como seed de la base de datos en la Fase 1.
export const PROVINCES = [
  { slug: "azuay", name: "Azuay", region: "sierra" },
  { slug: "bolivar", name: "Bolívar", region: "sierra" },
  { slug: "canar", name: "Cañar", region: "sierra" },
  { slug: "carchi", name: "Carchi", region: "sierra" },
  { slug: "chimborazo", name: "Chimborazo", region: "sierra" },
  { slug: "cotopaxi", name: "Cotopaxi", region: "sierra" },
  { slug: "el-oro", name: "El Oro", region: "costa" },
  { slug: "esmeraldas", name: "Esmeraldas", region: "costa" },
  { slug: "galapagos", name: "Galápagos", region: "insular" },
  { slug: "guayas", name: "Guayas", region: "costa" },
  { slug: "imbabura", name: "Imbabura", region: "sierra" },
  { slug: "loja", name: "Loja", region: "sierra" },
  { slug: "los-rios", name: "Los Ríos", region: "costa" },
  { slug: "manabi", name: "Manabí", region: "costa" },
  { slug: "morona-santiago", name: "Morona Santiago", region: "amazonia" },
  { slug: "napo", name: "Napo", region: "amazonia" },
  { slug: "orellana", name: "Orellana", region: "amazonia" },
  { slug: "pastaza", name: "Pastaza", region: "amazonia" },
  { slug: "pichincha", name: "Pichincha", region: "sierra" },
  { slug: "santa-elena", name: "Santa Elena", region: "costa" },
  { slug: "santo-domingo", name: "Santo Domingo de los Tsáchilas", region: "costa" },
  { slug: "sucumbios", name: "Sucumbíos", region: "amazonia" },
  { slug: "tungurahua", name: "Tungurahua", region: "sierra" },
  { slug: "zamora-chinchipe", name: "Zamora Chinchipe", region: "amazonia" },
] as const;

export type ProvinceSlug = (typeof PROVINCES)[number]["slug"];

export function provinceName(slug: string) {
  return PROVINCES.find((p) => p.slug === slug)?.name ?? slug;
}
