create type app_role as enum ('super_admin','dewel_admin','clinical_coordinator','clinician','nurse','programme_coordinator','participant','partner');
create table user_roles(user_id uuid references auth.users, role app_role, primary key(user_id,role));
create table staff(user_id uuid primary key references auth.users, full_name text not null);
create sequence dewel_id_seq;
create table participants(id uuid primary key default gen_random_uuid(), user_id uuid unique not null references auth.users,
 full_name text not null check(length(trim(full_name))>1), phone text not null check(phone ~ '^\+?[0-9]{9,15}$'), date_of_birth date not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected','suspended')), dewel_id text unique,
 consent_version text not null, consented_at timestamptz not null default now(), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table clinician_assignments(participant_id uuid references participants, clinician_id uuid references auth.users,
 assigned_by uuid default auth.uid(), created_at timestamptz default now(), primary key(participant_id,clinician_id));
create table health_status_history(id bigint generated always as identity primary key, participant_id uuid not null references participants,
 status text not null check(status in ('green','yellow','red')), explanation text not null check(length(trim(explanation))>4),
 set_by uuid not null default auth.uid(), created_at timestamptz not null default now());
create index on health_status_history(participant_id,id desc);
create table audit_logs(id bigint generated always as identity primary key, actor uuid, action text, record_id uuid, created_at timestamptz default now());

create function has_role(variadic r app_role[]) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from user_roles where user_id=auth.uid() and role=any(r)) $$;
create function is_assigned(p uuid) returns boolean language sql stable security definer set search_path=public as
$$ select has_role('clinician','nurse') and exists(select 1 from clinician_assignments where participant_id=p and clinician_id=auth.uid()) $$;

create function on_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb := new.raw_user_meta_data;
begin
 -- metadata is user-controlled: never read a role from it
 if m ? 'consent_version' then
  insert into participants(user_id,full_name,phone,date_of_birth,consent_version)
  values(new.id,m->>'full_name',m->>'phone',(m->>'date_of_birth')::date,m->>'consent_version');
  insert into user_roles values(new.id,'participant');
 end if;
 return new;
end $$;
create trigger new_user after insert on auth.users for each row execute function on_new_user();
create function on_review() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.status='approved' and new.dewel_id is null then new.dewel_id := 'DWL-'||lpad(nextval('dewel_id_seq')::text,6,'0'); end if;
 new.updated_at := now();
 insert into audit_logs(actor,action,record_id) values(auth.uid(),'participant:'||new.status,new.id);
 return new;
end $$;
create trigger review before update on participants for each row execute function on_review();

alter table user_roles enable row level security;
alter table staff enable row level security;
alter table participants enable row level security;
alter table clinician_assignments enable row level security;
alter table health_status_history enable row level security;
alter table audit_logs enable row level security;
revoke all on user_roles,staff,participants,clinician_assignments,health_status_history,audit_logs from anon,authenticated;
grant select on user_roles,staff,participants,clinician_assignments,health_status_history,audit_logs to authenticated;
grant update(status) on participants to authenticated;
grant insert(participant_id,clinician_id) on clinician_assignments to authenticated;
grant insert(participant_id,status,explanation) on health_status_history to authenticated;

create policy r on user_roles for select using(user_id=auth.uid() or has_role('clinical_coordinator'));
create policy r on staff for select using(user_id=auth.uid() or has_role('clinical_coordinator','super_admin'));
create policy r on participants for select using(user_id=auth.uid() or has_role('dewel_admin','clinical_coordinator') or is_assigned(id));
create policy u on participants for update using(has_role('dewel_admin'));
create policy r on clinician_assignments for select using(clinician_id=auth.uid() or has_role('clinical_coordinator'));
create policy i on clinician_assignments for insert with check(has_role('clinical_coordinator')
 and exists(select 1 from user_roles u where u.user_id=clinician_id and u.role in ('clinician','nurse')));
create policy r on health_status_history for select using(has_role('clinical_coordinator') or is_assigned(participant_id)
 or exists(select 1 from participants p where p.id=participant_id and p.user_id=auth.uid()));
create policy i on health_status_history for insert with check((has_role('clinical_coordinator') or (has_role('clinician') and is_assigned(participant_id)))
 and exists(select 1 from participants p where p.id=participant_id and p.status='approved'));
create policy r on audit_logs for select using(has_role('super_admin'));
