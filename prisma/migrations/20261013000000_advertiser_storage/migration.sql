-- Fase 4: panel del anunciante.
-- 1) El dueño/administrador de una inmobiliaria también gestiona las fotos de los avisos de su equipo.
-- 2) Fotos de perfil (profiles/<uid>/…) y logos de inmobiliaria (agencies/<agencyId>/…).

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
        WHERE p."id" = property_id
          AND (
            p."publisherId" = auth.uid()
            OR EXISTS (
              SELECT 1 FROM public.profiles me
              WHERE me."id" = auth.uid() AND me."active"
                AND me."agencyId" IS NOT NULL AND me."agencyId" = p."agencyId"
                AND me."agencyRole" IN ('OWNER', 'ADMIN')
            )
          )
      );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_agency(agency_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.auth_role() IN ('SUPERADMIN', 'ADMIN')
      OR EXISTS (
        SELECT 1 FROM public.profiles me
        WHERE me."id" = auth.uid() AND me."active"
          AND me."agencyId" = agency_id AND me."agencyRole" IN ('OWNER', 'ADMIN')
      );
$$;

REVOKE ALL ON FUNCTION public.can_manage_agency(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_agency(text) TO authenticated;

-- Una sola condición por operación para las tres carpetas.
CREATE OR REPLACE FUNCTION public.can_write_media(object_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE (storage.foldername(object_name))[1]
    WHEN 'properties' THEN public.can_manage_property((storage.foldername(object_name))[2])
    WHEN 'profiles' THEN (storage.foldername(object_name))[2] = auth.uid()::text
    WHEN 'agencies' THEN public.can_manage_agency((storage.foldername(object_name))[2])
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.can_write_media(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_write_media(text) TO authenticated;

DROP POLICY IF EXISTS "media_insert_property" ON storage.objects;
DROP POLICY IF EXISTS "media_update_property" ON storage.objects;
DROP POLICY IF EXISTS "media_delete_property" ON storage.objects;
DROP POLICY IF EXISTS "media_select_property" ON storage.objects;

CREATE POLICY "media_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'media' AND public.can_write_media(name));
CREATE POLICY "media_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'media' AND public.can_write_media(name));
CREATE POLICY "media_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'media' AND public.can_write_media(name));
CREATE POLICY "media_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'media' AND public.can_write_media(name));
