
-- DEWEL Migration 0025
-- Confidential baseline health assessments

create table if not exists public.baseline_assessments (
  id uuid primary key default gen_random_uuid(),

  participant_id uuid not null
    references public.participants(id) on delete cascade,

  medical_history text,
  family_history text,
  current_symptoms text,
  lifestyle text,
  mental_wellbeing text,

  clinical_plan text,

  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),

  created_at timestamptz not null default now(),

  constraint baseline_medical_history_length
    check (medical_history is null or length(medical_history) <= 5000),

  constraint baseline_family_history_length
    check (family_history is null or length(family_history) <= 5000),

  constraint baseline_symptoms_length
    check (current_symptoms is null or length(current_symptoms) <= 5000),

  constraint baseline_lifestyle_length
    check (lifestyle is null or length(lifestyle) <= 5000),

  constraint baseline_wellbeing_length
    check (mental_wellbeing is null or length(mental_wellbeing) <= 5000),

  constraint baseline_plan_length
    check (clinical_plan is null or length(clinical_plan) <= 5000)
);

alter table public.baseline_assessments
  enable row level security;

revoke all on public.baseline_assessments
  from anon, authenticated;

grant select on public.baseline_assessments
  to authenticated;

grant insert (
  participant_id,
  medical_history,
  family_history,
  current_symptoms,
  lifestyle,
  mental_wellbeing
)
on public.baseline_assessments to authenticated;

grant update (
  clinical_plan,
  reviewed_at,
  reviewed_by
)
on public.baseline_assessments to authenticated;

-- Participants can read their own approved records.
-- Their authorized clinical care team can also read them.
create policy baseline_assessment_read
on public.baseline_assessments
for select
to authenticated
using (
  is_own(participant_id)
  or is_care_team(participant_id)
);

-- Approved participants can submit their own assessments.
create policy baseline_assessment_submit
on public.baseline_assessments
for insert
to authenticated
with check (
  has_role('participant')
  and is_own(participant_id)
);

-- Only the clinical coordinator or the assigned clinician
-- can review and update clinical assessment information.
create policy baseline_assessment_review
on public.baseline_assessments
for update
to authenticated
using (
  has_role('clinical_coordinator')
  or (
    has_role('clinician')
    and is_assigned(participant_id)
  )
)
with check (
  (
    has_role('clinical_coordinator')
    or (
      has_role('clinician')
      and is_assigned(participant_id)
    )
  )
  and reviewed_by = auth.uid()
);

create index if not exists baseline_assessments_participant_idx
on public.baseline_assessments(participant_id);

create index if not exists baseline_assessments_submitted_idx
on public.baseline_assessments(submitted_at desc);
