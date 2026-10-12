// Etiquetas en español para los enums de la base de datos.
import type {
  LandUse,
  ListingStatus,
  Operation,
  ProjectStatus,
  RoadAccess,
  TitleStatus,
  Topography,
  UnitStatus,
} from "@/generated/prisma/enums";

export const OPERATION: Record<Operation, string> = { VENTA: "Venta", ALQUILER: "Alquiler", ANTICRESIS: "Anticresis" };

export const LAND_USE: Record<LandUse, string> = {
  RESIDENCIAL: "Residencial",
  COMERCIAL: "Comercial",
  MIXTO: "Mixto",
  AGRICOLA: "Agrícola",
  INDUSTRIAL: "Industrial",
  TURISTICO: "Turístico",
  PROTECCION: "Protección ecológica",
};

export const TOPOGRAPHY: Record<Topography, string> = {
  PLANO: "Plano",
  SEMIPLANO: "Semiplano",
  IRREGULAR: "Irregular",
  PENDIENTE: "En pendiente",
};

export const ROAD_ACCESS: Record<RoadAccess, string> = {
  ASFALTADO: "Asfaltado",
  ADOQUINADO: "Adoquinado",
  LASTRADO: "Lastrado",
  TIERRA: "Camino de tierra",
  SIN_ACCESO_VEHICULAR: "Sin acceso vehicular",
};

export const TITLE_STATUS: Record<TitleStatus, string> = {
  ESCRITURA_INDIVIDUAL: "Escritura individual",
  ESCRITURA_GLOBAL: "Derechos y acciones",
  EN_TRAMITE: "Escritura en trámite",
  POSESION: "Posesión",
};

export const LISTING_STATUS: Record<ListingStatus, string> = {
  BORRADOR: "Borrador",
  EN_REVISION: "En revisión",
  PUBLICADO: "Publicado",
  PAUSADO: "Pausado",
  RESERVADO: "Reservado",
  VENDIDO: "Vendido",
  ALQUILADO: "Alquilado",
  VENCIDO: "Vencido",
  RECHAZADO: "Rechazado",
};

export const PROJECT_STATUS: Record<ProjectStatus, string> = {
  PREVENTA: "Preventa",
  EN_CONSTRUCCION: "En construcción",
  ENTREGA_INMEDIATA: "Entrega inmediata",
  ENTREGADO: "Entregado",
};

export const UNIT_STATUS: Record<UnitStatus, string> = {
  DISPONIBLE: "Disponible",
  RESERVADO: "Reservado",
  VENDIDO: "Vendido",
  BLOQUEADO: "No disponible",
};

export const propertyCode = (code: number) => `SP-${String(code).padStart(6, "0")}`;
