-- DEWEL completion milestone: audit trail, staff approval support, document storage,
-- profile constraints, notification delivery metadata and workflow indexes.

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE','APPROVE','REJECT','UPLOAD','DOWNLOAD','SEND')),
  table_name text NOT NULL,
  record_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  request_id text,
  ip_address inet
);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON public.audit_logs(actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_table_record_idx ON public.audit_logs(table_name, record_id);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS audit_logs_admin_read ON public.audit_logs;
CREATE POLICY audit_logs_admin_read ON public.audit_logs FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','dewel_admin']));

-- Metadata-only audit events: do not copy clinical field values into the audit log.
CREATE OR REPLACE FUNCTION public.write_audit_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE rid text;
BEGIN
  IF TG_OP = 'DELETE' THEN rid := OLD.id::text; ELSE rid := NEW.id::text; END IF;
  INSERT INTO public.audit_logs(actor_user_id, action, table_name, record_id)
  VALUES (auth.uid(), TG_OP, TG_TABLE_NAME, rid);
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END; $$;

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['participants','staff_approvals','clinical_assessments','clinical_notes','medical_documents','health_status_history','appointments','followups','referrals'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS audit_%I ON public.%I', t, t);
    EXECUTE format('CREATE TRIGGER audit_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.write_audit_event()', t, t);
  END LOOP;
END $$;

-- Staff can update only safe profile fields; privileged fields remain admin-managed.
DROP POLICY IF EXISTS "Profiles update own" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY profiles_read_own_or_admin ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_any_role(ARRAY['super_admin','dewel_admin']));
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Keep participant self-service edits within identity/contact fields. Status, DEWEL ID,
-- approval and clinical fields remain protected by trigger.
CREATE OR REPLACE FUNCTION public.guard_participant_self_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() = OLD.user_id AND NOT public.has_any_role(ARRAY['super_admin','dewel_admin']) THEN
    IF NEW.registration_status IS DISTINCT FROM OLD.registration_status
      OR NEW.dewel_id IS DISTINCT FROM OLD.dewel_id
      OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
      OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
      OR NEW.current_health_status IS DISTINCT FROM OLD.current_health_status
      OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Participants cannot change approval or clinical fields';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS guard_participant_self_update ON public.participants;
CREATE TRIGGER guard_participant_self_update BEFORE UPDATE ON public.participants
FOR EACH ROW EXECUTE FUNCTION public.guard_participant_self_update();

-- Private storage bucket; files are accessed only through authenticated policies/signed URLs.
INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
VALUES ('dewel-medical-documents','dewel-medical-documents',false,10485760,ARRAY['application/pdf','image/jpeg','image/png'])
ON CONFLICT (id) DO UPDATE SET public=false, file_size_limit=10485760,
  allowed_mime_types=ARRAY['application/pdf','image/jpeg','image/png'];
DROP POLICY IF EXISTS dewel_medical_storage_read ON storage.objects;
CREATE POLICY dewel_medical_storage_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='dewel-medical-documents' AND (
  public.has_any_role(ARRAY['clinical_coordinator','doctor','nurse'])
  OR (storage.foldername(name))[1] IN (SELECT id::text FROM public.participants WHERE user_id=auth.uid())
));
DROP POLICY IF EXISTS dewel_medical_storage_insert ON storage.objects;
CREATE POLICY dewel_medical_storage_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='dewel-medical-documents' AND public.has_any_role(ARRAY['clinical_coordinator','doctor','nurse']));
DROP POLICY IF EXISTS dewel_medical_storage_delete ON storage.objects;
CREATE POLICY dewel_medical_storage_delete ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='dewel-medical-documents' AND public.has_any_role(ARRAY['clinical_coordinator','doctor']));

-- Message delivery attempts are separate from in-app notifications; no false sent state.
CREATE TABLE IF NOT EXISTS public.notification_delivery_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 notification_id uuid REFERENCES public.notifications(id) ON DELETE CASCADE,
 channel text NOT NULL CHECK(channel IN ('sms','email','whatsapp')),
 provider text NOT NULL,
 provider_message_id text,
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sent','delivered','failed','skipped')),
 error_code text,
 attempted_at timestamptz NOT NULL DEFAULT now(),
 confirmed_at timestamptz
);
ALTER TABLE public.notification_delivery_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY notification_delivery_admin_read ON public.notification_delivery_attempts FOR SELECT TO authenticated
 USING (public.has_any_role(ARRAY['super_admin','dewel_admin']));
CREATE INDEX IF NOT EXISTS followups_due_status_idx ON public.followups(due_date,status);
CREATE INDEX IF NOT EXISTS referrals_status_date_idx ON public.referrals(status,referral_date DESC);

-- Tighten clinician scope: only active assignments, or the Clinical Coordinator role.
CREATE OR REPLACE FUNCTION public.is_assigned_clinician(uid UUID, pid UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.clinician_assignments ca
    WHERE ca.clinician_user_id=uid AND ca.participant_id=pid AND ca.is_active=true)
  OR public.has_any_role(ARRAY['clinical_coordinator']) AND uid=auth.uid();
$$;

-- Participants may read storage objects only when the matching document is explicitly approved.
DROP POLICY IF EXISTS dewel_medical_storage_read ON storage.objects;
CREATE POLICY dewel_medical_storage_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='dewel-medical-documents' AND (
  EXISTS (SELECT 1 FROM public.medical_documents md WHERE md.storage_path=name
    AND public.is_assigned_clinician(auth.uid(), md.participant_id))
  OR EXISTS (SELECT 1 FROM public.medical_documents md JOIN public.participants p ON p.id=md.participant_id
    WHERE md.storage_path=name AND md.visibility='participant_visible' AND p.user_id=auth.uid())
));

CREATE TABLE IF NOT EXISTS public.screening_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
 recorded_by uuid NOT NULL REFERENCES auth.users(id),
 screening_type text NOT NULL,
 screening_date date NOT NULL DEFAULT CURRENT_DATE,
 participation_status text NOT NULL DEFAULT 'completed' CHECK(participation_status IN ('invited','scheduled','completed','declined')),
 notes text,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.screening_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY screening_records_clinical ON public.screening_records FOR ALL TO authenticated
 USING (public.is_assigned_clinician(auth.uid(),participant_id))
 WITH CHECK (public.is_assigned_clinician(auth.uid(),participant_id));
CREATE POLICY screening_records_participant_read ON public.screening_records FOR SELECT TO authenticated
 USING (participant_id IN (SELECT id FROM public.participants WHERE user_id=auth.uid()));
CREATE INDEX IF NOT EXISTS screening_records_date_idx ON public.screening_records(screening_date DESC);
DROP TRIGGER IF EXISTS audit_screening_records ON public.screening_records;
CREATE TRIGGER audit_screening_records AFTER INSERT OR UPDATE OR DELETE ON public.screening_records
FOR EACH ROW EXECUTE FUNCTION public.write_audit_event();
CREATE OR REPLACE FUNCTION public.guard_profile_self_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid()=OLD.id AND NOT public.has_any_role(ARRAY['super_admin','dewel_admin']) THEN
   IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN RAISE EXCEPTION 'Only administrators can change account activation'; END IF;
 END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS guard_profile_self_update ON public.profiles;
CREATE TRIGGER guard_profile_self_update BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_self_update();
DROP POLICY IF EXISTS dewel_medical_storage_insert ON storage.objects;
CREATE POLICY dewel_medical_storage_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='dewel-medical-documents' AND (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
 AND public.is_assigned_clinician(auth.uid(), ((storage.foldername(name))[1])::uuid));
DROP POLICY IF EXISTS dewel_medical_storage_delete ON storage.objects;
CREATE POLICY dewel_medical_storage_delete ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='dewel-medical-documents' AND public.is_assigned_clinician(auth.uid(), ((storage.foldername(name))[1])::uuid)
 AND public.has_any_role(ARRAY['clinical_coordinator','doctor']));

DROP POLICY IF EXISTS notifications_admin_manage ON public.notifications;
CREATE POLICY notifications_admin_manage ON public.notifications FOR ALL TO authenticated
 USING (public.has_any_role(ARRAY['super_admin','dewel_admin','clinical_coordinator']))
 WITH CHECK (public.has_any_role(ARRAY['super_admin','dewel_admin','clinical_coordinator']));
DROP POLICY IF EXISTS notification_delivery_admin_insert ON public.notification_delivery_attempts;
CREATE POLICY notification_delivery_admin_insert ON public.notification_delivery_attempts FOR INSERT TO authenticated
 WITH CHECK (public.has_any_role(ARRAY['super_admin','dewel_admin','clinical_coordinator']));

-- Atomic staff approval: the request state and requested role grant commit together.
CREATE OR REPLACE FUNCTION public.review_staff_approval(p_approval_id uuid, p_decision text, p_notes text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE req public.staff_approvals%ROWTYPE; role_uuid uuid;
BEGIN
 IF NOT public.has_any_role(ARRAY['super_admin','dewel_admin']) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF p_decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 SELECT * INTO req FROM public.staff_approvals WHERE id=p_approval_id AND status='pending' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Staff request is not pending'; END IF;
 IF p_decision='approved' THEN
   SELECT id INTO role_uuid FROM public.roles WHERE code=req.requested_role_code;
   IF role_uuid IS NULL THEN RAISE EXCEPTION 'Requested role does not exist'; END IF;
   INSERT INTO public.user_roles(user_id,role_id) VALUES(req.user_id,role_uuid) ON CONFLICT(user_id,role_id) DO NOTHING;
   UPDATE public.profiles SET is_active=true WHERE id=req.user_id;
 END IF;
 UPDATE public.staff_approvals SET status=p_decision, notes=left(coalesce(p_notes,''),1000), reviewed_by=auth.uid(), reviewed_at=now() WHERE id=p_approval_id;
 RETURN jsonb_build_object('success',true,'decision',p_decision);
END; $$;
REVOKE ALL ON FUNCTION public.review_staff_approval(uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_staff_approval(uuid,text,text) TO authenticated;
