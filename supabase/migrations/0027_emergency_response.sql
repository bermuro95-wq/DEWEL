-- DEWEL: Emergency Response Centre
-- Migration 0027
-- Creates a clinical-team emergency response workflow for Red-risk records.

create table public.emergency_alerts (
  id uuid primary key default gen_random_uuid(),

  health_status_history_id bigint not null
    references public.health_status_history(id) on delete restrict,

  participant_id uuid not null
    references public.participants(id) on delete cascade,

  severity text not null default 'red'
    check (severity = 'red'),

  status text not null default 'open'
    check (status in ('open', 'acknowledged', 'in_progress', 'resolved')),

  response_note text not null default '',

  acknowledged_by uuid references auth.users(id),
  acknowledged_at timestamptz,

  resolved_by uuid references auth.users(id),
  resolved_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint emergency_alerts_one_per_status
    unique (health_status_history_id)
);

create index emergency_alerts_status_created_idx
  on public.emergency_alerts(status, created_at desc);

create index emergency_alerts_participant_idx
  on public.emergency_alerts(participant_id, created_at desc);

alter table public.emergency_alerts enable row level security;

revoke all on public.emergency_alerts from anon, authenticated;
grant select on public.emergency_alerts to authenticated;

create policy emergency_alerts_care_team_read
on public.emergency_alerts
for select
to authenticated
using (is_care_team(participant_id));


-- Automatically create an emergency alert for every new Red status.
create or replace function public.create_red_emergency_alert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'red' then
    insert into public.emergency_alerts (
      health_status_history_id,
      participant_id,
      severity
    )
    values (
      new.id,
      new.participant_id,
      'red'
    )
    on conflict (health_status_history_id) do nothing;
  end if;

  return new;
end;
$$;

create trigger create_red_emergency_alert_trigger
after insert on public.health_status_history
for each row
execute function public.create_red_emergency_alert();


-- Care-team members can acknowledge, progress, or resolve an alert.
create or replace function public.update_emergency_alert(
  a uuid,
  next_status text,
  note text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_alert public.emergency_alerts;
begin
  if auth.uid() is null
     or next_status not in ('acknowledged', 'in_progress', 'resolved')
     or length(trim(coalesce(note, ''))) < 5
     or length(trim(note)) > 2000 then
    return false;
  end if;

  select *
  into current_alert
  from public.emergency_alerts
  where id = a
    and is_care_team(participant_id)
  for update;

  if current_alert.id is null then
    return false;
  end if;

  -- Only allow forward progress through the response workflow.
  if not (
    (current_alert.status = 'open' and next_status = 'acknowledged')
    or
    (current_alert.status = 'acknowledged'
      and next_status in ('in_progress', 'resolved'))
    or
    (current_alert.status = 'in_progress' and next_status = 'resolved')
  ) then
    return false;
  end if;

  update public.emergency_alerts
  set
    status = next_status,
    response_note = case
      when response_note = '' then trim(note)
      else response_note || E'\n\n' || trim(note)
    end,
    acknowledged_by = case
      when next_status = 'acknowledged' then auth.uid()
      else acknowledged_by
    end,
    acknowledged_at = case
      when next_status = 'acknowledged' then now()
      else acknowledged_at
    end,
    resolved_by = case
      when next_status = 'resolved' then auth.uid()
      else resolved_by
    end,
    resolved_at = case
      when next_status = 'resolved' then now()
      else resolved_at
    end,
    updated_at = now()
  where id = a;

  return true;
end;
$$;

revoke execute on function public.update_emergency_alert(uuid, text, text)
from public, anon;

grant execute on function public.update_emergency_alert(uuid, text, text)
to authenticated;