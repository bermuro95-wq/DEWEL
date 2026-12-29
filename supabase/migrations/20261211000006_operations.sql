-- DEWEL Phase 6: Appointments, follow-ups, referrals, notifications

CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  clinician_user_id UUID REFERENCES auth.users(id),
  facility_id UUID REFERENCES public.healthcare_facilities(id),
  scheduled_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested','scheduled','confirmed','completed','cancelled','no_show','rescheduled')),
  reason TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_appointments_participant ON public.appointments(participant_id);
CREATE INDEX IF NOT EXISTS idx_appointments_clinician ON public.appointments(clinician_user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_scheduled ON public.appointments(scheduled_at);

CREATE TABLE IF NOT EXISTS public.followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  assigned_to UUID REFERENCES auth.users(id),
  due_date DATE NOT NULL,
  followup_type TEXT NOT NULL DEFAULT 'biweekly'
    CHECK (followup_type IN ('biweekly','phone','in_person','other')),
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled','in_progress','completed','overdue','cancelled')),
  notes TEXT,
  completed_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.followup_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  followup_id UUID NOT NULL REFERENCES public.followups(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  responses JSONB NOT NULL DEFAULT '{}',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_by UUID REFERENCES auth.users(id),
  review_notes TEXT,
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  referring_clinician_id UUID NOT NULL REFERENCES auth.users(id),
  facility_id UUID REFERENCES public.healthcare_facilities(id),
  facility_name TEXT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'created'
    CHECK (status IN ('created','sent','acknowledged','scheduled','attended','completed','declined','cancelled')),
  referral_date DATE NOT NULL DEFAULT CURRENT_DATE,
  appointment_info TEXT,
  outcome TEXT,
  secure_token TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  participant_id UUID REFERENCES public.participants(id) ON DELETE SET NULL,
  channel TEXT NOT NULL DEFAULT 'in_app'
    CHECK (channel IN ('in_app','sms','email','whatsapp')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  is_essential BOOLEAN NOT NULL DEFAULT false,
  delivery_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (delivery_status IN ('pending','sent','failed','skipped_dev')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  sms_enabled BOOLEAN NOT NULL DEFAULT true,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  whatsapp_enabled BOOLEAN NOT NULL DEFAULT false,
  in_app_enabled BOOLEAN NOT NULL DEFAULT true,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en','am','om')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'all'
    CHECK (audience IN ('all','participants','staff','clinical')),
  published_by UUID REFERENCES auth.users(id),
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES auth.users(id),
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','completed')),
  reviewed_by UUID REFERENCES auth.users(id),
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followup_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;

-- Appointments: clinical staff or own participant
CREATE POLICY appt_clinical ON public.appointments FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY appt_participant ON public.appointments FOR SELECT TO authenticated
  USING (participant_id IN (SELECT id FROM public.participants WHERE user_id = auth.uid()));
CREATE POLICY appt_participant_insert ON public.appointments FOR INSERT TO authenticated
  WITH CHECK (participant_id IN (SELECT id FROM public.participants WHERE user_id = auth.uid()));

CREATE POLICY followup_clinical ON public.followups FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY followup_participant ON public.followups FOR SELECT TO authenticated
  USING (participant_id IN (SELECT id FROM public.participants WHERE user_id = auth.uid()));

CREATE POLICY followup_sub_clinical ON public.followup_submissions FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY followup_sub_participant ON public.followup_submissions FOR ALL TO authenticated
  USING (participant_id IN (SELECT id FROM public.participants WHERE user_id = auth.uid()));

CREATE POLICY referral_clinical ON public.referrals FOR ALL TO authenticated
  USING (public.is_assigned_clinician(auth.uid(), participant_id));
CREATE POLICY referral_participant ON public.referrals FOR SELECT TO authenticated
  USING (participant_id IN (SELECT id FROM public.participants WHERE user_id = auth.uid()));

CREATE POLICY notif_own ON public.notifications FOR ALL TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY notif_pref_own ON public.notification_preferences FOR ALL TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY announcements_read ON public.announcements FOR SELECT TO authenticated
  USING (is_published = true OR public.is_clinical_staff(auth.uid()));
CREATE POLICY announcements_write ON public.announcements FOR ALL TO authenticated
  USING (public.is_clinical_staff(auth.uid()));

CREATE POLICY withdrawal_participant ON public.withdrawal_requests FOR ALL TO authenticated
  USING (
    participant_id IN (SELECT id FROM public.participants WHERE user_id = auth.uid())
    OR public.is_clinical_staff(auth.uid())
  );
