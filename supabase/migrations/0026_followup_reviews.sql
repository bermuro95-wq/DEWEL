
-- DEWEL: Secure Clinical Review for Biweekly Follow-ups
-- Migration 0026

create table public.followup_reviews (
  id uuid primary key default gen_random_uuid(),

  followup_id uuid not null
    references public.followups(id) on delete cascade,

  participant_id uuid not null
    references public.participants(id) on delete cascade,

  review_note text not null
    check (length(trim(review_note)) between 5 and 2000),

  reviewed_by uuid not null
    references auth.users(id),

  reviewed_at timestamptz not null default now(),

  constraint followup_reviews_one_per_followup
    unique (followup_id)
);

alter table public.followup_reviews enable row level security;

revoke all on public.followup_reviews from anon, authenticated;
grant select on public.followup_reviews to authenticated;

create policy followup_reviews_care_team_read
on public.followup_reviews
for select
to authenticated
using (is_care_team(participant_id));

-- Only authorized staff can review a submitted, unfinished routine follow-up.
create or replace function public.review_followup(
  f uuid,
  review text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  x public.followups;
begin
  if auth.uid() is null
     or length(trim(review)) < 5
     or length(trim(review)) > 2000 then
    return false;
  end if;

  select *
  into x
  from public.followups
  where id = f
    and completed_at is null
    and submitted_at is not null
    and from_status = false
    and is_care_team(participant_id);

  if x.id is null then
    return false;
  end if;

  insert into public.followup_reviews (
    followup_id,
    participant_id,
    review_note,
    reviewed_by
  )
  values (
    x.id,
    x.participant_id,
    trim(review),
    auth.uid()
  )
  on conflict (followup_id) do nothing;

  return found;
end;
$$;

revoke execute on function public.review_followup(uuid, text)
from public, anon;

grant execute on function public.review_followup(uuid, text)
to authenticated;

-- Routine follow-ups require participant submission and clinical review.
-- Yellow/Red safety tasks retain their existing completion behavior.
create or replace function public.complete_followup(f uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  x public.followups;
begin
  update public.followups as fu
  set
    completed_at = now(),
    completed_by = auth.uid()
  where fu.id = f
    and fu.completed_at is null
    and is_care_team(fu.participant_id)
    and (
      fu.from_status = true
      or (
        fu.submitted_at is not null
        and exists (
          select 1
          from public.followup_reviews r
          where r.followup_id = fu.id
            and r.participant_id = fu.participant_id
        )
      )
    )
  returning fu.* into x;

  if x.id is null then
    return false;
  end if;

  if not x.from_status then
    insert into public.followups (
      participant_id,
      due_on,
      method
    )
    values (
      x.participant_id,
      current_date + 14,
      x.method
    );
  end if;

  return true;
end;
$$;

revoke execute on function public.complete_followup(uuid)
from public, anon;

grant execute on function public.complete_followup(uuid)
to authenticated;
