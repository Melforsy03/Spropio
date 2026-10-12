# Spropio.com

Portal inmobiliario del Ecuador, enfocado en terrenos. **"Tu terreno más cerca de ti"**.

El plan maestro completo (funcionalidades, arquitectura y fases) está en [`Documentacion /README.md`](./Documentacion%20/README.md).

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
│   ├── property/        # Tarjetas y componentes de propiedades
│   └── ui/              # Componentes base (shadcn/ui)
├── generated/prisma/    # Cliente Prisma (generado, no se versiona)
└── lib/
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

### Seguridad y credenciales
- [ ] **Rotar la contraseña de la base de datos** (se compartió por chat durante el desarrollo) y actualizar `DATABASE_URL`.
- [ ] Cargar las variables de entorno en Vercel (Production y Preview por separado); `.env` nunca se sube al repositorio.
- [ ] `src/lib/db.ts` usa `ssl: { rejectUnauthorized: false }`. En producción, descargar el certificado CA de Supabase
      (Settings → Database → SSL) y validar con `ssl: { ca }`, o activar "Enforce SSL" y usar `sslmode=verify-full`.
- [ ] Revisar que todas las tablas nuevas tengan RLS activado (las migraciones lo hacen con un bucle; comprobar tras cada migración).
- [ ] Cabeceras de seguridad (CSP, HSTS, X-Frame-Options, Referrer-Policy) en `next.config.ts`.

### Infraestructura
- [ ] **Región:** la base está en Supabase `us-east-2` (Ohio). En Vercel usar la región `cle1` (Cleveland) para que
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
- [ ] Reemplazar los datos de contacto de prueba de `src/lib/contact.ts` (WhatsApp `593990000000`, teléfono, correo)
      por los reales (o editarlos en Configuración del panel cuando esté conectado).
- [ ] Revisar las tasas referenciales de la calculadora de crédito (`src/components/property/credit-calculator.tsx`:
      banco 9,5 %, BIESS 7,9 %) contra las vigentes.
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
