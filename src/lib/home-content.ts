// Contenido estático de la portada. Propiedades y proyectos vienen de la base de datos
// (src/lib/queries); las estadísticas y zonas pasarán al CMS en la Fase 8.

// Fotos de Unsplash descargadas en public/demo (licencia Unsplash).
const demo = (id: string) => `/demo/${id}.jpg`;

export const HERO_IMAGE = demo("1507525428034-b723cf961d3e");

export const STATS = [
  { value: 1200, suffix: "+", label: "Terrenos publicados" },
  { value: 24, suffix: "", label: "Provincias cubiertas" },
  { value: 4500, suffix: "+", label: "Clientes felices" },
  { value: 180, suffix: "+", label: "Inmobiliarias aliadas" },
];

export const POPULAR_LOCATIONS = [
  { name: "Manta", province: "Manabí", href: "/venta/terrenos/manabi/manta", count: 214, image: demo("1519046904884-53103b34b206") },
  { name: "Salinas", province: "Santa Elena", href: "/venta/terrenos/santa-elena/salinas", count: 168, image: demo("1499793983690-e29da59ef1c2") },
  { name: "Quito", province: "Pichincha", href: "/venta/terrenos/pichincha/quito", count: 302, image: demo("1469474968028-56623f02e42e") },
  { name: "Guayaquil", province: "Guayas", href: "/venta/terrenos/guayas/guayaquil", count: 276, image: demo("1512917774080-9991f1c4c750") },
  { name: "Cuenca", province: "Azuay", href: "/venta/terrenos/azuay/cuenca", count: 133, image: demo("1472214103451-9374bd1c798e") },
];
