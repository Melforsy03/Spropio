# Spropio.com

Portal inmobiliario del Ecuador, enfocado en terrenos. **"Tu terreno más cerca de ti"**.

El plan maestro completo (funcionalidades, arquitectura y fases) está en [`Documentacion /README.md`](./Documentacion%20/README.md).
Todo lo que hace la aplicación hoy y cómo debe responder en cada caso está en
[`Documentacion /FUNCIONALIDADES.md`](./Documentacion%20/FUNCIONALIDADES.md).

## Requisitos

- Node.js 22 LTS (`nvm use 22`)

## Configuración

1. `cp .env.example .env` y completa las credenciales de Supabase.
2. `npm install` (genera también el cliente de Prisma).
3. `npm run db:migrate` → crea las tablas.
4. `npm run db:seed` → carga provincias, cantones y parroquias (INEC), tipos de inmueble, amenidades, sectores y planes.
5. `npm run db:seed:demo` (opcional) → propiedades y proyectos de demostración. Se eliminan con `npm run db:seed:demo -- --remove`.

## Desarrollo

```bash
npm run dev        # http://localhost:3000
npm run build      # build de producción
npm run lint
npm run db:status  # migraciones aplicadas / pendientes
```

## Base de datos

- **Supabase** (PostgreSQL 17 + PostGIS) con **Prisma 7** (`prisma/schema.prisma`).
- La conexión usa el **pooler de Supabase** (puerto 6543), porque la conexión directa es solo IPv6.
  `prisma migrate deploy` se queda colgado con ese pooler, así que las migraciones se aplican con
  `npm run db:migrate` (`scripts/db-migrate.mjs`), que registra el historial en `_prisma_migrations`
  igual que Prisma.
- **Nueva migración:** edita `schema.prisma` y genera el SQL con
  `npx prisma migrate diff --from-schema <(git show HEAD:prisma/schema.prisma) --to-schema prisma/schema.prisma --script`
  dentro de una carpeta nueva `prisma/migrations/<fecha>_<nombre>/migration.sql`, luego `npm run db:migrate` y `npm run db:generate`.
- Todas las tablas tienen **RLS activado sin políticas**: la Data API pública de Supabase no puede leerlas;
  la app accede desde el servidor con Prisma (`src/lib/db.ts`).
- Triggers: perfil automático al registrarse (`auth.users` → `profiles`), punto PostGIS desde lat/lng y precio por m².

## Estructura

```
src/
├── app/                 # Rutas (App Router)
├── components/
│   ├── brand/           # Logo Spropio (SVG) e íconos de marca
│   ├── home/            # Secciones de la portada
│   ├── layout/          # Header y footer
│   ├── admin/           # Panel: shell, formularios, Kanban, gráficos
│   ├── auth/            # Formularios de acceso y cuenta
│   ├── panel/           # Panel del anunciante: asistente, planes, perfil
│   ├── property/        # Tarjetas y componentes de propiedades
│   └── ui/              # Componentes base (shadcn/ui)
├── generated/prisma/    # Cliente Prisma (generado, no se versiona)
└── lib/
    ├── auth.ts          # Sesión, roles y auditoría (solo servidor)
    ├── advertiser.ts    # Anunciantes: alcance de avisos/leads, plan vigente y cupos
    ├── property-input.ts# Validación de inmuebles compartida (admin y anunciante)
    ├── settings.ts      # Configuración editable desde el panel (cacheada)
    ├── supabase/        # Clientes de Supabase (servidor y navegador)
    ├── db.ts            # Cliente Prisma (solo servidor)
    └── queries/         # Consultas reutilizables (destacados, proyectos…)
prisma/
├── schema.prisma        # Modelo de datos
├── migrations/          # SQL versionado
├── data/                # División territorial INEC (JSON)
├── seed.ts              # Catálogos
└── seed-demo.ts         # Datos de demostración
public/
├── brand/               # Logo en SVG: horizontal, blanco, isotipo
└── demo/                # Fotos de demostración (Unsplash)
```

## Rutas públicas

| Ruta | Página |
|---|---|
| `/` | Portada |
| `/{venta\|alquiler\|anticresis}/{tipo}/{provincia?}/{canton?}` | Resultados de búsqueda (filtros en la query, ver `src/lib/search/filters.ts`) |
| `/inmueble/{slug}` | Ficha de propiedad |
| `/proyectos`, `/proyectos/{slug}` | Proyectos y masterplan interactivo |
| `POST /api/track` | Registro de vistas y clics (sendBeacon) |
| `/ingresar`, `/registro`, `/recuperar`, `/nueva-clave` | Acceso con correo y contraseña (Supabase Auth) |
| `/auth/callback` | Destino de los enlaces de los correos (confirmar cuenta, recuperar contraseña) |
| `/cuenta` | Mi cuenta: datos, contraseña, acceso al panel |
| `/publicar` | Página comercial para anunciantes: cómo funciona, planes, preguntas |
| `/anunciante/{id}`, `/inmobiliaria/{slug}` | Perfil público del anunciante o de la inmobiliaria con sus avisos |
| `/favoritos` | Favoritos (en el navegador o en la cuenta) y vistos recientemente |
| `/comparar?ids=a,b,c` | Comparador de hasta 4 inmuebles |
| `/cuenta/favoritos`, `/cuenta/alertas`, `/cuenta/consultas`, `/cuenta/notificaciones` | Área del cliente |

## Panel del anunciante (`/panel`)

Para dueños directos, agentes e inmobiliarias (un cliente que entra a `/panel` elige "Soy dueño" o "Soy agente").

| Sección | Qué hace |
|---|---|
| Resumen | Vistas, contactos, clics de WhatsApp y consultas (30 días), vistas por día, rendimiento y tasa de contacto por aviso, uso del plan, novedades |
| Mis avisos | Listado por estado; editar, pausar, reactivar, renovar, marcar reservado/vendido, destacar (según el plan), eliminar |
| Publicar aviso | Asistente de 7 pasos: tipo → ubicación en el mapa → características → precio → descripción → fotos → revisar y enviar |
| Consultas | Leads de sus avisos con WhatsApp/llamada directa, estado, notas y visitas |
| Notificaciones | Aviso aprobado/rechazado/pausado, nueva consulta, plan activado, aviso por vencer o vencido |
| Perfil público | Foto, contacto y biografía; crear la inmobiliaria (RUC validado) con logo |
| Equipo | (Inmobiliarias) sumar agentes por correo, permisos dueño/administrador/agente |
| Mi plan | Uso de cupos y planes; los de pago se contratan por WhatsApp y se activan desde Admin → Usuarios → Plan |

- **Reglas:** el envío respeta el cupo de avisos activos del plan (`PUBLICADO`, `EN_REVISION`, `RESERVADO`), el límite de
  fotos y los destacados. Con "Revisar avisos" activo en Configuración, los avisos nuevos, renovados o con cambios de
  título/descripción/tipo/ubicación pasan por Moderación.
- **Inmobiliarias:** el dueño y los administradores ven y gestionan los avisos y consultas de todo el equipo; las
  políticas de Storage (`can_manage_property`) aplican la misma regla a las fotos.
- **Tarea diaria:** `GET /api/cron/vencimientos` (Vercel Cron diario, `vercel.json`) vence avisos, avisa 3 días antes,
  quita destacados caducados, marca planes vencidos y envía los resúmenes diarios/semanales de alertas. Requiere `Authorization: Bearer $CRON_SECRET`.

## Panel de administración (`/admin`)

| Sección | Roles | Qué hace |
|---|---|---|
| Dashboard | Superadmin, Admin, Asesor | KPIs, leads por día y por origen, últimos leads, avisos más vistos (el asesor ve solo lo suyo) |
| Propiedades | Superadmin, Admin | Listado con filtros, alta/edición completa, fotos, publicar/pausar, destacar, verificar, eliminar |
| Moderación | Superadmin, Admin | Cola de avisos "En revisión" (aprobar / rechazar con motivo) y denuncias |
| Leads (CRM) | Superadmin, Admin, Asesor | Kanban arrastrable, ficha con notas, llamadas, visitas, asignación, exportar CSV |
| Usuarios | Superadmin, Admin | Buscar, verificar, suspender; **solo el superadmin cambia roles** |
| Configuración | Superadmin | WhatsApp, teléfono, correo, redes, duración de avisos, tasas de la calculadora |
| Auditoría | Superadmin | Registro de cada acción del panel |

- **Roles:** se validan en el servidor en cada página (`requireSection`) y en cada server action (`assertRole`).
  `src/proxy.ts` solo refresca la sesión y redirige a `/ingresar` si no hay sesión.
- **Primer superadministrador:** los correos de `SUPERADMIN_EMAILS` (`.env`) pasan a `SUPERADMIN` al iniciar sesión.
  Para sumar personal: la persona se registra en `/registro` y el superadmin le cambia el rol en Usuarios.
- **Fotos:** se procesan en el navegador (orientación EXIF, máx. 2048 px, WebP, marca de agua opcional) y se suben
  directo a **Supabase Storage** (bucket público `media`, ruta `properties/<id>/<uuid>.webp`). Las políticas de
  `storage.objects` (migración `20261012000000_auth_storage`) solo permiten escribir a staff o al dueño del aviso.

## Mapas

MapLibre GL + teselas de [OpenFreeMap](https://openfreemap.org) (gratis, sin API key). El web worker de MapLibre se
copia a `public/vendor/` en `postinstall` (`scripts/copy-maplibre-worker.mjs`) porque el bundler no lo resuelve.

## Marca

| Token | Valor |
|---|---|
| `brand-orange` | `#F26B1D` |
| `brand-black` | `#111111` |
| Títulos | Montserrat |
| Texto | Inter |

Logo vectorial en `public/brand/` y como componente en `src/components/brand/logo.tsx`
(`<Logo className="h-10 text-white" />`: el texto toma el color actual; la "s" y el punto siempre son naranjas).

## Producción: checklist de despliegue

Lista viva: cada fase añade aquí lo que habrá que cambiar o configurar antes de publicar en spropio.com.
Marca cada punto al hacerlo.

### Autenticación y correos (Fase 3)
- [ ] **SMTP propio en Supabase** (Authentication → Emails → SMTP Settings), p. ej. Resend o Amazon SES con el dominio
      spropio.com. El servidor de correo por defecto de Supabase solo envía a miembros del equipo del proyecto y
      ~2 correos por hora: sin SMTP propio, los clientes no reciben el enlace de confirmación.
- [ ] Authentication → URL Configuration: **Site URL** `https://spropio.com` y en **Redirect URLs** añadir
      `https://spropio.com/auth/callback` (y la URL de previews de Vercel si se usan).
- [ ] `NEXT_PUBLIC_SITE_URL=https://spropio.com` en Vercel (se usa en los enlaces de los correos).
- [ ] Traducir al español las plantillas de correo de Supabase (confirmación, recuperación, cambio de correo).
- [ ] `SUPERADMIN_EMAILS` en Vercel con el correo de la superadministradora.
- [ ] Revisar en Authentication → Policies la longitud mínima de contraseña (la app exige 8 con letras y números).
- [ ] Activar protección contra bots en Auth (CAPTCHA con Turnstile/hCaptcha) para registro y recuperación.
- [ ] Suspender un usuario en el panel bloquea el acceso a la app, pero su sesión de Supabase sigue viva hasta que
      vence el token (1 h). Si se necesita un bloqueo inmediato, añadir la clave secreta (`SUPABASE_SECRET_KEY`,
      solo servidor) y llamar a `auth.admin.updateUserById(id, { ban_duration })` al suspender.

### Anunciantes y planes (Fase 4)
- [ ] `CRON_SECRET` en Vercel (Vercel lo envía solo a las rutas de `vercel.json`). Sin él, la tarea de vencimientos responde 401.
- [ ] En Vercel Hobby los cron jobs solo pueden ser diarios (es nuestro caso); revisar si se cambia la frecuencia.
- [ ] Mientras no haya pasarela (Fase 7), los planes de pago se activan a mano en Admin → Usuarios → Plan al confirmar
      la transferencia. Llevar control de los pagos fuera del sistema hasta entonces.
- [ ] Notificaciones por **correo** al anunciante (nueva consulta, aviso aprobado/rechazado): hoy solo son dentro del
      panel. Activarlas al configurar el SMTP/Resend.
- [ ] Revisar los precios y cupos de los planes (`prisma/seed.ts` → tabla `plans`) antes de anunciarlos.
- [ ] Las fotos de perfil y logos reemplazados quedan en Storage; añadir una limpieza periódica de archivos huérfanos.

### Cuenta del cliente y correos (Fase 5)
- [ ] **Resend:** crear la cuenta, verificar el dominio `spropio.com` (registros DNS SPF/DKIM) y poner `RESEND_API_KEY` y
      `EMAIL_FROM` en Vercel. Sin la clave no se envían correos (consultas, moderación, alertas): solo notificaciones en la app.
- [ ] Usar el mismo Resend como SMTP de Supabase Auth (confirmación de cuenta y recuperación de contraseña).
- [ ] Enlace para darse de baja de las alertas desde el correo (hoy se gestionan en Mi cuenta → Alertas).
- [ ] Las alertas se evalúan una por una: con miles de alertas "Al instante", pasar a una cola (p. ej. Supabase Queues o
      Inngest) en vez de `after()`.
- [ ] Limitar por IP las denuncias anónimas (hoy: una por correo y aviso cada 24 h + honeypot).

### Fotos (Supabase Storage)
- [ ] Plan de Storage: el gratuito incluye 1 GB; con ~20 fotos de ~250 KB por aviso son ~200 avisos. Supabase Pro trae 100 GB.
- [ ] La optimización de imágenes de Next (`/_next/image`) en Vercel tiene cupo mensual; con mucho tráfico, valorar
      el "Image Transformation" de Supabase o un CDN de imágenes.
- [ ] Las fotos de demostración de `public/demo/` no están en Storage: se van al borrar los datos demo.

### Seguridad y credenciales
- [ ] **Rotar la contraseña de la base de datos** (se compartió por chat durante el desarrollo) y actualizar `DATABASE_URL`.
- [ ] Cargar las variables de entorno en Vercel (Production y Preview por separado); `.env` nunca se sube al repositorio.
- [ ] `src/lib/db.ts` usa `ssl: { rejectUnauthorized: false }`. En producción, descargar el certificado CA de Supabase
      (Settings → Database → SSL) y validar con `ssl: { ca }`, o activar "Enforce SSL" y usar `sslmode=verify-full`.
- [ ] Revisar que todas las tablas nuevas tengan RLS activado (las migraciones lo hacen con un bucle; comprobar tras cada migración).
- [ ] Cabeceras de seguridad (CSP, HSTS, X-Frame-Options, Referrer-Policy) en `next.config.ts`.

### Infraestructura
- [ ] **Región:** la base está en Supabase `us-east-2` (Ohio). En Vercel usar la región `cle1` (Cleveland, ya fijada en `vercel.json`) para que
      cada consulta tarde ~1–2 ms y no ~100 ms. Hoy, en local, una página tarda 1–1,5 s por esa latencia.
- [ ] Plan **Supabase Pro**: el gratuito pausa el proyecto tras 7 días sin actividad y no tiene backups diarios ni PITR.
- [ ] Aplicar migraciones antes de cada despliegue: `npm run db:migrate` (no `prisma migrate deploy`, ver "Base de datos").
- [ ] Dominio `spropio.com` en Vercel, redirección `www → apex`, HTTPS.
- [ ] `metadataBase` (`src/app/layout.tsx`) y las URLs absolutas del JSON-LD (`src/app/(site)/inmueble/[slug]/page.tsx`)
      apuntan a `https://spropio.com`; si se publica antes en otro dominio, pasarlas a una variable `NEXT_PUBLIC_SITE_URL`.

### Datos
- [ ] **Eliminar los datos de demostración:** `npm run db:seed:demo -- --remove` (borra el usuario demo, la inmobiliaria,
      6 propiedades y 4 proyectos) y luego borrar `public/demo/`.
- [ ] Quitar `images.unsplash.com` de `images.remotePatterns` en `next.config.ts`.
- [ ] Poner los datos de contacto reales (WhatsApp `593990000000`, teléfono y correo son de prueba) en
      **Panel → Configuración**.
- [ ] Revisar en **Panel → Configuración** las tasas referenciales de la calculadora (banco 9,5 %, BIESS 7,9 %).
- [ ] Ejecutar `npm run db:seed` en la base de producción (catálogos INEC, tipos, amenidades, sectores, planes, FAQ).

### Formularios, contadores y abuso
- [ ] El formulario de contacto solo tiene honeypot. Añadir **límite de envíos por IP** (p. ej. Upstash Ratelimit)
      y/o **Cloudflare Turnstile** antes de abrir al público.
- [ ] `POST /api/track` no tiene límite: alguien podría inflar vistas y clics. Limitar por IP y deduplicar por visitante/día.

### Mapas
- [ ] OpenFreeMap es gratuito y sin API key, pero "best effort". Con mucho tráfico, valorar MapTiler/Stadia (de pago)
      o teselas propias (Protomaps en un bucket). El cambio es solo la URL del estilo.
- [ ] El worker de MapLibre se copia a `public/vendor/` en `postinstall`; verificar que el build de Vercel lo genere.

### SEO y legal
- [ ] `robots.txt` y `sitemap.xml` (Fase 8). Mientras se prueba en un dominio de staging, bloquear la indexación.
- [ ] Páginas legales: términos y condiciones, política de privacidad (LOPDP), política de cookies.
- [ ] Analítica (GA4 o Plausible) y monitoreo de errores (Sentry).
- [ ] Sustituir los enlaces "en construcción" (Financiamiento, Asesoría…) por sus páginas o quitarlos.
