// Etiquetas en español para los enums de la base de datos.
import type {
  ActivityType,
  FeaturedLevel,
  LeadSource,
  LeadStatus,
  LocationPrecision,
  ReportReason,
  Role,
  VisitStatus,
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

export const ROLE: Record<Role, string> = {
  SUPERADMIN: "Superadministrador",
  ADMIN: "Administrador",
  ASESOR: "Asesor Spropio",
  INMOBILIARIA: "Inmobiliaria",
  AGENTE: "Agente",
  PROPIETARIO: "Dueño directo",
  CLIENTE: "Cliente",
};

export const LEAD_STATUS: Record<LeadStatus, string> = {
  NUEVO: "Nuevo",
  CONTACTADO: "Contactado",
  VISITA_AGENDADA: "Visita agendada",
  NEGOCIACION: "Negociación",
  CERRADO_GANADO: "Cerrado ganado",
  CERRADO_PERDIDO: "Cerrado perdido",
};

export const LEAD_SOURCE: Record<LeadSource, string> = {
  FORMULARIO: "Formulario web",
  WHATSAPP: "WhatsApp",
  LLAMADA: "Llamada",
  QR: "Código QR",
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  TIKTOK: "TikTok",
  GOOGLE: "Google",
  REFERIDO: "Referido",
  FERIA: "Feria / evento",
  OTRO: "Otro",
};

export const ACTIVITY_TYPE: Record<ActivityType, string> = {
  NOTA: "Nota",
  LLAMADA: "Llamada",
  WHATSAPP: "WhatsApp",
  EMAIL: "Correo",
  CAMBIO_ESTADO: "Cambio de estado",
  VISITA: "Visita",
};

export const VISIT_STATUS: Record<VisitStatus, string> = {
  PROGRAMADA: "Programada",
  CONFIRMADA: "Confirmada",
  REALIZADA: "Realizada",
  CANCELADA: "Cancelada",
  NO_ASISTIO: "No asistió",
};

export const REPORT_REASON: Record<ReportReason, string> = {
  FRAUDE: "Posible fraude",
  DATOS_FALSOS: "Datos falsos",
  YA_VENDIDO: "Ya está vendido",
  DUPLICADO: "Aviso duplicado",
  PRECIO_INCORRECTO: "Precio incorrecto",
  CONTENIDO_INAPROPIADO: "Contenido inapropiado",
  OTRO: "Otro motivo",
};

export const FEATURED_LEVEL: Record<FeaturedLevel, string> = {
  NINGUNO: "Normal",
  DESTACADO: "Destacado",
  SUPER_DESTACADO: "Súper destacado",
};

export const LOCATION_PRECISION: Record<LocationPrecision, string> = {
  EXACTA: "Exacta",
  APROXIMADA: "Aproximada (~400 m)",
};
