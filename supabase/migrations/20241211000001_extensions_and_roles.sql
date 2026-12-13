-- =============================================================================
-- DEWEL Digital Health Management System
-- Migration: 20241211000001_extensions_and_roles
-- Purpose: Extensions, profiles, roles, user_roles, staff_approvals
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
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

-- -----------------------------------------------------------------------------
-- roles (lookup)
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

-- Seed standard roles
INSERT INTO public.roles (code, name, description) VALUES
  ('super_admin', 'Super Administrator', 'System administration, staff approval, facilities. Does not grant automatic clinical record access.'),
  ('dewel_admin', 'DEWEL Administrator', 'Registrations, enrolment, announcements, authorised reports.'),
  ('clinical_coordinator', 'Clinical Coordinator', 'Clinical workflow, assignments, status process control.'),
  ('doctor', 'Doctor / Clinician', 'Assigned participants, assessments, notes, referrals.'),
  ('nurse', 'Nurse', 'Authorised histories, measurements, follow-up support.'),
  ('programme_coordinator', 'Programme Coordinator', 'Aggregated statistics and performance indicators.'),
  ('participant', 'Participant', 'Own profile, approved records, appointments, notifications.'),
  ('partner_facility', 'Partner Facility User', 'Conditional; referral-scoped access only when arrangements approved.')
ON CONFLICT (code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- user_roles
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
-- staff_approvals (pending staff account activation)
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
-- updated_at trigger helper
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

-- -----------------------------------------------------------------------------
-- Auto-create profile on signup
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.email,
    NEW.phone
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_approvals ENABLE ROW LEVEL SECURITY;

-- Helper: does the current user have a given role code?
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

-- profiles policies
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

-- roles: readable by authenticated users
CREATE POLICY "Authenticated users can read roles"
  ON public.roles FOR SELECT
  TO authenticated
  USING (true);

-- user_roles: users see own; admins manage
CREATE POLICY "Users can read own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage user_roles"
  ON public.user_roles FOR ALL
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin']))
  WITH CHECK (public.has_any_role(ARRAY['super_admin', 'dewel_admin']));

-- staff_approvals: admins only
CREATE POLICY "Admins manage staff_approvals"
  ON public.staff_approvals FOR ALL
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin']))
  WITH CHECK (public.has_any_role(ARRAY['super_admin', 'dewel_admin']));

CREATE POLICY "Users can read own staff_approval"
  ON public.staff_approvals FOR SELECT
  USING (auth.uid() = user_id);
