
-- DEWEL: Home and Remote Healthcare
-- Migration 0029

create table public.care_requests (
  id uuid primary key default gen_random_uuid(),

  participant_id uuid not null
    references public.participants(id) on delete cascade,

  service_type text not null
    check (service_type in ('home_visit', 'remote_consultation')),

  consultation_method text
    check (consultation_method in ('phone', 'online')),

  preferred_date timestamptz,

  participant_message text not null default ''
    check (length(participant_message) <= 2000),

  status text not null default 'requested'
    check (status in (
      'requested',
      'assigned',
      'scheduled',
      'in_progress',
      'completed',
      'cancelled'
    )),

  assigned_to uuid references public.staff(user_id),

  scheduled_for timestamptz,

  created_by uuid not null default auth.uid()
    references auth.users(id),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint care_request_method_check check (
    (service_type = 'home_visit' and consultation_method is null)
    or
    (service_type = 'remote_consultation'
      and consultation_method is not null)
  )
);

create index care_requests_participant_idx
  on public.care_requests(participant_id, created_at desc);

create index care_requests_status_idx
  on public.care_requests(status, created_at desc);

create index care_requests_assigned_idx
  on public.care_requests(assigned_to, status);


-- Private clinical records for completed services.
create table public.care_service_records (
  id uuid primary key default gen_random_uuid(),

  request_id uuid not null unique
    references public.care_requests(id) on delete cascade,

  participant_id uuid not null
    references public.participants(id) on delete cascade,

  service_notes text not null
    check (length(trim(service_notes)) between 5 and 5000),

  recommendations text not null default ''
    check (length(recommendations) <= 5000),

  recorded_by uuid not null references auth.users(id),

  recorded_at timestamptz not null default now()
);


-- Enable Row Level Security.
alter table public.care_requests enable row level security;
alter table public.care_service_records enable row level security;

revoke all on public.care_requests from anon, authenticated;
revoke all on public.care_service_records from anon, authenticated;

grant select on public.care_requests to authenticated;

grant insert (
  participant_id,
  service_type,
  consultation_method,
  preferred_date,
  participant_message
) on public.care_requests to authenticated;

grant select on public.care_service_records to authenticated;


-- Participants can read their own requests.
-- Care team and assigned staff can read relevant requests.
create policy care_requests_read
on public.care_requests
for select
to authenticated
using (
  public.is_own(participant_id)
  or public.is_care_team(participant_id)
  or assigned_to = auth.uid()
);


-- Participants can create requests for themselves.
create policy care_requests_participant_insert
on public.care_requests
for insert
to authenticated
with check (
  public.is_own(participant_id)
  and created_by = auth.uid()
  and status = 'requested'
  and assigned_to is null
);


-- Clinical staff can read internal service records.
-- Participants cannot read these private notes.
create policy care_service_records_staff_read
on public.care_service_records
for select
to authenticated
using (
  public.is_care_team(participant_id)
  or exists (
    select 1
    from public.care_requests cr
    where cr.id = request_id
      and cr.assigned_to = auth.uid()
  )
);


-- Coordinator assignment and scheduling;
-- assigned clinician/nurse service progress and completion.
create or replace function public.manage_care_request(
  r uuid,
  next_status text,
  staff_id uuid default null,
  scheduled_time timestamptz default null,
  service_notes text default null,
  recommendations text default ''
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  x public.care_requests;
  coordinator boolean;
  assigned_staff boolean;
begin
  if auth.uid() is null then
    return false;
  end if;

  if next_status not in (
    'assigned',
    'scheduled',
    'in_progress',
    'completed',
    'cancelled'
  ) then
    return false;
  end if;

  select * into x
  from public.care_requests
  where id = r
  for update;

  if x.id is null then
    return false;
  end if;

  coordinator := public.has_role('clinical_coordinator');

  assigned_staff :=
    x.assigned_to = auth.uid()
    and public.has_role(
      variadic array['clinician','nurse']::public.app_role[]
    );

  if coordinator then

    if next_status not in ('assigned', 'scheduled', 'cancelled') then
      return false;
    end if;

    if next_status in ('assigned', 'scheduled') then
      if staff_id is null then
        return false;
      end if;

      if not exists (
        select 1
        from public.user_roles ur
        where ur.user_id = staff_id
          and ur.role in ('clinician', 'nurse')
      ) then
        return false;
      end if;
    end if;

    if next_status = 'scheduled' and scheduled_time is null then
      return false;
    end if;

    if x.status in ('completed', 'cancelled') then
      return false;
    end if;

    update public.care_requests
    set
      status = next_status,
      assigned_to = case
        when next_status = 'cancelled' then assigned_to
        else staff_id
      end,
      scheduled_for = case
        when scheduled_time is not null then scheduled_time
        else scheduled_for
      end,
      updated_at = now()
    where id = r;

    return true;

  elsif assigned_staff then

    if next_status not in ('in_progress', 'completed') then
      return false;
    end if;

    if x.status not in ('assigned', 'scheduled', 'in_progress') then
      return false;
    end if;

    if next_status = 'completed' then

      if length(trim(coalesce(service_notes, ''))) < 5
         or length(coalesce(recommendations, '')) > 5000 then
        return false;
      end if;

      insert into public.care_service_records (
        request_id,
        participant_id,
        service_notes,
        recommendations,
        recorded_by
      )
      values (
        x.id,
        x.participant_id,
        trim(service_notes),
        coalesce(recommendations, ''),
        auth.uid()
      );

    end if;

    update public.care_requests
    set
      status = next_status,
      updated_at = now()
    where id = r;

    return true;
  end if;

  return false;
end;
$$;


revoke execute on function public.manage_care_request(
  uuid, text, uuid, timestamptz, text, text
) from public, anon;

grant execute on function public.manage_care_request(
  uuid, text, uuid, timestamptz, text, text
) to authenticated;
