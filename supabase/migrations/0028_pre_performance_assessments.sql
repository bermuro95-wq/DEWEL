
-- DEWEL: Pre-Performance Health Assessments
-- Migration 0028

create table public.pre_performance_assessments (
  id uuid primary key default gen_random_uuid(),

  participant_id uuid not null
    references public.participants(id) on delete cascade,

  event_name text not null
    check (length(trim(event_name)) between 3 and 200),

  event_date timestamptz not null,

  symptoms text not null default '',
  wellbeing text not null default '',
  relevant_history text not null default '',
  clinical_observations text not null default '',

  systolic integer,
  diastolic integer,
  pulse integer,
  temperature numeric(4,1),

  status text not null default 'pending'
    check (status in (
      'pending',
      'under_review',
      'cleared',
      'cleared_with_recommendations',
      'further_assessment_required'
    )),

  recommendations text not null default '',
  reviewer_id uuid references auth.users(id),
  reviewed_at timestamptz,

  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint pre_performance_bp_check check (
    (systolic is null or systolic between 50 and 300)
    and (diastolic is null or diastolic between 30 and 200)
  ),

  constraint pre_performance_pulse_check check (
    pulse is null or pulse between 20 and 250
  ),

  constraint pre_performance_temperature_check check (
    temperature is null or temperature between 30 and 45
  )
);

create index pre_performance_participant_idx
  on public.pre_performance_assessments(participant_id, event_date desc);

create index pre_performance_status_idx
  on public.pre_performance_assessments(status, event_date);

alter table public.pre_performance_assessments
  enable row level security;

revoke all on public.pre_performance_assessments
  from anon, authenticated;

grant select, insert, update
  on public.pre_performance_assessments
  to authenticated;

-- Participants can view their own assessments.
create policy pre_performance_participant_read
on public.pre_performance_assessments
for select
to authenticated
using (
  exists (
    select 1
    from public.participants p
    where p.id = participant_id
      and p.user_id = auth.uid()
  )
);

-- Care team can view assessments for their assigned participants.
create policy pre_performance_care_team_read
on public.pre_performance_assessments
for select
to authenticated
using (is_care_team(participant_id));

-- Assigned clinicians and nurses can create assessments.
create policy pre_performance_staff_insert
on public.pre_performance_assessments
for insert
to authenticated
with check (
  is_assigned(participant_id)
  and has_role(variadic array['clinician','nurse']::app_role[])
  and created_by = auth.uid()
);

-- Only clinicians and clinical coordinators can update reviews.
create policy pre_performance_clinical_review
on public.pre_performance_assessments
for update
to authenticated
using (
  has_role(variadic array['clinical_coordinator','clinician']::app_role[])
  and is_care_team(participant_id)
)
with check (
  has_role(variadic array['clinical_coordinator','clinician']::app_role[])
  and is_care_team(participant_id)
  and reviewer_id = auth.uid()
  and reviewed_at is not null
);

