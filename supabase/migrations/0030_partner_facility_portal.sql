
-- DEWEL: Partner Healthcare Facility Portal
-- Migration: 0030_partner_facility_portal.sql

-- 1. Link existing referrals to registered facilities.
alter table public.referrals
add column if not exists facility_id bigint
references public.facilities(id) on delete set null;

-- Match existing referrals to facilities by exact name (case-insensitive).
update public.referrals r
set facility_id = f.id
from public.facilities f
where r.facility_id is null
  and lower(trim(r.facility)) = lower(trim(f.name));

create index if not exists referrals_facility_id_idx
on public.referrals(facility_id);

-- 2. Partner applications.
create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  organization_name text not null check (length(trim(organization_name)) between 2 and 200),
  contact_name text not null check (length(trim(contact_name)) between 2 and 150),
  facility_id bigint references public.facilities(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists partner_applications_status_idx
on public.partner_applications(status);

alter table public.partner_applications enable row level security;

revoke all on public.partner_applications from anon, authenticated;

grant select on public.partner_applications to authenticated;
grant insert (user_id, organization_name, contact_name)
on public.partner_applications to authenticated;

drop policy if exists partner_application_read on public.partner_applications;
create policy partner_application_read
on public.partner_applications
for select to authenticated
using (
  user_id = auth.uid()
  or public.has_role('dewel_admin')
);

drop policy if exists partner_application_submit on public.partner_applications;
create policy partner_application_submit
on public.partner_applications
for insert to authenticated
with check (
  user_id = auth.uid()
  and status = 'pending'
  and facility_id is null
  and reviewed_by is null
  and reviewed_at is null
);

-- 3. DEWEL administrator approves or rejects partner applications.
create or replace function public.review_partner_application(
  p_application uuid,
  p_approve boolean,
  p_facility_id bigint default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  application_user uuid;
begin
  if not public.has_role('dewel_admin') then
    raise exception 'Administrator permission required.';
  end if;

  select user_id
  into application_user
  from public.partner_applications
  where id = p_application
    and status = 'pending'
  for update;

  if application_user is null then
    return false;
  end if;

  if p_approve then
    if p_facility_id is null or not exists (
      select 1 from public.facilities where id = p_facility_id
    ) then
      raise exception 'Select a valid healthcare facility.';
    end if;

    update public.partner_applications
    set status = 'approved',
        facility_id = p_facility_id,
        reviewed_by = auth.uid(),
        reviewed_at = now()
    where id = p_application;

    insert into public.user_roles(user_id, role)
    values (application_user, 'partner')
    on conflict (user_id, role) do nothing;
  else
    update public.partner_applications
    set status = 'rejected',
        facility_id = null,
        reviewed_by = auth.uid(),
        reviewed_at = now()
    where id = p_application;
  end if;

  return true;
end;
$$;

revoke all on function public.review_partner_application(uuid, boolean, bigint)
from public, anon;

grant execute on function public.review_partner_application(uuid, boolean, bigint)
to authenticated;

-- 4. Give partners a restricted referral list.
-- This function deliberately returns no participant name, phone,
-- address, date of birth, medical record, or clinical notes.

create or replace function public.partner_referrals()
returns table (
  referral_id uuid,
  facility_name text,
  referral_reason text,
  referral_status text,
  appointment_at timestamptz,
  referred_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    f.name,
    r.reason,
    r.status,
    r.appointment_at,
    r.created_at
  from public.referrals r
  join public.facilities f on f.id = r.facility_id
  join public.partner_applications pa
    on pa.facility_id = r.facility_id
  where pa.user_id = auth.uid()
    and pa.status = 'approved'
    and public.has_role('partner');
$$;

revoke all on function public.partner_referrals()
from public, anon;

grant execute on function public.partner_referrals()
to authenticated;

-- 5. Allow approved partners to update only referral attendance status.
create or replace function public.update_partner_referral(
  p_referral uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_role('partner') then
    raise exception 'Partner permission required.';
  end if;

  if p_status not in ('attended', 'not_attended', 'completed') then
    raise exception 'Invalid referral status.';
  end if;

  update public.referrals r
  set status = p_status
  where r.id = p_referral
    and exists (
      select 1
      from public.partner_applications pa
      where pa.user_id = auth.uid()
        and pa.facility_id = r.facility_id
        and pa.status = 'approved'
    );

  return found;
end;
$$;

revoke all on function public.update_partner_referral(uuid, text)
from public, anon;

grant execute on function public.update_partner_referral(uuid, text)
to authenticated;
