/*
# Add role-based editorial access

1. New tables and columns
- `profiles`: one protected profile per authenticated user with `visitor`, `editor`, or `super_admin` role and active/suspended status.
- `articles.approval_status`: draft, pending, approved, or rejected workflow state.

2. Editorial workflow
- New authenticated accounts are visitors by default.
- Only an approved editor or super admin can write editorial content.
- Editors can create and update their own unpublished drafts and submit them as pending.
- Super admins can approve, publish, feature, mark breaking, delete articles, and manage editor access.

3. Security changes
- Public editor registration is removed from the application path and database role grants never promote a visitor.
- Existing broad article, author, newsletter, and storage grants are narrowed.
- Role checks are enforced in RLS policies and SECURITY DEFINER functions using `auth.uid()`.
- Privileged article moderation and account access changes are only available through server-checked functions.
- Storage upload, update, and delete operations require an active editor or super admin.

4. Important notes
- The migration does not create, seed, or hardcode a user account.
- The first project owner is assigned separately after this schema is applied.
- Demoting an editor suspends editorial access without deleting their account or content.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'visitor' CHECK (role IN ('visitor', 'editor', 'super_admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'draft';
DO $$
BEGIN
  ALTER TABLE public.articles ADD CONSTRAINT articles_approval_status_check CHECK (approval_status IN ('draft', 'pending', 'approved', 'rejected'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

UPDATE public.articles SET approval_status = 'approved' WHERE is_published = true AND approval_status = 'draft';

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'super_admin' AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_editor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'editor' AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_edit_content()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin() OR public.is_active_editor();
$$;

GRANT SELECT ON public.profiles TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_editor() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_content() TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated;

DROP POLICY IF EXISTS "Profiles are visible to owners and super admins" ON public.profiles;
CREATE POLICY "Profiles are visible to owners and super admins"
ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid() OR public.is_super_admin());

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, role, status)
  VALUES (NEW.id, COALESCE(NEW.email, ''), COALESCE(NEW.raw_user_meta_data ->> 'display_name', ''), 'visitor', 'active')
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.articles FROM anon, authenticated;
GRANT SELECT ON public.articles TO anon, authenticated;
GRANT INSERT (slug, title, excerpt, content, category, author_name, author_bio, image_url, image_caption, source, reading_time, published_at, is_demo) ON public.articles TO authenticated;
GRANT UPDATE (slug, title, excerpt, content, category, author_name, author_bio, image_url, image_caption, source, reading_time, published_at, is_demo, approval_status) ON public.articles TO authenticated;

DROP POLICY IF EXISTS "Editors can add articles" ON public.articles;
DROP POLICY IF EXISTS "Editors can delete articles" ON public.articles;
DROP POLICY IF EXISTS "Editors can update articles" ON public.articles;
DROP POLICY IF EXISTS "Editors read all articles" ON public.articles;
DROP POLICY IF EXISTS "Visitors read published articles" ON public.articles;
DROP POLICY IF EXISTS "Public can read published articles" ON public.articles;
DROP POLICY IF EXISTS "Signed-in can read editorial articles" ON public.articles;
DROP POLICY IF EXISTS "Active editors can create articles" ON public.articles;
DROP POLICY IF EXISTS "Editors can update own drafts" ON public.articles;
DROP POLICY IF EXISTS "Super admins can delete articles" ON public.articles;

CREATE POLICY "Public can read published articles"
ON public.articles FOR SELECT TO anon
USING (is_published = true);

CREATE POLICY "Signed-in can read editorial articles"
ON public.articles FOR SELECT TO authenticated
USING (is_published = true OR created_by = auth.uid() OR public.is_super_admin());

CREATE POLICY "Active editors can create articles"
ON public.articles FOR INSERT TO authenticated
WITH CHECK (
  public.can_edit_content()
  AND created_by = auth.uid()
  AND is_published = false
  AND is_featured = false
  AND is_breaking = false
  AND approval_status IN ('draft', 'pending')
);

CREATE POLICY "Editors can update own drafts"
ON public.articles FOR UPDATE TO authenticated
USING (
  public.is_super_admin()
  OR (public.is_active_editor() AND created_by = auth.uid() AND is_published = false)
)
WITH CHECK (
  public.is_super_admin()
  OR (
    public.is_active_editor()
    AND created_by = auth.uid()
    AND is_published = false
    AND is_featured = false
    AND is_breaking = false
    AND approval_status IN ('draft', 'pending')
  )
);

CREATE POLICY "Super admins can delete articles"
ON public.articles FOR DELETE TO authenticated
USING (public.is_super_admin());

REVOKE INSERT, UPDATE, DELETE ON public.authors FROM anon, authenticated;
GRANT SELECT ON public.authors TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.authors TO authenticated;
DROP POLICY IF EXISTS "Editors can add authors" ON public.authors;
DROP POLICY IF EXISTS "Editors can delete authors" ON public.authors;
DROP POLICY IF EXISTS "Editors can update authors" ON public.authors;
CREATE POLICY "Super admins can add authors" ON public.authors FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY "Super admins can update authors" ON public.authors FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Super admins can delete authors" ON public.authors FOR DELETE TO authenticated USING (public.is_super_admin());

REVOKE SELECT, UPDATE, DELETE ON public.newsletter_subscribers FROM anon, authenticated;
GRANT INSERT ON public.newsletter_subscribers TO anon, authenticated;
GRANT SELECT, DELETE ON public.newsletter_subscribers TO authenticated;
DROP POLICY IF EXISTS "Editors can read subscribers" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "Editors can update subscribers" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "Editors can delete subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Super admins can read subscribers" ON public.newsletter_subscribers FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE POLICY "Super admins can update subscribers" ON public.newsletter_subscribers FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Super admins can delete subscribers" ON public.newsletter_subscribers FOR DELETE TO authenticated USING (public.is_super_admin());

CREATE OR REPLACE FUNCTION public.moderate_article(
  p_article_id uuid,
  p_approval_status text,
  p_is_published boolean,
  p_is_featured boolean,
  p_is_breaking boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_approval_status NOT IN ('draft', 'pending', 'approved', 'rejected') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  IF p_is_published AND p_approval_status <> 'approved' THEN RAISE EXCEPTION 'Published articles must be approved'; END IF;
  IF (p_is_featured OR p_is_breaking) AND NOT p_is_published THEN RAISE EXCEPTION 'Only published articles can be highlighted'; END IF;
  UPDATE public.articles
  SET approval_status = p_approval_status,
      is_published = p_is_published,
      is_featured = p_is_featured,
      is_breaking = p_is_breaking
  WHERE id = p_article_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_article(p_article_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  DELETE FROM public.articles WHERE id = p_article_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_editor_access(p_profile_id uuid, p_role text, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_profile_id = auth.uid() THEN RAISE EXCEPTION 'Cannot change your own access'; END IF;
  IF p_role NOT IN ('visitor', 'editor') OR p_status NOT IN ('active', 'suspended') THEN RAISE EXCEPTION 'Invalid access'; END IF;
  UPDATE public.profiles SET role = p_role, status = p_status, updated_at = now() WHERE id = p_profile_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.moderate_article(uuid, text, boolean, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_article(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_editor_access(uuid, text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.moderate_article(uuid, text, boolean, boolean, boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.delete_article(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.set_editor_access(uuid, text, text) FROM anon;

REVOKE INSERT, UPDATE, DELETE ON storage.objects FROM anon;
GRANT SELECT ON storage.objects TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
DROP POLICY IF EXISTS "Editors can upload media" ON storage.objects;
DROP POLICY IF EXISTS "Editors can update own media" ON storage.objects;
DROP POLICY IF EXISTS "Editors can delete own media" ON storage.objects;
CREATE POLICY "Active editors can upload media" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'media' AND public.can_edit_content() AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Editors manage their media" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'media' AND (public.is_super_admin() OR (public.is_active_editor() AND owner_id = auth.uid()::text)))
WITH CHECK (bucket_id = 'media' AND (public.is_super_admin() OR (public.is_active_editor() AND owner_id = auth.uid()::text)));
CREATE POLICY "Editors delete their media" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'media' AND (public.is_super_admin() OR (public.is_active_editor() AND owner_id = auth.uid()::text)));
