-- DEWEL Authentication Hardening
-- Public staff applications can request clinician or nurse only.
-- Elevated roles must be assigned by a super administrator.

begin;

-- Reject any still-pending public applications for elevated roles.
update public.staff_requests
set status = 'rejected'
where status = 'pending'
  and role in (
    'dewel_admin',
    'clinical_coordinator',
    'programme_coordinator'
  );

-- Never trust role metadata supplied during public sign-up.
create or replace function public.on_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  m jsonb := new.raw_user_meta_data;
  requested_role text;
begin
  -- Participant registration.
  if m ? 'consent_version' then
    insert into public.participants (
      user_id,
      full_name,
      phone,
      date_of_birth,
      gender,
      address,
      city,
      region,
      occupation,
      emergency_name,
      emergency_phone,
      consent_version
    )
    values (
      new.id,
      m->>'full_name',
      m->>'phone',
      (m->>'date_of_birth')::date,
      nullif(m->>'gender', ''),
      m->>'address',
      m->>'city',
      m->>'region',
      m->>'occupation',
      m->>'emergency_name',
      m->>'emergency_phone',
      m->>'consent_version'
    );

    insert into public.user_roles (user_id, role)
    values (new.id, 'participant');

  -- Public staff applications.
  elsif m ? 'staff_role' then
    requested_role := m->>'staff_role';

    if requested_role not in ('clinician', 'nurse') then
      raise exception 'This staff role cannot be requested through public registration.';
    end if;

    if length(trim(coalesce(m->>'full_name', ''))) < 2 then
      raise exception 'A valid staff name is required.';
    end if;

    insert into public.staff_requests (
      user_id,
      full_name,
      role
    )
    values (
      new.id,
      trim(m->>'full_name'),
      requested_role::public.app_role
    );
  end if;

  -- No role is ever granted from arbitrary user metadata.
  return new;
end;
$$;

-- Harden staff approval as a second independent protection.
create or replace function public.decide_staff(
  applicant uuid,
  approve boolean
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  x public.staff_requests;
begin
  if not public.has_role('super_admin') then
    return false;
  end if;

  if applicant = auth.uid() then
    return false;
  end if;

  update public.staff_requests
  set status = case when approve then 'approved' else 'rejected' end
  where user_id = applicant
    and status = 'pending'
    and role in ('clinician', 'nurse')
  returning * into x;

  if x.user_id is null then
    return false;
  end if;

  if approve then
    insert into public.staff (user_id, full_name)
    values (x.user_id, x.full_name)
    on conflict (user_id)
    do update set full_name = excluded.full_name;

    insert into public.user_roles (user_id, role)
    values (x.user_id, x.role)
    on conflict (user_id, role) do nothing;
  end if;

  insert into public.audit_logs (actor, action, record_id)
  values (
    auth.uid(),
    'staff:' || x.status || ':' || x.role,
    x.user_id
  );

  return true;
end;
$$;

revoke all on function public.decide_staff(uuid, boolean)
from public, anon;

grant execute on function public.decide_staff(uuid, boolean)
to authenticated;

commit;