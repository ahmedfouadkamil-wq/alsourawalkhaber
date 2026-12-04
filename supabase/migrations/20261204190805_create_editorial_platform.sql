/*
# Create the editorial platform data model

1. New Tables
- `authors`: public author profiles managed by signed-in editors.
- `articles`: published and draft journalism content, including editorial metadata, images, sources, and feature flags.
- `newsletter_subscribers`: email subscriptions for the platform newsletter.

2. Columns
- Articles include a stable SEO slug, Arabic title, summary, body, category, author details, reading time, image URL, image caption, source reference, publication timestamp, and homepage/breaking/demo flags.
- Author and article creator references use the authenticated account when content is created.

3. Security
- Row Level Security is enabled on every new table.
- Public visitors can read published articles and authors, and can add newsletter subscriptions.
- Signed-in users can access drafts and manage editorial content.
- Storage uses a public `media` bucket for published images, while uploads and changes are limited to authenticated users in their own folder.
- Grants are limited to the roles and operations required by the website.

4. Important notes
- Demo articles are clearly marked with `is_demo` so the interface can label them as demonstration content rather than verified news.
- No real people, accounts, or passwords are created by this migration.
- The storage bucket accepts only common image types and enforces a five-megabyte upload limit.
*/

CREATE TABLE IF NOT EXISTS public.authors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL DEFAULT 'كاتب',
  bio text NOT NULL DEFAULT '',
  avatar_url text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  category text NOT NULL,
  author_name text NOT NULL,
  author_bio text NOT NULL DEFAULT '',
  image_url text NOT NULL,
  image_caption text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'مادة تحريرية تجريبية',
  reading_time integer NOT NULL DEFAULT 5 CHECK (reading_time > 0 AND reading_time < 120),
  published_at timestamptz NOT NULL DEFAULT now(),
  is_published boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  is_breaking boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.authors TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.authors TO authenticated;
GRANT SELECT ON public.articles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT INSERT ON public.newsletter_subscribers TO anon, authenticated;
GRANT SELECT, DELETE ON public.newsletter_subscribers TO authenticated;

DROP POLICY IF EXISTS "Public can read authors" ON public.authors;
CREATE POLICY "Public can read authors" ON public.authors FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Editors can add authors" ON public.authors;
CREATE POLICY "Editors can add authors" ON public.authors FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Editors can update authors" ON public.authors;
CREATE POLICY "Editors can update authors" ON public.authors FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Editors can delete authors" ON public.authors;
CREATE POLICY "Editors can delete authors" ON public.authors FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Visitors read published articles" ON public.articles;
CREATE POLICY "Visitors read published articles" ON public.articles FOR SELECT TO anon USING (is_published = true);
DROP POLICY IF EXISTS "Editors read all articles" ON public.articles;
CREATE POLICY "Editors read all articles" ON public.articles FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Editors can add articles" ON public.articles;
CREATE POLICY "Editors can add articles" ON public.articles FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());
DROP POLICY IF EXISTS "Editors can update articles" ON public.articles;
CREATE POLICY "Editors can update articles" ON public.articles FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Editors can delete articles" ON public.articles;
CREATE POLICY "Editors can delete articles" ON public.articles FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can join newsletter" ON public.newsletter_subscribers;
CREATE POLICY "Anyone can join newsletter" ON public.newsletter_subscribers FOR INSERT TO anon, authenticated WITH CHECK (length(trim(email)) >= 5 AND position('@' in email) > 1);
DROP POLICY IF EXISTS "Editors can read subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Editors can read subscribers" ON public.newsletter_subscribers FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Editors can update subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Editors can update subscribers" ON public.newsletter_subscribers FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Editors can delete subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Editors can delete subscribers" ON public.newsletter_subscribers FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

CREATE INDEX IF NOT EXISTS articles_published_at_idx ON public.articles (published_at DESC);
CREATE INDEX IF NOT EXISTS articles_category_idx ON public.articles (category);
CREATE INDEX IF NOT EXISTS articles_featured_idx ON public.articles (is_featured) WHERE is_published = true;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('media', 'media', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 5242880, allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public can view media" ON storage.objects;
CREATE POLICY "Public can view media" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'media');
DROP POLICY IF EXISTS "Editors can upload media" ON storage.objects;
CREATE POLICY "Editors can upload media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "Editors can update own media" ON storage.objects;
CREATE POLICY "Editors can update own media" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media' AND owner_id = auth.uid()::text) WITH CHECK (bucket_id = 'media' AND owner_id = auth.uid()::text);
DROP POLICY IF EXISTS "Editors can delete own media" ON storage.objects;
CREATE POLICY "Editors can delete own media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND owner_id = auth.uid()::text);

CREATE OR REPLACE FUNCTION public.set_articles_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS articles_updated_at ON public.articles;
CREATE TRIGGER articles_updated_at BEFORE UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.set_articles_updated_at();
REVOKE EXECUTE ON FUNCTION public.set_articles_updated_at() FROM PUBLIC, anon, authenticated;
