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
