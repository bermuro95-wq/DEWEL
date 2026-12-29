-- =============================================================================
-- DEWEL Digital Health Management System
-- Migration: 20241211000003_registration_and_contact
-- Purpose:
--   - Auto-assign participant role on signup
--   - Create pending participant row from signup metadata when possible
--   - contact_submissions for public contact form
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Enhanced handle_new_user: profile + participant role + optional participant row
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
  phone_val := COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone, NULL);

  -- Profile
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

  -- Pending participant record (requires at least a name and phone for NOT NULL phone)
  -- Phone is NOT NULL on participants; use placeholder only if missing so row can be created.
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

-- Ensure trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- contact_submissions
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

ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Anyone (including anon) can insert a contact message
CREATE POLICY "Anyone can submit contact form"
  ON public.contact_submissions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only admins can read / update contact submissions
CREATE POLICY "Admins manage contact submissions"
  ON public.contact_submissions FOR SELECT
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin']));

CREATE POLICY "Admins update contact submissions"
  ON public.contact_submissions FOR UPDATE
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin']))
  WITH CHECK (public.has_any_role(ARRAY['super_admin', 'dewel_admin']));

-- -----------------------------------------------------------------------------
-- Allow authenticated users to insert their own consent + emergency contacts
-- (policies may already exist; use DROP IF EXISTS pattern carefully)
-- -----------------------------------------------------------------------------
-- Participants may update their own pending profile fields (already covered)

COMMENT ON TABLE public.contact_submissions IS 'Public website contact form submissions';
