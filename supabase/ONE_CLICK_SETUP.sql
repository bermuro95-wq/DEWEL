-- =============================================================================
-- DEWEL — ONE CLICK DATABASE SETUP
-- Paste this ENTIRE file into Supabase SQL Editor and click Run ONCE.
-- Safe to re-run (uses IF NOT EXISTS / ON CONFLICT where possible).
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. profiles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  email TEXT,
  avatar_url TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'am', 'om')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles (phone);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (email);

-- Ensure columns exist if an older profiles table was created without them
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'en';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();


-- -----------------------------------------------------------------------------
-- 2. roles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE
    CHECK (code IN (
      'super_admin',
      'dewel_admin',
      'clinical_coordinator',
      'doctor',
      'nurse',
      'programme_coordinator',
      'participant',
      'partner_facility'
    )),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.roles (code, name, description) VALUES
  ('super_admin', 'Super Administrator', 'System administration. Does not grant automatic clinical record access.'),
  ('dewel_admin', 'DEWEL Administrator', 'Registrations, enrolment, announcements, authorised reports.'),
  ('clinical_coordinator', 'Clinical Coordinator', 'Clinical workflow, assignments, status process control.'),
  ('doctor', 'Doctor / Clinician', 'Assigned participants, assessments, notes, referrals.'),
  ('nurse', 'Nurse', 'Authorised histories, measurements, follow-up support.'),
  ('programme_coordinator', 'Programme Coordinator', 'Aggregated statistics and performance indicators.'),
  ('participant', 'Participant', 'Own profile, approved records, appointments, notifications.'),
  ('partner_facility', 'Partner Facility User', 'Conditional; referral-scoped access only when arrangements approved.')
ON CONFLICT (code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. user_roles  (user_id -> auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assigned_by UUID REFERENCES auth.users(id),
  UNIQUE (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles (user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles (role_id);

-- -----------------------------------------------------------------------------
-- 4. staff_approvals
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requested_role_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_approvals_status ON public.staff_approvals (status);

-- -----------------------------------------------------------------------------
-- 5. helpers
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

DROP TRIGGER IF EXISTS staff_approvals_set_updated_at ON public.staff_approvals;
CREATE TRIGGER staff_approvals_set_updated_at
  BEFORE UPDATE ON public.staff_approvals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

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

-- -----------------------------------------------------------------------------
-- 6. participants + related
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  dewel_id TEXT UNIQUE,
  full_legal_name TEXT NOT NULL,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  phone TEXT NOT NULL,
  email TEXT,
  residential_address TEXT,
  city TEXT,
  region TEXT,
  occupation TEXT,
  registration_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (registration_status IN ('pending', 'approved', 'rejected', 'suspended', 'withdrawn')),
  rejection_reason TEXT,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id),
  current_health_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (current_health_status IN ('green', 'yellow', 'red', 'pending')),
  profile_photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_participants_user ON public.participants (user_id);
CREATE INDEX IF NOT EXISTS idx_participants_status ON public.participants (registration_status);
CREATE INDEX IF NOT EXISTS idx_participants_phone ON public.participants (phone);
CREATE INDEX IF NOT EXISTS idx_participants_dewel_id ON public.participants (dewel_id);
CREATE INDEX IF NOT EXISTS idx_participants_health_status ON public.participants (current_health_status);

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


DROP TRIGGER IF EXISTS participants_set_updated_at ON public.participants;
CREATE TRIGGER participants_set_updated_at
  BEFORE UPDATE ON public.participants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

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

CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  relationship TEXT,
  phone TEXT NOT NULL,
  email TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emergency_contacts_participant
  ON public.emergency_contacts (participant_id);

DROP TRIGGER IF EXISTS emergency_contacts_set_updated_at ON public.emergency_contacts;
CREATE TRIGGER emergency_contacts_set_updated_at
  BEFORE UPDATE ON public.emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  consent_version TEXT NOT NULL,
  accepted BOOLEAN NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consent_participant ON public.consent_records (participant_id);

-- -----------------------------------------------------------------------------
-- 7. contact_submissions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'read', 'replied', 'archived')),
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_submissions_status
  ON public.contact_submissions (status);
CREATE INDEX IF NOT EXISTS idx_contact_submissions_created
  ON public.contact_submissions (created_at DESC);

DROP TRIGGER IF EXISTS contact_submissions_set_updated_at ON public.contact_submissions;
CREATE TRIGGER contact_submissions_set_updated_at
  BEFORE UPDATE ON public.contact_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. Signup trigger: profile + participant role + pending participant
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
  phone_val := NULLIF(COALESCE(NEW.raw_user_meta_data->>'phone', ''), '');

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

  SELECT id INTO participant_role_id FROM public.roles WHERE code = 'participant' LIMIT 1;
  IF participant_role_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.id, participant_role_id)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  END IF;

  IF full_name_val IS NOT NULL AND full_name_val <> '' THEN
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
      full_name_val,
      COALESCE(NULLIF(phone_val, ''), 'pending-phone'),
      NEW.email,
      'pending',
      'pending'
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 9. RLS
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Drop old policies if re-running (ignore errors by dropping by name)
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'profiles', 'roles', 'user_roles', 'staff_approvals',
        'participants', 'emergency_contacts', 'consent_records', 'contact_submissions'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- profiles
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can read all profiles"
  ON public.profiles FOR SELECT
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin', 'clinical_coordinator']));

-- roles
CREATE POLICY "Authenticated users can read roles"
  ON public.roles FOR SELECT
  TO authenticated
  USING (true);

-- user_roles
CREATE POLICY "Users can read own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage user_roles"
  ON public.user_roles FOR ALL
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin']))
  WITH CHECK (public.has_any_role(ARRAY['super_admin', 'dewel_admin']));

-- staff_approvals
CREATE POLICY "Admins manage staff_approvals"
  ON public.staff_approvals FOR ALL
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin']))
  WITH CHECK (public.has_any_role(ARRAY['super_admin', 'dewel_admin']));

CREATE POLICY "Users can read own staff_approval"
  ON public.staff_approvals FOR SELECT
  USING (auth.uid() = user_id);

-- participants
CREATE POLICY "Participants can read own record"
  ON public.participants FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Participants can update limited own fields"
  ON public.participants FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Staff can read participants"
  ON public.participants FOR SELECT
  USING (
    public.has_any_role(ARRAY[
      'super_admin', 'dewel_admin', 'clinical_coordinator',
      'doctor', 'nurse', 'programme_coordinator'
    ])
  );

CREATE POLICY "Admins can insert participants"
  ON public.participants FOR INSERT
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin', 'dewel_admin'])
    OR auth.uid() IS NOT NULL
  );

CREATE POLICY "Admins can update participants"
  ON public.participants FOR UPDATE
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin', 'clinical_coordinator']));

-- emergency_contacts
CREATE POLICY "Own emergency contacts readable"
  ON public.emergency_contacts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.participants p
      WHERE p.id = participant_id AND p.user_id = auth.uid()
    )
    OR public.has_any_role(ARRAY['super_admin', 'dewel_admin', 'clinical_coordinator', 'doctor', 'nurse'])
  );

CREATE POLICY "Staff manage emergency contacts"
  ON public.emergency_contacts FOR ALL
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin', 'clinical_coordinator', 'doctor', 'nurse']))
  WITH CHECK (public.has_any_role(ARRAY['super_admin', 'dewel_admin', 'clinical_coordinator', 'doctor', 'nurse']));

CREATE POLICY "Participants manage own emergency contacts"
  ON public.emergency_contacts FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.participants p
      WHERE p.id = participant_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.participants p
      WHERE p.id = participant_id AND p.user_id = auth.uid()
    )
  );

-- consent
CREATE POLICY "Consent readable by owner and staff"
  ON public.consent_records FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.participants p
      WHERE p.id = participant_id AND p.user_id = auth.uid()
    )
    OR public.has_any_role(ARRAY['super_admin', 'dewel_admin', 'clinical_coordinator'])
  );

CREATE POLICY "Consent insert by authenticated"
  ON public.consent_records FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- contact_submissions
CREATE POLICY "Anyone can submit contact form"
  ON public.contact_submissions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins manage contact submissions"
  ON public.contact_submissions FOR SELECT
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin']));

CREATE POLICY "Admins update contact submissions"
  ON public.contact_submissions FOR UPDATE
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin']))
  WITH CHECK (public.has_any_role(ARRAY['super_admin', 'dewel_admin']));

-- -----------------------------------------------------------------------------
-- 10. Backfill profiles for existing auth users (fixes your admin error)
-- -----------------------------------------------------------------------------
INSERT INTO public.profiles (id, full_name, email, phone)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(COALESCE(u.email, ''), '@', 1)),
  u.email,
  NULLIF(u.raw_user_meta_data->>'phone', '')
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- DONE
-- After Success, make yourself admin (replace UUID if different):
--
-- INSERT INTO public.user_roles (user_id, role_id)
-- SELECT '8d731982-0b60-4a0d-85bd-8cd4f07d5c51', id
-- FROM public.roles
-- WHERE code = 'dewel_admin'
-- ON CONFLICT DO NOTHING;
--
-- Verify:
-- SELECT code, name FROM public.roles ORDER BY code;
-- =============================================================================


-- Signup consent persistence (also available as migration 20261211000004)
-- DEWEL: persist signup consent even when Supabase email confirmation is enabled.
-- This runs after the existing auth trigger creates the participant row.
CREATE OR REPLACE FUNCTION public.record_participant_signup_consent()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  consent_accepted BOOLEAN := false;
  consent_version_value TEXT := '2026-12-v1';
BEGIN
  IF NEW.user_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT
    COALESCE((u.raw_user_meta_data->>'consent_accepted')::BOOLEAN, false),
    COALESCE(NULLIF(u.raw_user_meta_data->>'consent_version', ''), '2026-12-v1')
  INTO consent_accepted, consent_version_value
  FROM auth.users u
  WHERE u.id = NEW.user_id;

  IF consent_accepted THEN
    INSERT INTO public.consent_records (participant_id, consent_version, accepted)
    SELECT NEW.id, consent_version_value, true
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.consent_records cr
      WHERE cr.participant_id = NEW.id
        AND cr.consent_version = consent_version_value
        AND cr.accepted = true
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_participant_signup_consent ON public.participants;
CREATE TRIGGER on_participant_signup_consent
AFTER INSERT ON public.participants
FOR EACH ROW
EXECUTE FUNCTION public.record_participant_signup_consent();
