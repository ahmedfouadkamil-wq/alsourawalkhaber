/*
# Add protected site settings and harden auth functions

1. New table
- `site_settings`: one public settings record containing the official Instagram URL, Facebook URL, and contact email.

2. Authentication behavior
- The website no longer exposes public account creation.
- New auth records are visitors until a server-side Super Admin invitation assigns editor access.

3. Security
- Public visitors may read the settings record but cannot write it.
- Settings writes use a SECURITY DEFINER function that checks the caller's active Super Admin profile and validates social URLs and email format.
- Role-check and privileged functions no longer execute for PUBLIC or anon.
- The existing protected article and storage policies remain the source of truth for editorial access.

4. Important notes
- The settings row is seeded with empty values so no unofficial social accounts are invented.
- Existing sessions remain valid, but only profiles with an active editor or Super Admin role can enter editorial tools.
*/

CREATE TABLE IF NOT EXISTS public.site_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  instagram_url text NOT NULL DEFAULT '',
  facebook_url text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.site_settings TO anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.site_settings FROM anon, authenticated;

INSERT INTO public.site_settings (id, instagram_url, facebook_url, contact_email)
VALUES (true, '', '', '')
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
ON public.site_settings FOR SELECT TO anon, authenticated
USING (id = true);

CREATE OR REPLACE FUNCTION public.save_site_settings(
  p_instagram_url text,
  p_facebook_url text,
  p_contact_email text
)
RETURNS public.site_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.site_settings;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_instagram_url <> '' AND p_instagram_url !~ '^https://(www\\.)?instagram\\.com/' THEN RAISE EXCEPTION 'Invalid Instagram URL'; END IF;
  IF p_facebook_url <> '' AND p_facebook_url !~ '^https://(www\\.)?facebook\\.com/' THEN RAISE EXCEPTION 'Invalid Facebook URL'; END IF;
  IF p_contact_email <> '' AND p_contact_email !~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'Invalid email'; END IF;

  UPDATE public.site_settings
  SET instagram_url = trim(p_instagram_url),
      facebook_url = trim(p_facebook_url),
      contact_email = lower(trim(p_contact_email)),
      updated_by = auth.uid(),
      updated_at = now()
  WHERE id = true
  RETURNING * INTO v_settings;
  RETURN v_settings;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.save_site_settings(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_site_settings(text, text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_active_editor() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_edit_content() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.delete_article(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.moderate_article(uuid, text, boolean, boolean, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_editor_access(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_editor() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_content() TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_article(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_article(uuid, text, boolean, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_editor_access(uuid, text, text) TO authenticated;

REVOKE INSERT, UPDATE, DELETE ON storage.objects FROM anon;
REVOKE INSERT, UPDATE, DELETE ON storage.objects FROM authenticated;
GRANT SELECT ON storage.objects TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
