-- =============================================================================
-- DEWEL REPAIR: Authentication, has_any_role, triggers, role assignments
-- Safe to re-run. Does NOT drop tables or user data.
-- Run this entire script once in Supabase SQL Editor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Fix has_role / has_any_role (resolve 42P13 parameter-name conflict)
--    Drop by signature first, then recreate with consistent names.
-- -----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.has_any_role(text[]);
DROP FUNCTION IF EXISTS public.has_role(text);

CREATE OR REPLACE FUNCTION public.has_role(role_code TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = auth.uid()
      AND r.code = role_code
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(role_codes TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = auth.uid()
      AND r.code = ANY(role_codes)
  );
$$;

REVOKE ALL ON FUNCTION public.has_role(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_any_role(TEXT[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_any_role(TEXT[]) TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Ensure core tables exist (idempotent minimal definitions)
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  email TEXT,
  avatar_url TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.roles (code, name, description) VALUES
  ('super_admin', 'Super Administrator', 'System administration. No automatic clinical record access.'),
  ('dewel_admin', 'DEWEL Administrator', 'Registrations, enrolment, announcements, authorised reports.'),
  ('clinical_coordinator', 'Clinical Coordinator', 'Clinical workflow, assignments, status process control.'),
  ('doctor', 'Doctor / Clinician', 'Assigned participants, assessments, notes, referrals.'),
  ('nurse', 'Nurse', 'Authorised histories, measurements, follow-up support.'),
  ('programme_coordinator', 'Programme Coordinator', 'Aggregated statistics and performance indicators.'),
  ('participant', 'Participant', 'Own profile, approved records, appointments, notifications.'),
  ('partner_facility', 'Partner Facility User', 'Referral-scoped access only when arrangements approved.')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS public.staff_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requested_role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id),
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

-- -----------------------------------------------------------------------------
-- 3. updated_at helper
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Resilient handle_new_user trigger
--    Fixes "Database error saving new user" by avoiding hard failures
--    when optional participant columns/tables differ.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  participant_role_id UUID;
  full_name_val TEXT;
  phone_val TEXT;
BEGIN
  full_name_val := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    ''
  );
  phone_val := NULLIF(COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone, ''), '');

  -- Always create / update profile
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    NULLIF(full_name_val, ''),
    NEW.email,
    phone_val
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    updated_at = now();

  -- Assign participant role
  SELECT id INTO participant_role_id FROM public.roles WHERE code = 'participant' LIMIT 1;
  IF participant_role_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.id, participant_role_id)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  END IF;

  -- Create pending participant row if table exists and has expected columns
  BEGIN
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'participants'
    ) THEN
      INSERT INTO public.participants (
        user_id,
        full_legal_name,
        phone,
        email,
        registration_status,
        current_health_status
      )
      VALUES (
        NEW.id,
        COALESCE(NULLIF(full_name_val, ''), 'Pending name'),
        COALESCE(phone_val, 'pending-phone'),
        NEW.email,
        'pending',
        'pending'
      )
      ON CONFLICT (user_id) DO NOTHING;
    END IF;
  EXCEPTION
    WHEN undefined_column THEN
      -- Fallback minimal insert if schema differs
      BEGIN
        INSERT INTO public.participants (user_id, registration_status)
        VALUES (NEW.id, 'pending')
        ON CONFLICT (user_id) DO NOTHING;
      EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'DEWEL handle_new_user: could not create participant row: %', SQLERRM;
      END;
    WHEN OTHERS THEN
      RAISE WARNING 'DEWEL handle_new_user: participant insert skipped: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. Ensure RLS is on (do not disable)
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_approvals ENABLE ROW LEVEL SECURITY;

-- Minimal policies if missing (CREATE POLICY fails if exists — use DO block)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Users can read own profile'
  ) THEN
    CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Users can update own profile'
  ) THEN
    CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_roles' AND policyname = 'Users can read own roles'
  ) THEN
    CREATE POLICY "Users can read own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'roles' AND policyname = 'Authenticated users can read roles'
  ) THEN
    CREATE POLICY "Authenticated users can read roles" ON public.roles FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 6. Assign roles to the three required accounts (idempotent)
--    Accounts must already exist in Authentication → Users.
-- -----------------------------------------------------------------------------
-- super_admin: bermuro95@gmail.com
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('bermuro95@gmail.com')
  AND r.code = 'super_admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

-- dewel_admin: jossyabebe92@gmail.com
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('jossyabebe92@gmail.com')
  AND r.code = 'dewel_admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

-- participant: btlhmfikadu@gmail.com
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('btlhmfikadu@gmail.com')
  AND r.code = 'participant'
ON CONFLICT (user_id, role_id) DO NOTHING;

-- Also ensure profiles exist for any auth.users missing a profile
INSERT INTO public.profiles (id, email, full_name)
SELECT u.id, u.email, COALESCE(u.raw_user_meta_data->>'full_name', u.email)
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Re-run role inserts after backfilling profiles
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('bermuro95@gmail.com') AND r.code = 'super_admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('jossyabebe92@gmail.com') AND r.code = 'dewel_admin'
ON CONFLICT (user_id, role_id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
CROSS JOIN public.roles r
WHERE lower(p.email) = lower('btlhmfikadu@gmail.com') AND r.code = 'participant'
ON CONFLICT (user_id, role_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 7. Verification queries (read-only)
-- -----------------------------------------------------------------------------
SELECT 'has_any_role exists' AS check_item,
  EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'has_any_role'
  ) AS ok;

SELECT 'roles seeded' AS check_item, count(*) AS role_count FROM public.roles;

SELECT u.email, r.code AS role_code
FROM auth.users u
JOIN public.profiles p ON p.id = u.id
LEFT JOIN public.user_roles ur ON ur.user_id = p.id
LEFT JOIN public.roles r ON r.id = ur.role_id
WHERE lower(u.email) IN (
  lower('bermuro95@gmail.com'),
  lower('jossyabebe92@gmail.com'),
  lower('btlhmfikadu@gmail.com')
)
ORDER BY u.email, r.code;

-- =============================================================================
-- END OF REPAIR SCRIPT
-- =============================================================================
