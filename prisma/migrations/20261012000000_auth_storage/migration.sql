-- Fase 3: roles y almacenamiento de fotos (Supabase Storage).
--
-- La app lee y escribe las tablas desde el servidor con Prisma (RLS sin políticas).
-- Storage, en cambio, recibe las subidas directamente desde el navegador con la sesión
-- del usuario, así que sus permisos se definen aquí con políticas sobre storage.objects.

-- Rol del usuario autenticado (SECURITY DEFINER: profiles no es legible por la Data API).
CREATE OR REPLACE FUNCTION public.auth_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT "role"::text FROM public.profiles WHERE "id" = auth.uid() AND "active";
$$;

-- ¿Puede el usuario actual gestionar los archivos de este inmueble?
-- Staff (superadmin/admin) siempre; el anunciante, solo los suyos (Fase 4).
CREATE OR REPLACE FUNCTION public.can_manage_property(property_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.auth_role() IN ('SUPERADMIN', 'ADMIN')
      OR EXISTS (
        SELECT 1 FROM public.properties p
        WHERE p."id" = property_id AND p."publisherId" = auth.uid()
      );
$$;

REVOKE ALL ON FUNCTION public.auth_role() FROM public, anon;
REVOKE ALL ON FUNCTION public.can_manage_property(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.auth_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_property(text) TO authenticated;

-- Bucket público de medios: properties/<propertyId>/<archivo>.webp
INSERT INTO storage.buckets ("id", "name", "public", "file_size_limit", "allowed_mime_types")
VALUES ('media', 'media', true, 10485760, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
ON CONFLICT ("id") DO UPDATE
  SET "public" = EXCLUDED."public",
      "file_size_limit" = EXCLUDED."file_size_limit",
      "allowed_mime_types" = EXCLUDED."allowed_mime_types";

-- Lectura: el bucket es público (URLs /object/public/…), no hace falta política SELECT para verlas.
-- Escritura: solo quien puede gestionar el inmueble de la carpeta.
CREATE POLICY "media_insert_property" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'properties'
    AND public.can_manage_property((storage.foldername(name))[2])
  );

CREATE POLICY "media_update_property" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'properties'
    AND public.can_manage_property((storage.foldername(name))[2])
  );

CREATE POLICY "media_delete_property" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'properties'
    AND public.can_manage_property((storage.foldername(name))[2])
  );

-- La API de Storage necesita poder leer la fila para borrar/reemplazar.
CREATE POLICY "media_select_property" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'properties'
    AND public.can_manage_property((storage.foldername(name))[2])
  );
