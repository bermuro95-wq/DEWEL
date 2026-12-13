-- DEWEL Phase 5: Clinical core
-- Manual health status only — no invented clinical criteria

-- Healthcare facilities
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Clinician assignments (who can see which participant)
CREATE TABLE IF NOT EXISTS public.clinician_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  clinician_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (participant_id, clinician_user_id)
);

CREATE INDEX IF NOT EXISTS idx_clinician_assignments_clinician
  ON public.clinician_assignments(clinician_user_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_clinician_assignments_participant
  ON public.clinician_assignments(participant_id) WHERE is_active = true;

-- Clinical assessments
CREATE TABLE IF NOT EXISTS public.clinical_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  clinician_user_id UUID NOT NULL REFERENCES auth.users(id),
  assessment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  assessment_type TEXT,
  findings TEXT,
  recommendations TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Clinical measurements
CREATE TABLE IF NOT EXISTS public.clinical_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  recorded_by UUID NOT NULL REFERENCES auth.users(id),
  measured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  blood_pressure_systolic INTEGER,
  blood_pressure_diastolic INTEGER,
  blood_glucose NUMERIC(8,2),
  height_cm NUMERIC(6,2),
  weight_kg NUMERIC(6,2),
  bmi NUMERIC(5,2),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Clinical notes (visibility levels)
CREATE TABLE IF NOT EXISTS public.clinical_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL REFERENCES auth.users(id),
  visibility TEXT NOT NULL DEFAULT 'clinical_team'
    CHECK (visibility IN ('internal', 'clinical_team', 'participant_visible')),
  note_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Health status history (manual assignment only)
CREATE TABLE IF NOT EXISTS public.health_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('green', 'yellow', 'red', 'pending')),
  reason TEXT NOT NULL,
  assigned_by UUID NOT NULL REFERENCES auth.users(id),
  is_current BOOLEAN NOT NULL DEFAULT true,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  previous_status_id UUID REFERENCES public.health_status_history(id)
);

CREATE INDEX IF NOT EXISTS idx_health_status_current
  ON public.health_status_history(participant_id) WHERE is_current = true;

-- Medical documents metadata (files in Supabase Storage)
CREATE TABLE IF NOT EXISTS public.medical_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id),
  document_type TEXT,
  title TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_name TEXT,
  mime_type TEXT,
  file_size_bytes INTEGER,
  visibility TEXT NOT NULL DEFAULT 'clinical_team'
    CHECK (visibility IN ('clinical_team', 'participant_visible')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Medical history summary fields (structured)
CREATE TABLE IF NOT EXISTS public.medical_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  recorded_by UUID NOT NULL REFERENCES auth.users(id),
  previous_illnesses TEXT,
  previous_surgeries TEXT,
  allergies TEXT,
  current_medications TEXT,
  family_history TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS helpers: is clinical staff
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
      AND r.code IN ('super_admin', 'dewel_admin', 'clinical_coordinator', 'doctor', 'nurse')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_clinician(uid UUID, pid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.clinician_assignments
    WHERE clinician_user_id = uid AND participant_id = pid AND is_active = true
  )
  OR public.is_clinical_staff(uid); -- coordinators/admins may need broader access; tighten later if required
$$;

ALTER TABLE public.healthcare_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinician_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_histories ENABLE ROW LEVEL SECURITY;

-- Facilities: authenticated read; admin write
CREATE POLICY facilities_read ON public.healthcare_facilities FOR SELECT TO authenticated USING (true);
CREATE POLICY facilities_admin ON public.healthcare_facilities FOR ALL TO authenticated
  USING (public.is_clinical_staff(auth.uid()));

-- Assignments
CREATE POLICY assignments_select ON public.clinician_assignments FOR SELECT TO authenticated
  USING (clinician_user_id = auth.uid() OR public.is_clinical_staff(auth.uid()));
CREATE POLICY assignments_write ON public.clinician_assignments FOR ALL TO authenticated
  USING (public.is_clinical_staff(auth.uid()));

-- Assessments / measurements / notes / status / docs / history: clinical staff or assigned
CREATE POLICY assessments_access ON public.clinical_assessments FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY measurements_access ON public.clinical_measurements FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY notes_access ON public.clinical_notes FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY status_access ON public.health_status_history FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY docs_access ON public.medical_documents FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY history_access ON public.medical_histories FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));

-- Participants can read their own current status and participant_visible notes/docs
CREATE POLICY status_participant_read ON public.health_status_history FOR SELECT TO authenticated
  USING (
    is_current = true AND participant_id IN (
      SELECT id FROM public.participants WHERE user_id = auth.uid()
    )
  );
CREATE POLICY notes_participant_read ON public.clinical_notes FOR SELECT TO authenticated
  USING (
    visibility = 'participant_visible' AND participant_id IN (
      SELECT id FROM public.participants WHERE user_id = auth.uid()
    )
  );
CREATE POLICY docs_participant_read ON public.medical_documents FOR SELECT TO authenticated
  USING (
    visibility = 'participant_visible' AND participant_id IN (
      SELECT id FROM public.participants WHERE user_id = auth.uid()
    )
  );
