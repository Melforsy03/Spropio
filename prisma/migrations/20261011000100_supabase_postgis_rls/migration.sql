-- Ajustes propios de Supabase/PostGIS que Prisma no modela.

-- ─────────────── Punto geográfico desde latitude/longitude ───────────────
CREATE OR REPLACE FUNCTION public.sync_geog_from_latlng()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
BEGIN
  IF NEW."latitude" IS NOT NULL AND NEW."longitude" IS NOT NULL THEN
    NEW."geog" := ST_SetSRID(ST_MakePoint(NEW."longitude", NEW."latitude"), 4326)::geography;
  ELSE
    NEW."geog" := NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER properties_sync_geog
  BEFORE INSERT OR UPDATE OF "latitude", "longitude" ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.sync_geog_from_latlng();

CREATE TRIGGER projects_sync_geog
  BEFORE INSERT OR UPDATE OF "latitude", "longitude" ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.sync_geog_from_latlng();

CREATE INDEX properties_geog_idx ON public.properties USING GIST ("geog");
CREATE INDEX projects_geog_idx ON public.projects USING GIST ("geog");

-- ─────────────── Precio por m² ───────────────
-- Inmuebles construidos usan el área de construcción; terrenos, el área del lote.
CREATE OR REPLACE FUNCTION public.compute_price_per_m2()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  area numeric := COALESCE(NULLIF(NEW."builtArea", 0), NULLIF(NEW."landArea", 0));
BEGIN
  NEW."pricePerM2" := CASE WHEN area IS NULL THEN NULL ELSE round(NEW."price" / area, 2) END;
  RETURN NEW;
END;
$$;

CREATE TRIGGER properties_price_per_m2
  BEFORE INSERT OR UPDATE OF "price", "landArea", "builtArea" ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.compute_price_per_m2();

-- ─────────────── Búsqueda por texto (tolerante a errores de tipeo) ───────────────
CREATE INDEX properties_title_trgm_idx ON public.properties USING GIN ("title" extensions.gin_trgm_ops);
CREATE INDEX cantons_name_trgm_idx ON public.cantons USING GIN ("name" extensions.gin_trgm_ops);
CREATE INDEX parishes_name_trgm_idx ON public.parishes USING GIN ("name" extensions.gin_trgm_ops);
CREATE INDEX sectors_name_trgm_idx ON public.sectors USING GIN ("name" extensions.gin_trgm_ops);

-- ─────────────── Perfil automático al registrarse (Supabase Auth) ───────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles ("id", "email", "fullName", "phone", "avatarUrl", "updatedAt")
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.phone,
    NEW.raw_user_meta_data ->> 'avatar_url',
    now()
  )
  ON CONFLICT ("id") DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_user_email_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.profiles SET "email" = NEW.email, "updatedAt" = now() WHERE "id" = NEW.id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_email_changed
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW WHEN (OLD.email IS DISTINCT FROM NEW.email)
  EXECUTE FUNCTION public.handle_user_email_change();

-- ─────────────── Row Level Security ───────────────
-- La app accede a los datos desde el servidor con Prisma (rol postgres, que omite RLS).
-- Activar RLS sin políticas bloquea el acceso directo desde la Data API pública de Supabase
-- (clave publishable). Si más adelante se consulta desde el navegador, se añaden políticas.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END;
$$;
