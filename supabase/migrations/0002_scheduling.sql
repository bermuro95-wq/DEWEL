create table appointments(id uuid primary key default gen_random_uuid(), participant_id uuid not null references participants,
 requested_for timestamptz not null, reason text not null check(length(trim(reason))>2),
 status text not null default 'requested' check(status in ('requested','confirmed','cancelled','completed')),
 created_by uuid not null default auth.uid(), created_at timestamptz not null default now());
create table followups(id uuid primary key default gen_random_uuid(), participant_id uuid not null references participants,
 due_on date not null, method text not null check(method in ('online','phone','visit')), response text,
 submitted_at timestamptz, completed_at timestamptz, completed_by uuid, created_at timestamptz not null default now());
create function is_own(p uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from participants where id=p and user_id=auth.uid() and status='approved') $$;
create function is_care_team(p uuid) returns boolean language sql stable security definer set search_path=public as
$$ select has_role('clinical_coordinator') or is_assigned(p) $$;

alter table appointments enable row level security;
alter table followups enable row level security;
revoke all on appointments,followups from anon,authenticated;
grant select on appointments,followups to authenticated;
grant insert(participant_id,requested_for,reason), update(status) on appointments to authenticated;
grant insert(participant_id,due_on,method) on followups to authenticated;
create policy r on appointments for select using(is_own(participant_id) or is_care_team(participant_id));
create policy i on appointments for insert with check(is_own(participant_id) or is_care_team(participant_id));
create policy staff_update on appointments for update using(is_care_team(participant_id));
create policy own_cancel on appointments for update using(is_own(participant_id) and status in ('requested','confirmed'))
 with check(is_own(participant_id) and status='cancelled');
create policy r on followups for select using(is_own(participant_id) or is_care_team(participant_id));
create policy i on followups for insert with check(is_care_team(participant_id));

create function submit_followup(f uuid, answer text) returns boolean language plpgsql security definer set search_path=public as $$
begin
 update followups set response=answer, submitted_at=now() where id=f and submitted_at is null and completed_at is null and is_own(participant_id);
 return found;
end $$;
create function complete_followup(f uuid) returns boolean language plpgsql security definer set search_path=public as $$
declare x followups;
begin
 update followups set completed_at=now(), completed_by=auth.uid() where id=f and completed_at is null and is_care_team(participant_id) returning * into x;
 if x.id is null then return false; end if;
 insert into followups(participant_id,due_on,method) values(x.participant_id,current_date+14,x.method);
 return true;
end $$;
revoke execute on function submit_followup(uuid,text), complete_followup(uuid) from public,anon;
grant execute on function submit_followup(uuid,text), complete_followup(uuid) to authenticated;
