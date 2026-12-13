-- =============================================================================
-- DEWEL Digital Health Management System
-- Migration: 20241211000002_participants
-- Purpose: participants, emergency contacts, consent, DEWEL ID generation
-- =============================================================================

-- -----------------------------------------------------------------------------
-- participants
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

DROP TRIGGER IF EXISTS participants_set_updated_at ON public.participants;
CREATE TRIGGER participants_set_updated_at
  BEFORE UPDATE ON public.participants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- DEWEL ID generator: DEWEL-YYYY-XXXXXX (sequential-ish random suffix)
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
-- emergency_contacts
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- consent_records
-- -----------------------------------------------------------------------------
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
-- RLS
-- -----------------------------------------------------------------------------
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;

-- Participants: own record (when linked to user)
CREATE POLICY "Participants can read own record"
  ON public.participants FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Participants can update limited own fields"
  ON public.participants FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Admins / clinical staff can read participants (clinical assignment filtering is application-level + future policies)
CREATE POLICY "Staff can read participants"
  ON public.participants FOR SELECT
  USING (
    public.has_any_role(ARRAY[
      'super_admin',
      'dewel_admin',
      'clinical_coordinator',
      'doctor',
      'nurse',
      'programme_coordinator'
    ])
  );

CREATE POLICY "Admins can insert participants"
  ON public.participants FOR INSERT
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin', 'dewel_admin'])
    OR auth.uid() IS NOT NULL  -- self-registration path
  );

CREATE POLICY "Admins can update participants"
  ON public.participants FOR UPDATE
  USING (public.has_any_role(ARRAY['super_admin', 'dewel_admin', 'clinical_coordinator']));

-- Emergency contacts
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

-- Consent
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
