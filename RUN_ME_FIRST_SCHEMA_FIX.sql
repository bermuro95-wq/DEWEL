-- =============================================================================
-- DEWEL — FIX ALL MISSING COLUMNS / TABLES / RLS
-- Run entire file once in Supabase SQL Editor.
-- Fixes: full_legal_name missing, facilities, announcements, registration data
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- PARTICIPANTS: ensure table + every column the app expects
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  dewel_id TEXT UNIQUE,
  full_legal_name TEXT,
  date_of_birth DATE,
  gender TEXT,
  phone TEXT,
  email TEXT,
  residential_address TEXT,
  city TEXT,
  region TEXT,
  occupation TEXT,
  registration_status TEXT NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  approved_at TIMESTAMPTZ,
  approved_by UUID,
  current_health_status TEXT NOT NULL DEFAULT 'pending',
  profile_photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS dewel_id TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS full_legal_name TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS gender TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS residential_address TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS region TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS occupation TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS registration_status TEXT DEFAULT 'pending';
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS approved_by UUID;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS current_health_status TEXT DEFAULT 'pending';
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS profile_photo_url TEXT;
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Backfill full_legal_name from profiles when empty
UPDATE public.participants p
SET full_legal_name = COALESCE(NULLIF(p.full_legal_name, ''), pr.full_name, 'Unknown')
FROM public.profiles pr
WHERE p.user_id = pr.id
  AND (p.full_legal_name IS NULL OR p.full_legal_name = '');

-- -----------------------------------------------------------------------------
-- HEALTHCARE FACILITIES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.healthcare_facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  facility_type TEXT,
  address TEXT,
  city TEXT,
  region TEXT,
  phone TEXT,
  email TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_partner BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS facility_type TEXT;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS region TEXT;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS is_partner BOOLEAN DEFAULT false;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE public.healthcare_facilities ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- -----------------------------------------------------------------------------
-- ANNOUNCEMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS body TEXT;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS audience TEXT DEFAULT 'all';
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT false;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS published_by UUID;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS created_by UUID;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- -----------------------------------------------------------------------------
-- NEWS ARTICLES (public content)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.news_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT,
  body TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- CONTACT SUBMISSIONS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- Helper: admin or clinical staff
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_dewel_admin(uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = uid
      AND r.code IN ('super_admin', 'dewel_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_clinical_staff(uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = uid
      AND r.code IN (
        'super_admin', 'dewel_admin', 'clinical_coordinator',
        'doctor', 'nurse'
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- RLS + policies (admins can manage facilities & announcements)
-- -----------------------------------------------------------------------------
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.healthcare_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Drop restrictive old policies by name if present
DROP POLICY IF EXISTS facilities_read ON public.healthcare_facilities;
DROP POLICY IF EXISTS facilities_admin ON public.healthcare_facilities;
DROP POLICY IF EXISTS announcements_read ON public.announcements;
DROP POLICY IF EXISTS announcements_write ON public.announcements;

CREATE POLICY facilities_read ON public.healthcare_facilities
  FOR SELECT TO authenticated USING (true);

CREATE POLICY facilities_admin ON public.healthcare_facilities
  FOR ALL TO authenticated
  USING (public.is_dewel_admin(auth.uid()) OR public.is_clinical_staff(auth.uid()))
  WITH CHECK (public.is_dewel_admin(auth.uid()) OR public.is_clinical_staff(auth.uid()));

CREATE POLICY announcements_read ON public.announcements
  FOR SELECT TO authenticated
  USING (is_published = true OR public.is_dewel_admin(auth.uid()) OR public.is_clinical_staff(auth.uid()));

CREATE POLICY announcements_write ON public.announcements
  FOR ALL TO authenticated
  USING (public.is_dewel_admin(auth.uid()) OR public.is_clinical_staff(auth.uid()))
  WITH CHECK (public.is_dewel_admin(auth.uid()) OR public.is_clinical_staff(auth.uid()));

DROP POLICY IF EXISTS news_read ON public.news_articles;
DROP POLICY IF EXISTS news_write ON public.news_articles;
CREATE POLICY news_read ON public.news_articles
  FOR SELECT TO authenticated
  USING (is_published = true OR public.is_dewel_admin(auth.uid()));
CREATE POLICY news_write ON public.news_articles
  FOR ALL TO authenticated
  USING (public.is_dewel_admin(auth.uid()))
  WITH CHECK (public.is_dewel_admin(auth.uid()));

-- Participants: ensure staff can read + admins update (registration approval)
DROP POLICY IF EXISTS "Staff can read participants" ON public.participants;
DROP POLICY IF EXISTS "Admins can update participants" ON public.participants;
DROP POLICY IF EXISTS "Admins can insert participants" ON public.participants;
DROP POLICY IF EXISTS "Participants can read own record" ON public.participants;

CREATE POLICY "Participants can read own record" ON public.participants
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Staff can read participants" ON public.participants
  FOR SELECT USING (public.is_clinical_staff(auth.uid()) OR public.is_dewel_admin(auth.uid()));

CREATE POLICY "Admins can insert participants" ON public.participants
  FOR INSERT WITH CHECK (
    public.is_dewel_admin(auth.uid()) OR auth.uid() IS NOT NULL
  );

CREATE POLICY "Admins can update participants" ON public.participants
  FOR UPDATE USING (public.is_dewel_admin(auth.uid()) OR public.is_clinical_staff(auth.uid()));

-- Contact form insert for anon
DROP POLICY IF EXISTS "Anyone can submit contact form" ON public.contact_submissions;
CREATE POLICY "Anyone can submit contact form" ON public.contact_submissions
  FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Admins manage contact submissions" ON public.contact_submissions;
CREATE POLICY "Admins manage contact submissions" ON public.contact_submissions
  FOR SELECT USING (public.is_dewel_admin(auth.uid()));

-- -----------------------------------------------------------------------------
-- DEWEL ID function
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_dewel_id()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  year_part TEXT := to_char(now(), 'YYYY');
  candidate TEXT;
  attempts INT := 0;
BEGIN
  LOOP
    candidate := 'DEWEL-' || year_part || '-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.participants WHERE dewel_id = candidate);
    attempts := attempts + 1;
    IF attempts > 20 THEN
      RAISE EXCEPTION 'Could not generate unique DEWEL ID';
    END IF;
  END LOOP;
  RETURN candidate;
END;
$$;

-- -----------------------------------------------------------------------------
-- Verify
-- -----------------------------------------------------------------------------
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'participants'
ORDER BY ordinal_position;

SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('participants', 'healthcare_facilities', 'announcements', 'news_articles', 'contact_submissions')
ORDER BY 1;
