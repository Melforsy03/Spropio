# Spropio.com — Plan Maestro del Proyecto

> **"Tu terreno más cerca de ti"**
> Portal inmobiliario ecuatoriano (modelo marketplace tipo plusvalia.com), con foco principal en **terrenos** y preparado para crecer a casas, departamentos, proyectos, locales y más.

---

> Comportamiento detallado de lo ya construido (caso por caso): [`FUNCIONALIDADES.md`](./FUNCIONALIDADES.md).

## Índice

1. [Decisiones del proyecto](#1-decisiones-del-proyecto)
2. [Identidad visual](#2-identidad-visual)
3. [Stack tecnológico](#3-stack-tecnológico)
4. [Arquitectura general](#4-arquitectura-general)
5. [Roles de usuario](#5-roles-de-usuario)
6. [Funcionalidades — Web pública (cliente)](#6-funcionalidades--web-pública-cliente)
7. [Funcionalidades — Panel del anunciante](#7-funcionalidades--panel-del-anunciante)
8. [Funcionalidades — Panel administrativo](#8-funcionalidades--panel-administrativo)
9. [Ideas diferenciadoras (exclusivas)](#9-ideas-diferenciadoras-exclusivas)
10. [Modelo de datos (resumen)](#10-modelo-de-datos-resumen)
11. [Modelo de negocio y planes](#11-modelo-de-negocio-y-planes)
12. [SEO](#12-seo)
13. [Aspectos legales y específicos de Ecuador](#13-aspectos-legales-y-específicos-de-ecuador)
14. [Plan de trabajo por fases](#14-plan-de-trabajo-por-fases)
15. [Requisitos del entorno de desarrollo](#15-requisitos-del-entorno-de-desarrollo)

---

## 1. Decisiones del proyecto

| Tema | Decisión |
|---|---|
| Modelo de negocio | **Portal / marketplace igual que plusvalia.com**: inmobiliarias, agentes y dueños directos publican avisos (gratis y con planes pagados). |
| Producto principal | **Terrenos** (lotes, solares, haciendas, quintas, lotizaciones). |
| Escalabilidad | El modelo de datos es genérico: se pueden activar casas, departamentos, locales, oficinas, bodegas, proyectos, etc. sin rehacer nada. |
| Cobertura | **Todo el Ecuador** — 24 provincias, cantones y parroquias. |
| Logo | No existe vector → se recrea en **SVG** a partir de la imagen de referencia (stand). |
| Moneda | USD. |
| Idioma | Español (Ecuador). Estructura preparada para inglés a futuro (compradores extranjeros/migrantes). |

---

## 2. Identidad visual

Basada en la imagen del stand (dos asesores con banderas `spropio.com`) — **es la imagen que define el proyecto**.

### Paleta

| Token | Color | Uso |
|---|---|---|
| `brand-black` | `#111111` | Fondos premium, header/footer, hero |
| `brand-orange` | `#F26B1D` | CTAs, precios, acentos, íconos, la "s" del logo |
| `brand-white` | `#FFFFFF` | Textos sobre oscuro, tarjetas |
| `neutral-50…900` | escala de grises | Fondos de listados, bordes, textos secundarios |

### Logo

- Wordmark `spropio` en sans-serif geométrica bold, minúsculas.
- La **"s" inicial en naranja**, resto en blanco (sobre negro) o negro (sobre blanco).
- `.com` debajo/derecha, más pequeño, con el **punto en naranja**.
- Versiones: horizontal, vertical (banderas), isotipo "s" (favicon/app), monocromo.

### Ejes de comunicación (de los roll-ups)

📍 Terrenos · 🏠 Casas · 🏢 Proyectos · 💲 Financiamiento · 🤝 Asesoría

### Dirección de diseño (moodboard en `ideas de disegno/`)

| Referencia | Qué tomamos |
|---|---|
| **Agressov** (oscuro) | Home premium oscuro, sección de proyectos en columnas verticales numeradas 01–04 con hover |
| **Create Comfort** (oscuro) | Elegancia, tipografía fina, formulario de contacto sobre imagen |
| **RoamStay** | Hero a pantalla completa + buscador flotante tipo píldora, tarjetas con precio en badge |
| **La Maison** | Contadores de confianza (1.200+ terrenos, 4.500+ clientes), caja de búsqueda superpuesta |
| **Veedoo** | Página de listados clara con grid de tarjetas, precio sobre foto, CTA naranja, footer completo |

**Regla general:** Home e institucional en **modo oscuro premium**; listados, fichas y paneles en **modo claro** (legibilidad y conversión).

Tipografías sugeridas: **Montserrat / Poppins** (títulos, alineada al logo) + **Inter** (texto).

---

## 3. Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | SSR/SSG para SEO (vital en portales inmobiliarios), frontend y backend en una sola app |
| Estilos / UI | **Tailwind CSS + shadcn/ui + Framer Motion** | Diseño a medida, componentes accesibles, animaciones finas |
| Base de datos | **PostgreSQL + PostGIS** (Supabase) | Búsquedas geográficas: radio, polígono dibujado, cercanía |
| ORM | **Prisma** | Tipado end-to-end, migraciones |
| Autenticación | **Supabase Auth** | Email/contraseña, Google, magic link, roles |
| Imágenes | **Supabase Storage** | Fotos optimizadas a WebP en el navegador, con marca de agua; bucket público con políticas por rol |
| Mapas | **MapLibre + OpenFreeMap** (Google Maps opcional para autocompletar direcciones) | Mapas vectoriales gratuitos sin API key |
| Búsqueda | PostgreSQL full-text + PostGIS (inicio) → **Typesense/Meilisearch** (escala) | |
| Emails | **Resend + React Email** | Transaccionales y alertas |
| WhatsApp | Click-to-chat (MVP) → **WhatsApp Cloud API** | Canal #1 en Ecuador |
| Pagos | **Payphone** / **Kushki** | Pasarelas ecuatorianas |
| Facturación | Proveedor de facturación electrónica SRI (API) | Obligatorio para cobrar planes |
| Validación | **Zod + React Hook Form** | |
| Estado servidor | **TanStack Query** | |
| Hosting | **Vercel** + Supabase | Escalable, plan gratuito para empezar |
| Analítica | GA4, Meta Pixel, Google Search Console, Microsoft Clarity | |
| Monitoreo | Sentry | |

---

## 4. Arquitectura general

```
spropio/
├── app/
│   ├── (public)/            # Web pública: home, búsqueda, fichas, proyectos, blog
│   ├── (auth)/              # Login, registro, recuperar contraseña
│   ├── (cuenta)/            # Área del cliente: favoritos, alertas, comparador
│   ├── (anunciante)/        # Panel del anunciante: avisos, leads, plan
│   ├── admin/               # Panel administrativo
│   └── api/                 # Webhooks (pagos, WhatsApp), endpoints públicos
├── components/              # UI compartida (design system Spropio)
├── lib/                     # db, auth, mapas, cloudinary, utilidades
├── prisma/                  # schema + seeds (provincias/cantones/parroquias)
└── public/brand/            # Logo SVG y variantes
```

Una sola aplicación Next.js; los paneles se protegen por rol con middleware.

---

## 5. Roles de usuario

| Rol | Descripción |
|---|---|
| **Superadmin** | Control total, configuración, planes, usuarios |
| **Admin / Moderador** | Aprueba avisos, gestiona contenido, soporte |
| **Asesor Spropio** | Atiende leads asignados, agenda visitas, verifica documentos |
| **Inmobiliaria** | Cuenta empresa con varios agentes, publica según su plan |
| **Agente independiente** | Publica avisos propios según su plan |
| **Dueño directo** | Publica su(s) propiedad(es) |
| **Cliente / Visitante registrado** | Favoritos, alertas, contacto, comparador |

---

## 6. Funcionalidades — Web pública (cliente)

### Búsqueda
- Buscador principal: **operación** (venta / alquiler / anticresis / proyecto), **tipo de inmueble**, **ubicación** (provincia → cantón → parroquia/sector, con autocompletado) y **presupuesto (USD)**.
- Filtros generales: precio, m² terreno, m² construcción, habitaciones, baños, parqueaderos, antigüedad, amenidades, alícuota, fecha de publicación, "con fotos", "con video", "dueño directo".
- **Filtros específicos de terrenos**:
  - Uso de suelo (residencial, comercial, agrícola, industrial, mixto, turístico)
  - Topografía (plano, semiplano, irregular, en pendiente)
  - Frente × fondo, forma del lote
  - Servicios básicos (agua potable, luz, alcantarillado, internet, alumbrado)
  - Acceso vial (asfaltado, lastrado, tierra)
  - Vista al mar / montaña / río, distancia a la playa
  - Dentro de lotización/urbanización cerrada
  - Escrituras individuales, pago de predios al día
  - **Crédito directo / a plazos**, entrada mínima
- Vistas: **lista**, **grid** y **mapa** (clusters, búsqueda dibujando un área, "buscar en esta zona").
- Ordenar por relevancia, precio, precio/m², recientes, superficie.
- Paginación + URLs con filtros (compartibles e indexables).

### Ficha de propiedad
- Galería a pantalla completa, video, **tour 360°**, plano.
- Precio, **precio por m²**, comparación con el promedio del sector.
- Características técnicas según el tipo (dinámicas).
- Mapa con ubicación (exacta o aproximada, a elección del anunciante) y **lugares cercanos** (escuelas, hospitales, playa, centros comerciales).
- **Calculadora de cuotas** (hipotecario y crédito directo).
- Datos del anunciante (logo, nombre, verificado, otras publicaciones).
- Contacto: formulario, **WhatsApp**, llamar, **agendar visita**.
- Compartir (WhatsApp, Facebook, copiar enlace), guardar en favoritos, añadir al comparador, **denunciar aviso**.
- Propiedades similares.
- Sello **"Spropio Verificado"** cuando aplique.

### Proyectos y lotizaciones
- Página por proyecto: descripción, amenidades, avance de obra, galería, brochure PDF, ubicación.
- **Masterplan interactivo** con estado de cada lote (ver sección 9).
- Unidades/lotes disponibles con precios y planes de pago.

### Cuenta del cliente
- Registro/login (email, Google).
- **Favoritos**, **búsquedas guardadas** con **alertas** (email / WhatsApp), **comparador** (hasta 4), historial de vistas y de contactos.
- Preferencias de notificación.

### Herramientas
- Calculadora de crédito hipotecario (bancos, **BIESS**, VIS/VIP).
- Simulador de **crédito directo / terreno a plazos**.
- Calculadora de gastos de escrituración e impuestos.
- **Índice de precios por m²** por provincia/cantón/sector.

### Contenido e institucional
- Home, Nosotros, Contacto, Preguntas frecuentes, Blog, **Guías de sectores** ("Terrenos en Manabí", "Vivir en Samborondón"), Testimonios.
- **"Publica gratis"**: landing + wizard por pasos para dueños directos.
- Páginas por inmobiliaria (perfil público con sus avisos).
- Términos, Política de privacidad (LOPDP), Política de cookies.

---

## 7. Funcionalidades — Panel del anunciante

- Dashboard: vistas, contactos, favoritos y CTR por aviso.
- **Publicar aviso**: wizard (tipo → ubicación en mapa → características → fotos/video → precio → vista previa).
- Gestión de avisos: borrador, en revisión, activo, pausado, vendido/alquilado, vencido.
- Destacar / renovar avisos según plan.
- **Leads recibidos** con estado y notas (mini-CRM).
- Cuenta empresa: agentes asociados, reasignar avisos.
- Plan actual, consumo de cupos, compra/renovación, facturas.
- Perfil público (logo, descripción, contacto, redes).

---

## 8. Funcionalidades — Panel administrativo

- **Dashboard KPI**: avisos activos, nuevos usuarios, leads del día, ingresos, conversión, propiedades más vistas, búsquedas más frecuentes.
- **Propiedades**: CRUD completo, cambio de estado, destacar, fijar en home, edición masiva.
- **Moderación**: cola de avisos por aprobar, aprobar/rechazar con motivo, denuncias de usuarios, detección de duplicados.
- **Verificación**: revisión de documentos (escritura, certificado de gravámenes, pago de predio) → sello "Verificado".
- **CRM de leads**: Kanban (nuevo → contactado → visita → negociación → cerrado/perdido), asignación a asesores, notas, actividades, **origen del lead** (web, WhatsApp, QR de evento, redes, campaña).
- **Agenda de visitas** por asesor (calendario).
- **Proyectos/Lotizaciones**: alta de proyecto, carga del masterplan, estado de lotes.
- **Usuarios y roles**: alta, suspensión, verificación de inmobiliarias (RUC).
- **Planes y pagos**: definición de planes, cupones, transacciones, facturación.
- **CMS**: banners del hero, blog, guías de sector, testimonios, FAQ, páginas legales.
- **Catálogos**: tipos de inmueble, amenidades, características por tipo, ubicaciones.
- **QR / campañas**: generar QR por evento o feria con seguimiento.
- **Reportes**: exportar a Excel/CSV, leads por fuente, rendimiento por asesor, ingresos.
- **SEO**: metadatos por página, redirecciones.
- **Auditoría**: log de acciones (quién, qué, cuándo).
- **Configuración**: datos de contacto, redes, número de WhatsApp, integraciones.

---

## 9. Ideas diferenciadoras (exclusivas)

1. **Masterplan interactivo de lotizaciones** — plano SVG de la urbanización; cada lote en verde (disponible), amarillo (reservado), rojo (vendido). Clic → m², precio, cuota mensual, botón "Lo quiero".
2. **Sello "Spropio Verificado"** — documentos revisados por el equipo (escritura, gravámenes, predio). Confianza = diferenciación.
3. **QR con tracking** — cada feria/stand/valla tiene su QR; el CRM mide cuántos leads trae cada evento.
4. **Búsqueda con IA en lenguaje natural** — *"terreno cerca de la playa en Manabí por menos de $30.000"* → filtros aplicados automáticamente.
5. **"¿Cuánto pago al mes?"** visible en cada tarjeta del listado.
6. **Alertas por WhatsApp** de nuevas propiedades que coincidan con búsquedas guardadas.
7. **Marca de agua automática** con el logo en todas las fotos.
8. **Comparador visual** con diferencias resaltadas en naranja.
9. **Índice de precio por m²** por sector (con historial) — contenido de valor + SEO.
10. **PWA** instalable en el celular.
11. **Modo oscuro premium** en la home / modo claro en listados.
12. **Estimador de valor** ("¿Cuánto vale mi terreno?") como captador de anunciantes.

---

## 10. Modelo de datos (resumen)

Diseñado para que **terrenos sea el foco pero cualquier tipo de inmueble sea posible**.

| Entidad | Campos clave |
|---|---|
| `User` | id, nombre, email, teléfono, rol, cédula/RUC, verificado |
| `Agency` | nombre, RUC, logo, plan, agentes |
| `Province` / `Canton` / `Parish` / `Sector` | división político-administrativa del Ecuador (seed oficial INEC) |
| `PropertyType` | terreno, casa, departamento, local, oficina, bodega, hacienda/quinta… (activable) |
| `Property` | título, slug, descripción, operación, tipo, precio, precio/m², m² terreno, m² construcción, ubicación (PostGIS `geography`), dirección, estado, destacado, verificado, anunciante |
| `PropertyAttribute` | atributos dinámicos por tipo (JSONB validado con esquema por tipo) — p. ej. topografía, uso de suelo, servicios para terrenos |
| `Amenity` / `PropertyAmenity` | amenidades |
| `Media` | fotos, video, tour 360, plano, orden |
| `Project` / `ProjectUnit` (lotes) | proyecto/lotización, masterplan SVG, estado de cada lote, plan de pagos |
| `Lead` | propiedad, contacto, mensaje, origen, estado, asesor asignado |
| `Visit` | lead, fecha, asesor, estado |
| `Favorite`, `SavedSearch`, `Alert` | |
| `Plan`, `Subscription`, `Payment`, `Invoice` | |
| `Report` (denuncias), `AuditLog`, `Campaign` (QR) | |
| `Post` (blog), `SectorGuide`, `Banner`, `Testimonial`, `Faq` | |

---

## 11. Modelo de negocio y planes

| Plan | Para quién | Incluye (propuesta) |
|---|---|---|
| **Gratis** | Dueño directo | 1 aviso, 10 fotos, 60 días |
| **Básico** | Agentes | N avisos, 20 fotos, estadísticas |
| **Destacado** | Agentes / inmobiliarias | + avisos destacados en listados |
| **Premium** | Inmobiliarias | + súper destacados, home, perfil de empresa, CRM, multi-agente |
| **Proyectos** | Promotoras | Página de proyecto + masterplan interactivo |

Ingresos adicionales: destacar aviso individual, banners publicitarios, servicio de verificación, asesoría/comisión en ventas propias de Spropio.

---

## 12. SEO

- URLs semánticas: `/venta/terrenos/manabi/manta`, `/venta/terrenos/manabi/manta/terreno-vista-al-mar-500m2-123`.
- Páginas de aterrizaje generadas por **operación × tipo × ubicación** (miles de páginas indexables, como Plusvalía).
- Datos estructurados **Schema.org** (`RealEstateListing`, `Offer`, `Place`, `BreadcrumbList`, `Organization`).
- Sitemap dinámico, robots.txt, canonical, Open Graph (vista previa bonita al compartir por WhatsApp).
- Core Web Vitals en verde (imágenes optimizadas, SSR, caché).

---

## 13. Aspectos legales y específicos de Ecuador

- **LOPDP** (Ley Orgánica de Protección de Datos Personales): consentimiento explícito, política de privacidad, derecho de acceso/rectificación/eliminación, banner de cookies.
- **Facturación electrónica SRI** para los planes pagados.
- Validación de **cédula y RUC** (algoritmo módulo 10/11).
- Terminología local: alícuota, predio, escritura, catastro, gravámenes, anticresis, lotización, solar.
- Créditos: BIESS, banca privada, VIS/VIP, crédito directo del vendedor.
- División territorial: 24 provincias, cantones y parroquias (datos INEC).
- Términos y condiciones del portal (responsabilidad del anunciante sobre la veracidad del aviso).

---

## 14. Plan de trabajo por fases

| Fase | Entregables | Duración estimada |
|---|---|---|
| **0. Fundaciones** | Proyecto Next.js + TS, Tailwind, shadcn/ui, design system Spropio, **logo en SVG**, Git, despliegue inicial | 1 semana |
| **1. Modelo de datos** | Schema Prisma, PostGIS, seed de provincias/cantones/parroquias, tipos de inmueble, datos de prueba | 1 semana |
| **2. Web pública MVP** | Home (hero oscuro + buscador), listados con filtros, vista mapa, ficha de propiedad, contacto/WhatsApp, institucionales | 2–3 semanas |
| **3. Autenticación + Panel admin MVP** | Login/roles, CRUD propiedades con fotos, moderación, CRM de leads, dashboard | 2–3 semanas |
| **4. Panel del anunciante** | Wizard de publicación, gestión de avisos, estadísticas, leads | 2 semanas |
| **5. Cuenta del cliente** | Favoritos, búsquedas guardadas, alertas, comparador | 1–2 semanas |
| **6. Proyectos y lotizaciones** | Páginas de proyecto, masterplan interactivo, simulador de crédito directo | 2 semanas |
| **7. Planes y pagos** | Planes, Payphone/Kushki, facturación SRI, destacados | 2 semanas |
| **8. SEO y contenido** | Landings por ubicación, blog, guías de sector, índice de precios, Schema.org, sitemap | 1–2 semanas |
| **9. Extras** | Búsqueda con IA, WhatsApp API, PWA, verificación, QR con tracking, estimador de valor | continuo |
| **10. Lanzamiento** | QA, dominio spropio.com, analítica, LOPDP, backups, monitoreo | 1 semana |

**MVP lanzable (fases 0–4): ~8–10 semanas.**

### Estado actual

- [x] Plan maestro (este documento)
- [x] **Fase 0 — Fundaciones**
  - [x] Next.js 16 + TypeScript + Tailwind CSS 4 + shadcn/ui
  - [x] Design system Spropio (colores, tipografías Montserrat/Inter, tema claro/oscuro)
  - [x] Logo vectorial SVG (horizontal, blanco, isotipo, favicon, ícono iOS)
  - [x] Portada: hero con buscador, estadísticas, categorías, destacados, proyectos, zonas, beneficios, CTA de publicación, footer, botón de WhatsApp
  - [x] Catálogos base: 24 provincias, tipos de inmueble extensibles (terrenos como principal)
  - [ ] Repositorio en GitHub y despliegue en Vercel (requiere cuentas)
- [x] **Fase 1 — Modelo de datos**
  - [x] Supabase conectado (PostgreSQL 17 + PostGIS 3.3, unaccent, pg_trgm)
  - [x] Esquema Prisma: 35 modelos (inmuebles, terrenos, proyectos/lotes, CRM, planes/pagos/facturas SRI, moderación, CMS, auditoría)
  - [x] RLS activado en todas las tablas; perfil automático al registrarse; triggers de geolocalización y precio/m²
  - [x] División territorial INEC: 24 provincias, 221 cantones, 1.037 parroquias (con coordenadas)
  - [x] Catálogos: 7 tipos de inmueble, 24 amenidades, 31 sectores populares, 5 planes, FAQ, configuración
  - [x] Datos demo: 6 propiedades y 4 proyectos con 142 lotes; la portada ya lee de la base de datos
- [x] **Fase 2 — Web pública MVP**
  - [x] Buscador con URLs SEO: `/venta/terrenos/manabi/manta?precio=20000-50000&servicios=agua,luz`
  - [x] Filtros: operación, tipo, provincia → cantón → sector, palabra clave, precio, superficie, habitaciones/baños,
        uso de suelo, topografía, servicios básicos, vista al mar, urbanización cerrada, escrituras, crédito directo/BIESS/banco, verificado
  - [x] Orden (relevancia, recientes, precio, precio/m², superficie), paginación, enlaces "explora por provincia/cantón"
  - [x] Vista mapa (MapLibre + OpenFreeMap) con precios, ficha emergente y "Buscar en esta zona"
  - [x] Ficha `/inmueble/[slug]`: galería con visor, características del terreno, servicios, calculadora de crédito
        (directo, banco, BIESS), mapa con ubicación exacta o aproximada, similares, JSON-LD, barra de contacto en móvil
  - [x] Contacto: WhatsApp con mensaje prellenado, ver teléfono, formulario → lead en el CRM (validación, consentimiento LOPDP, antispam)
  - [x] Estadísticas por aviso: vistas, contactos, clics de WhatsApp y teléfono (por día)
  - [x] Proyectos: listado por provincia y página de proyecto con **masterplan interactivo** de lotes y formulario por lote
  - [x] Favoritos en el navegador (se pasan a la cuenta del usuario en la Fase 5)
- [x] **Fase 3 — Autenticación + panel admin**
  - [x] Supabase Auth con correo y contraseña: registro (busco / vendo / soy agente, consentimiento LOPDP),
        ingreso, recuperación de contraseña, confirmación por correo, "Mi cuenta"
  - [x] Roles verificados en el servidor; primer superadministrador por variable de entorno
  - [x] Dashboard con KPIs, leads por día y por origen, avisos más vistos
  - [x] Propiedades: listado con filtros por estado/tipo/provincia, alta y edición completas (terreno, ambientes,
        atributos por tipo, servicios, amenidades, financiamiento, ubicación con mapa, SEO, publicación)
  - [x] Fotos en Supabase Storage: optimización en el navegador, marca de agua, portada, orden por arrastre
  - [x] Moderación: cola de avisos con alertas de calidad, aprobar/rechazar con motivo, denuncias
  - [x] CRM: Kanban arrastrable, ficha del lead (notas, llamadas, WhatsApp, visitas), asignación a asesores, CSV
  - [x] Usuarios (roles, verificación, suspensión), Configuración editable y Auditoría
- [x] **Fase 4 — Panel del anunciante**
  - [x] Asistente de publicación en 7 pasos (con mapa, fotos y lista de comprobación) y edición por pasos
  - [x] Gestión de avisos: pausar, reactivar, renovar, reservado/vendido, destacar según plan, eliminar
  - [x] Cupos por plan (avisos activos, fotos, destacados, agentes); activación manual de planes desde el admin
  - [x] Resumen con estadísticas de 30 días y tasa de contacto por aviso
  - [x] Consultas (mini CRM) con WhatsApp directo, estados, notas y visitas
  - [x] Notificaciones en el panel (moderación, consultas, planes, vencimientos)
  - [x] Perfil público del anunciante, inmobiliaria con RUC y logo, equipo de agentes
  - [x] Página `/publicar` con planes; vencimiento automático de avisos (cron diario)
- [x] **Fase 5 — Cuenta del cliente**
  - [x] Favoritos en la cuenta (se suman los del navegador al ingresar) y vistos recientemente
  - [x] Comparador de hasta 4 inmuebles con el mejor valor resaltado y enlace para compartir
  - [x] Búsquedas guardadas con alertas al instante, diarias o semanales (notificación + correo con Resend)
  - [x] Mi cuenta con pestañas: datos, favoritos, alertas, mis consultas, notificaciones
  - [x] Formulario de contacto precargado con la sesión; consultas ligadas a la cuenta
  - [x] Denunciar aviso desde la ficha (va a Moderación)
  - [x] Correos transaccionales listos (nueva consulta, moderación, alertas) al configurar Resend
- [ ] Fase 6 — Proyectos y lotizaciones: alta y gestión desde el panel (siguiente)

> **Mapas:** se usa MapLibre con teselas gratuitas de OpenFreeMap (sin API key ni costo). Google Maps se puede
> incorporar más adelante para el autocompletado de direcciones al publicar.

---

## 15. Requisitos del entorno de desarrollo

- **Node.js 20 LTS o superior** (recomendado 22 LTS) — instalar con [nvm](https://github.com/nvm-sh/nvm).
- npm o pnpm.
- Git.
- Cuentas: Supabase (base de datos, Auth y Storage), Vercel, Resend (SMTP), Payphone/Kushki (cuando corresponda).
