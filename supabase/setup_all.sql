-- All migrations in order. Use ONLY on a new, empty Supabase project.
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
create table clinical_records(id bigint generated always as identity primary key, participant_id uuid not null references participants,
 kind text not null check(kind in ('history','surgery','allergy','medication','family_history','screening','wellbeing','assessment','note')),
 visibility text not null default 'team' check(visibility in ('internal','team','participant')),
 body text not null check(length(trim(body))>2), author uuid not null default auth.uid(), created_at timestamptz not null default now());
create table measurements(id bigint generated always as identity primary key, participant_id uuid not null references participants,
 systolic int check(systolic>0), diastolic int check(diastolic>0), glucose_mg_dl numeric check(glucose_mg_dl>0),
 height_cm numeric check(height_cm>0), weight_kg numeric check(weight_kg>0),
 bmi numeric generated always as (round(weight_kg/((height_cm/100)*(height_cm/100)),1)) stored,
 author uuid not null default auth.uid(), created_at timestamptz not null default now());
create table referrals(id uuid primary key default gen_random_uuid(), participant_id uuid not null references participants,
 facility text not null check(length(trim(facility))>2), reason text not null check(length(trim(reason))>2),
 status text not null default 'created' check(status in ('created','attended','not_attended','completed')),
 referred_by uuid not null default auth.uid(), created_at timestamptz not null default now());

alter table clinical_records enable row level security;
alter table measurements enable row level security;
alter table referrals enable row level security;
revoke all on clinical_records,measurements,referrals from anon,authenticated;
grant select on clinical_records,measurements,referrals to authenticated;
grant insert(participant_id,kind,visibility,body) on clinical_records to authenticated;
grant insert(participant_id,systolic,diastolic,glucose_mg_dl,height_cm,weight_kg) on measurements to authenticated;
grant insert(participant_id,facility,reason), update(status) on referrals to authenticated;
create policy r on clinical_records for select using((visibility='participant' and is_own(participant_id))
 or (is_care_team(participant_id) and (visibility<>'internal' or has_role('clinician','clinical_coordinator'))));
create policy i on clinical_records for insert with check(is_assigned(participant_id) and (has_role('clinician') or (kind<>'note' and visibility='team')));
create policy r on measurements for select using(is_care_team(participant_id));
create policy i on measurements for insert with check(is_assigned(participant_id));
create policy r on referrals for select using(is_own(participant_id) or is_care_team(participant_id));
create policy i on referrals for insert with check(has_role('clinician') and is_assigned(participant_id));
create policy u on referrals for update using(has_role('clinician','clinical_coordinator') and is_care_team(participant_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('medical','medical',false,5242880,array['application/pdf','image/jpeg','image/png']);
create table medical_documents(id uuid primary key default gen_random_uuid(), participant_id uuid not null references participants,
 path text not null unique, title text not null check(length(trim(title))>2), shared boolean not null default false,
 uploaded_by uuid not null default auth.uid(), created_at timestamptz not null default now(), check(path like participant_id::text||'/%'));
create table notifications(id bigint generated always as identity primary key, user_id uuid not null, message text not null, created_at timestamptz not null default now());
alter table medical_documents enable row level security;
alter table notifications enable row level security;
revoke all on medical_documents,notifications from anon,authenticated;
grant select on medical_documents,notifications to authenticated;
grant insert(participant_id,path,title,shared) on medical_documents to authenticated;
create policy r on medical_documents for select using(is_care_team(participant_id) or (shared and is_own(participant_id)));
create policy i on medical_documents for insert with check(is_assigned(participant_id) and (not shared or has_role('clinician')));
create policy r on notifications for select using(user_id=auth.uid());
create policy medical_upload on storage.objects for insert to authenticated with check(bucket_id='medical'
 and exists(select 1 from participants p where p.id::text=split_part(name,'/',1) and is_assigned(p.id)));
create policy medical_read on storage.objects for select to authenticated using(bucket_id='medical'
 and (exists(select 1 from participants p where p.id::text=split_part(name,'/',1) and is_assigned(p.id))
 or exists(select 1 from medical_documents d where d.path=name)));

-- messages stay generic: no clinical detail
create function notify_participant() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into notifications(user_id,message) select user_id, case tg_table_name when 'health_status_history' then 'Your health status was updated.'
  when 'referrals' then 'Your referral information was updated.' else 'Your appointment was updated.' end from participants where id=new.participant_id;
 return new;
end $$;
create trigger n after insert on health_status_history for each row execute function notify_participant();
create trigger n after insert or update on referrals for each row execute function notify_participant();
create trigger n after update on appointments for each row execute function notify_participant();

create function programme_stats() returns table(metric text, value bigint) language sql stable security definer set search_path=public as $$
 with latest as (select distinct on (participant_id) status from health_status_history order by participant_id,id desc)
 select m,v from (values
  ('Participants',(select count(*) from participants)),
  ('Approved',(select count(*) from participants where status='approved')),
  ('Pending',(select count(*) from participants where status='pending')),
  ('Green',(select count(*) from latest where status='green')),
  ('Yellow',(select count(*) from latest where status='yellow')),
  ('Red',(select count(*) from latest where status='red')),
  ('Follow-ups done',(select count(*) from followups where completed_at is not null)),
  ('Follow-ups overdue',(select count(*) from followups where completed_at is null and due_on<current_date)),
  ('Appointments',(select count(*) from appointments)),
  ('Referrals',(select count(*) from referrals))) t(m,v)
 where has_role('dewel_admin','programme_coordinator') $$;
revoke execute on function programme_stats() from public,anon;
grant execute on function programme_stats() to authenticated;
create table announcements(id bigint generated always as identity primary key, title text not null check(length(trim(title))>2), body text not null check(length(trim(body))>2), created_at timestamptz not null default now());
create table contact_messages(id bigint generated always as identity primary key, name text not null check(length(name) between 2 and 100), email text not null check(length(email)<=200), phone text check(length(phone)<=20),
 subject text not null check(length(subject) between 3 and 150), message text not null check(length(message) between 10 and 3000), created_at timestamptz not null default now());
create table withdrawal_requests(id bigint generated always as identity primary key, participant_id uuid not null unique references participants, reason text check(length(reason)<=2000), created_at timestamptz not null default now());
alter table announcements enable row level security;
alter table contact_messages enable row level security;
alter table withdrawal_requests enable row level security;
revoke all on announcements,contact_messages,withdrawal_requests from anon,authenticated;
grant select on announcements,contact_messages,withdrawal_requests to authenticated;
grant insert(title,body) on announcements to authenticated;
grant insert(name,email,phone,subject,message) on contact_messages to anon,authenticated;
grant insert(participant_id,reason) on withdrawal_requests to authenticated;
create policy r on announcements for select to authenticated using(true);
create policy i on announcements for insert with check(has_role('dewel_admin'));
create policy i on contact_messages for insert with check(true);
create policy r on contact_messages for select using(has_role('dewel_admin'));
create policy r on withdrawal_requests for select using(has_role('dewel_admin') or exists(select 1 from participants p where p.id=participant_id and p.user_id=auth.uid()));
create policy i on withdrawal_requests for insert with check(exists(select 1 from participants p where p.id=participant_id and p.user_id=auth.uid()));
-- basic global flood limit
create function limit_contact() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if (select count(*) from contact_messages where created_at>now()-interval '10 minutes')>=20 then raise exception 'Too many messages'; end if;
 return new;
end $$;
create trigger l before insert on contact_messages for each row execute function limit_contact();
alter table participants add address text, add city text, add region text, add occupation text, add emergency_name text, add emergency_phone text;
-- audit only real status changes
create or replace function on_review() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.status='approved' and new.dewel_id is null then new.dewel_id := 'DWL-'||lpad(nextval('dewel_id_seq')::text,6,'0'); end if;
 new.updated_at := now();
 if new.status is distinct from old.status then insert into audit_logs(actor,action,record_id) values(auth.uid(),'participant:'||new.status,new.id); end if;
 return new;
end $$;
-- a function, not an update grant, so participants can never change their own status
create function update_profile(p_phone text,p_address text,p_city text,p_region text,p_occupation text,p_ename text,p_ephone text) returns boolean language plpgsql security definer set search_path=public as $$
begin
 update participants set phone=p_phone,address=p_address,city=p_city,region=p_region,occupation=p_occupation,emergency_name=p_ename,emergency_phone=p_ephone where user_id=auth.uid();
 return found;
end $$;
create function set_staff_role(target_email text,new_role app_role,staff_name text,active boolean) returns boolean language plpgsql security definer set search_path=public as $$
declare u uuid;
begin
 if not has_role('super_admin') then return false; end if;
 select id into u from auth.users where lower(email)=lower(target_email);
 -- no self-granting, and participant accounts stay separate from staff
 if u is null or u=auth.uid() or new_role in ('participant','partner','super_admin') or exists(select 1 from participants where user_id=u) then return false; end if;
 if active then
  insert into staff values(u,staff_name) on conflict(user_id) do update set full_name=excluded.full_name;
  insert into user_roles values(u,new_role) on conflict do nothing;
 else delete from user_roles where user_id=u and role=new_role;
 end if;
 insert into audit_logs(actor,action,record_id) values(auth.uid(),case when active then 'grant:' else 'revoke:' end||new_role,u);
 return true;
end $$;
revoke execute on function update_profile(text,text,text,text,text,text,text), set_staff_role(text,app_role,text,boolean) from public,anon;
grant execute on function update_profile(text,text,text,text,text,text,text), set_staff_role(text,app_role,text,boolean) to authenticated;
create policy sa on user_roles for select using(has_role('super_admin'));
create table posts(id bigint generated always as identity primary key, kind text not null check(kind in ('education','news','ambassadors','partners')), title text not null check(length(trim(title))>2), body text not null check(length(trim(body))>2), created_at timestamptz not null default now());
create table facilities(id bigint generated always as identity primary key, name text not null unique check(length(trim(name))>2), created_at timestamptz not null default now());
create table staff_messages(id bigint generated always as identity primary key, sender uuid not null default auth.uid(), recipient uuid not null references staff, body text not null check(length(trim(body)) between 2 and 2000), created_at timestamptz not null default now());
alter table posts enable row level security;
alter table facilities enable row level security;
alter table staff_messages enable row level security;
revoke all on posts,facilities,staff_messages from anon,authenticated;
grant select on posts to anon,authenticated;
grant select on facilities,staff_messages to authenticated;
grant insert(kind,title,body), delete on posts to authenticated;
grant insert(name) on facilities to authenticated;
grant insert(recipient,body) on staff_messages to authenticated;
create policy r on posts for select using(true);
create policy i on posts for insert with check(has_role('dewel_admin'));
create policy d on posts for delete using(has_role('dewel_admin'));
create policy r on facilities for select to authenticated using(true);
create policy i on facilities for insert with check(has_role('dewel_admin'));
create policy r on staff_messages for select using(sender=auth.uid() or recipient=auth.uid());
create policy i on staff_messages for insert with check(has_role('dewel_admin','clinical_coordinator','clinician','nurse','programme_coordinator'));
create policy directory on staff for select using(has_role('dewel_admin','clinical_coordinator','clinician','nurse','programme_coordinator'));
alter table referrals add outcome text check(length(outcome)<=2000);
grant update(outcome) on referrals to authenticated;
grant update(requested_for) on appointments to authenticated;
create function is_blocked() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from participants where user_id=auth.uid() and status in ('suspended','rejected')) $$;
drop policy r on health_status_history;
create policy r on health_status_history for select using(has_role('clinical_coordinator') or is_assigned(participant_id) or is_own(participant_id));
drop policy r on notifications;
create policy r on notifications for select using(user_id=auth.uid() and not is_blocked());
create or replace function update_profile(p_phone text,p_address text,p_city text,p_region text,p_occupation text,p_ename text,p_ephone text) returns boolean language plpgsql security definer set search_path=public as $$
begin
 update participants set phone=p_phone,address=p_address,city=p_city,region=p_region,occupation=p_occupation,emergency_name=p_ename,emergency_phone=p_ephone where user_id=auth.uid() and not is_blocked();
 return found;
end $$;

-- Yellow/Red: a task with no date (no response time is assumed) and staff alerts
alter table followups alter due_on drop not null, alter method drop not null, add from_status boolean not null default false;
grant update(due_on,method) on followups to authenticated;
create policy u on followups for update using(is_care_team(participant_id));
create function on_status() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.status in ('yellow','red') then
  if not exists(select 1 from followups where participant_id=new.participant_id and from_status and completed_at is null) then
   insert into followups(participant_id,from_status) values(new.participant_id,true);
  end if;
  insert into notifications(user_id,message) select s.user_id, initcap(new.status)||' status recorded. Check your participant list.' from
   (select user_id from user_roles where role='clinical_coordinator'
    union select clinician_id from clinician_assignments where participant_id=new.participant_id) s;
 end if;
 return new;
end $$;
create trigger s after insert on health_status_history for each row execute function on_status();
create or replace function complete_followup(f uuid) returns boolean language plpgsql security definer set search_path=public as $$
declare x followups;
begin
 update followups set completed_at=now(), completed_by=auth.uid() where id=f and completed_at is null and is_care_team(participant_id) returning * into x;
 if x.id is null then return false; end if;
 if not x.from_status then insert into followups(participant_id,due_on,method) values(x.participant_id,current_date+14,x.method); end if;
 return true;
end $$;

-- corrections add a new entry; the original stays
alter table clinical_records add corrects bigint references clinical_records;
grant insert(corrects) on clinical_records to authenticated;
drop policy i on clinical_records;
create policy i on clinical_records for insert with check(is_assigned(participant_id) and (has_role('clinician') or (kind<>'note' and visibility='team' and corrects is null)));
create function on_correction() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.corrects is not null then
  select kind,visibility into new.kind,new.visibility from clinical_records where id=new.corrects and participant_id=new.participant_id;
  if not found then raise exception 'Wrong record'; end if;
 end if;
 return new;
end $$;
create trigger c before insert on clinical_records for each row execute function on_correction();
alter table participants alter user_id drop not null, add gender text check(gender in ('female','male')), add review_note text check(length(review_note)<=500);
alter table participants drop constraint participants_status_check;
alter table participants add constraint participants_status_check check(status in ('pending','approved','rejected','suspended','correction_requested'));
grant update(review_note) on participants to authenticated;
alter table measurements add error_note text, add error_by uuid;

-- participants registered by an administrator may have no login
create or replace function notify_participant() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into notifications(user_id,message) select user_id, case tg_table_name when 'health_status_history' then 'Your health status was updated.'
  when 'referrals' then 'Your referral information was updated.' else 'Your appointment was updated.' end from participants where id=new.participant_id and user_id is not null;
 return new;
end $$;
create or replace function on_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb := new.raw_user_meta_data;
begin
 if m ? 'consent_version' then
  insert into participants(user_id,full_name,phone,date_of_birth,gender,consent_version)
  values(new.id,m->>'full_name',m->>'phone',(m->>'date_of_birth')::date,nullif(m->>'gender',''),m->>'consent_version');
  insert into user_roles values(new.id,'participant');
 end if;
 return new;
end $$;
create function register_for(p_name text,p_phone text,p_dob date,p_gender text) returns boolean language plpgsql security definer set search_path=public as $$
declare i uuid;
begin
 if not has_role('dewel_admin') then return false; end if;
 insert into participants(full_name,phone,date_of_birth,gender,consent_version) values(p_name,p_phone,p_dob,nullif(p_gender,''),'paper-draft') returning id into i;
 insert into audit_logs(actor,action,record_id) values(auth.uid(),'participant:registered_by_admin',i);
 return true;
end $$;
create function resubmit(p_name text,p_dob date,p_gender text) returns boolean language plpgsql security definer set search_path=public as $$
begin
 update participants set full_name=p_name,date_of_birth=p_dob,gender=nullif(p_gender,''),status='pending',review_note=null where user_id=auth.uid() and status='correction_requested';
 return found;
end $$;
create function mark_measurement_error(m bigint,why text) returns boolean language plpgsql security definer set search_path=public as $$
begin
 update measurements set error_note=why,error_by=auth.uid() where id=m and error_note is null and has_role('clinician') and is_assigned(participant_id);
 return found;
end $$;
revoke execute on function register_for(text,text,date,text), resubmit(text,date,text), mark_measurement_error(bigint,text) from public,anon;
grant execute on function register_for(text,text,date,text), resubmit(text,date,text), mark_measurement_error(bigint,text) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('identity','identity',false,5242880,array['application/pdf','image/jpeg','image/png']);
create policy identity_upload on storage.objects for insert to authenticated with check(bucket_id='identity' and split_part(name,'/',1)=auth.uid()::text and not is_blocked());
create policy identity_read on storage.objects for select to authenticated using(bucket_id='identity' and (has_role('dewel_admin') or (split_part(name,'/',1)=auth.uid()::text and not is_blocked())));
create table staff_requests(user_id uuid primary key references auth.users, full_name text not null check(length(trim(full_name))>1),
 role app_role not null check(role in ('dewel_admin','clinical_coordinator','clinician','nurse','programme_coordinator')),
 status text not null default 'pending' check(status in ('pending','approved','rejected')), created_at timestamptz not null default now());
create table followup_notes(id bigint generated always as identity primary key, followup_id uuid not null references followups, note text not null check(length(trim(note))>2), author uuid not null default auth.uid(), created_at timestamptz not null default now());
create table page_text(slug text primary key check(slug in ('about','services','privacy')), body text not null);
alter table staff_requests enable row level security;
alter table followup_notes enable row level security;
alter table page_text enable row level security;
revoke all on staff_requests,followup_notes,page_text from anon,authenticated;
grant select on staff_requests,followup_notes to authenticated;
grant select on page_text to anon,authenticated;
grant insert(followup_id,note) on followup_notes to authenticated;
grant insert(slug,body), update(slug,body) on page_text to authenticated;
create policy r on staff_requests for select using(user_id=auth.uid() or has_role('super_admin'));
create policy r on followup_notes for select using(exists(select 1 from followups f where f.id=followup_id and is_care_team(f.participant_id)));
create policy i on followup_notes for insert with check(exists(select 1 from followups f where f.id=followup_id and is_care_team(f.participant_id)));
create policy r on page_text for select using(true);
create policy i on page_text for insert with check(has_role('dewel_admin'));
create policy u on page_text for update using(has_role('dewel_admin'));

-- sign-up can only create a pending request, never a role
create or replace function on_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb := new.raw_user_meta_data;
begin
 if m ? 'consent_version' then
  insert into participants(user_id,full_name,phone,date_of_birth,gender,consent_version)
  values(new.id,m->>'full_name',m->>'phone',(m->>'date_of_birth')::date,nullif(m->>'gender',''),m->>'consent_version');
  insert into user_roles values(new.id,'participant');
 elsif m ? 'staff_role' then
  insert into staff_requests(user_id,full_name,role) values(new.id,m->>'full_name',(m->>'staff_role')::app_role);
 end if;
 return new;
end $$;
create function decide_staff(applicant uuid,approve boolean) returns boolean language plpgsql security definer set search_path=public as $$
declare x staff_requests;
begin
 if not has_role('super_admin') or applicant=auth.uid() then return false; end if;
 update staff_requests set status=case when approve then 'approved' else 'rejected' end where user_id=applicant and status='pending' returning * into x;
 if x.user_id is null then return false; end if;
 if approve then
  insert into staff values(x.user_id,x.full_name) on conflict do nothing;
  insert into user_roles values(x.user_id,x.role) on conflict do nothing;
 end if;
 insert into audit_logs(actor,action,record_id) values(auth.uid(),'staff:'||x.status||':'||x.role,x.user_id);
 return true;
end $$;
revoke execute on function decide_staff(uuid,boolean) from public,anon;
grant execute on function decide_staff(uuid,boolean) to authenticated;
alter table appointments add clinician_id uuid references staff, add facility_id bigint references facilities;
grant update(clinician_id,facility_id) on appointments to authenticated;
-- participants may see the names of staff on their own appointments
create policy appt on staff for select using(exists(select 1 from appointments a where a.clinician_id=staff.user_id));
create function eat(t timestamptz) returns date language sql stable as $$ select (t at time zone 'Africa/Addis_Ababa')::date $$;
create function period_stats(d1 date,d2 date) returns table(metric text,value bigint) language sql stable security definer set search_path=public as $$
 select m,v from (values
  ('Enrolments',(select count(*) from participants where eat(created_at) between d1 and d2)),
  ('Screening records',(select count(*) from clinical_records where kind='screening' and corrects is null and eat(created_at) between d1 and d2)),
  ('Follow-ups due',(select count(*) from followups where due_on between d1 and d2)),
  ('Follow-ups due and completed',(select count(*) from followups where due_on between d1 and d2 and completed_at is not null)),
  ('Appointments',(select count(*) from appointments where eat(requested_for) between d1 and d2)),
  ('Appointments completed',(select count(*) from appointments where status='completed' and eat(requested_for) between d1 and d2)),
  ('Referrals made',(select count(*) from referrals where eat(created_at) between d1 and d2)),
  ('Referrals made and completed',(select count(*) from referrals where status='completed' and eat(created_at) between d1 and d2))) t(m,v)
 where has_role('dewel_admin','programme_coordinator') $$;
create function enrolment_trend() returns table(month text,value bigint) language sql stable security definer set search_path=public as $$
 select to_char(eat(created_at),'YYYY-MM'),count(*) from participants where has_role('dewel_admin','programme_coordinator') group by 1 order by 1 desc limit 12 $$;
revoke execute on function period_stats(date,date), enrolment_trend() from public,anon;
grant execute on function period_stats(date,date), enrolment_trend() to authenticated;
create or replace function on_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb := new.raw_user_meta_data;
begin
 if m ? 'consent_version' then
  insert into participants(user_id,full_name,phone,date_of_birth,gender,address,city,region,occupation,emergency_name,emergency_phone,consent_version)
  values(new.id,m->>'full_name',m->>'phone',(m->>'date_of_birth')::date,nullif(m->>'gender',''),m->>'address',m->>'city',m->>'region',m->>'occupation',m->>'emergency_name',m->>'emergency_phone',m->>'consent_version');
  insert into user_roles values(new.id,'participant');
 elsif m ? 'staff_role' then
  insert into staff_requests(user_id,full_name,role) values(new.id,m->>'full_name',(m->>'staff_role')::app_role);
 end if;
 return new;
end $$;
alter table followups add responsible uuid references staff;
grant update(responsible) on followups to authenticated;
alter table announcements add audience text not null default 'all' check(audience in ('all','participants','staff')), add recipient uuid;
grant insert(audience,recipient) on announcements to authenticated;
drop policy r on announcements;
create policy r on announcements for select to authenticated using(has_role('dewel_admin') or (not is_blocked() and (recipient=auth.uid() or (recipient is null and
 (audience='all' or (audience='participants' and has_role('participant')) or (audience='staff' and has_role('clinical_coordinator','clinician','nurse','programme_coordinator')))))));
create table notification_preferences(user_id uuid primary key references auth.users, sms boolean not null default false, email boolean not null default false, whatsapp boolean not null default false, language text not null default 'en' check(language in ('en','am','om')));
alter table notification_preferences enable row level security;
revoke all on notification_preferences from anon,authenticated;
grant select,insert,update on notification_preferences to authenticated;
create policy own on notification_preferences for all using(user_id=auth.uid()) with check(user_id=auth.uid());
-- DEWEL's clinical leadership writes the questions; none are pre-filled
create table questions(id bigint generated always as identity primary key, prompt text not null check(length(trim(prompt))>4), active boolean not null default true);
alter table questions enable row level security;
revoke all on questions from anon,authenticated;
grant select, insert(prompt), update(active) on questions to authenticated;
create policy r on questions for select using(true);
create policy i on questions for insert with check(has_role('clinical_coordinator'));
create policy u on questions for update using(has_role('clinical_coordinator'));
alter table referrals add appointment_at timestamptz;
grant update(appointment_at) on referrals to authenticated;
-- records who changed what and when, never the clinical content
create function log_change() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into audit_logs(actor,action,record_id) values(auth.uid(),tg_table_name||':'||lower(tg_op),new.participant_id);
 return new;
end $$;
create trigger audit after insert on clinician_assignments for each row execute function log_change();
create trigger audit after insert on health_status_history for each row execute function log_change();
create trigger audit after insert on clinical_records for each row execute function log_change();
create trigger audit after insert or update on measurements for each row execute function log_change();
create trigger audit after insert or update on referrals for each row execute function log_change();
create trigger audit after insert on medical_documents for each row execute function log_change();
alter table page_text drop constraint page_text_slug_check;
alter table page_text add constraint page_text_slug_check check(slug in ('about','services','privacy','contact'));
-- a setting only: nothing is archived or deleted automatically
create table retention_settings(id boolean primary key default true check(id), years int check(years between 1 and 100), note text check(length(note)<=1000), updated_at timestamptz not null default now());
alter table retention_settings enable row level security;
revoke all on retention_settings from anon,authenticated;
grant select,insert,update on retention_settings to authenticated;
create policy admin on retention_settings for all using(has_role('super_admin')) with check(has_role('super_admin'));
create function status_trend() returns table(month text,status text,value bigint) language sql stable security definer set search_path=public as $$
 select to_char(eat(created_at),'YYYY-MM'),h.status,count(*) from health_status_history h where has_role('dewel_admin','programme_coordinator') group by 1,2 order by 1 desc,2 limit 36 $$;
revoke execute on function status_trend() from public,anon;
grant execute on function status_trend() to authenticated;
create function care_staff() returns table(user_id uuid,full_name text) language sql stable security definer set search_path=public as $$
 select s.user_id,s.full_name from staff s where has_role('clinical_coordinator','clinician','nurse')
 and exists(select 1 from user_roles r where r.user_id=s.user_id and r.role in ('clinician','nurse')) order by 2 $$;
create function check_clinician() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.clinician_id is not null and not exists(select 1 from user_roles where user_id=new.clinician_id and role in ('clinician','nurse')) then raise exception 'Not a clinician or nurse'; end if;
 return new;
end $$;
create trigger cc before insert or update of clinician_id on appointments for each row execute function check_clinician();

-- participant sign-up is closed in the database until a super administrator opens it
create table app_flags(id boolean primary key default true check(id), registration_open boolean not null default false);
insert into app_flags default values;
alter table app_flags enable row level security;
revoke all on app_flags from anon,authenticated;
grant select,update(registration_open) on app_flags to authenticated;
create policy a on app_flags for all using(has_role('super_admin')) with check(has_role('super_admin'));
create function block_signup() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.raw_user_meta_data ? 'consent_version' and not (select registration_open from app_flags) then raise exception 'Registration is closed'; end if;
 return new;
end $$;
create trigger closed before insert on auth.users for each row execute function block_signup();

-- coordinator only: linking gives access to a record, and administrators have no clinical access
create function link_login(p uuid,target_email text) returns boolean language plpgsql security definer set search_path=public as $$
declare u uuid;
begin
 if not has_role('clinical_coordinator') then return false; end if;
 select id into u from auth.users where lower(email)=lower(target_email);
 if u is null or exists(select 1 from user_roles where user_id=u) then return false; end if;
 update participants set user_id=u where id=p and user_id is null;
 if not found then return false; end if;
 insert into user_roles values(u,'participant');
 insert into audit_logs(actor,action,record_id) values(auth.uid(),'participant:account_linked',p);
 return true;
end $$;

alter table measurements add shared boolean not null default false;
create policy own on measurements for select using(shared and error_note is null and is_own(participant_id));
create function share_measurement(m bigint) returns boolean language plpgsql security definer set search_path=public as $$
begin
 update measurements set shared=true where id=m and error_note is null and has_role('clinician') and is_assigned(participant_id);
 return found;
end $$;
create function log_view(p uuid) returns void language sql security definer set search_path=public as $$
 insert into audit_logs(actor,action,record_id) select auth.uid(),'records:viewed',p where is_care_team(p) $$;
revoke execute on function care_staff(),link_login(uuid,text),share_measurement(bigint),log_view(uuid) from public,anon;
grant execute on function care_staff(),link_login(uuid,text),share_measurement(bigint),log_view(uuid) to authenticated;

alter table withdrawal_requests add reviewed_at timestamptz;
grant update(reviewed_at) on withdrawal_requests to authenticated;
create policy u on withdrawal_requests for update using(has_role('dewel_admin'));
grant delete on announcements to authenticated;
create policy d on announcements for delete using(has_role('dewel_admin'));
grant delete on facilities to authenticated;
create policy d on facilities for delete using(has_role('dewel_admin'));
create table status_review_requests(id bigint generated always as identity primary key, participant_id uuid not null references participants,
 reason text not null check(length(trim(reason))>4), requested_by uuid not null default auth.uid(), response text check(length(response)<=1000), resolved_at timestamptz, created_at timestamptz not null default now());
create unique index one_open_review on status_review_requests(participant_id) where resolved_at is null;
alter table status_review_requests enable row level security;
revoke all on status_review_requests from anon,authenticated;
grant select,insert(participant_id,reason),update(response,resolved_at) on status_review_requests to authenticated;
create policy r on status_review_requests for select using(is_own(participant_id) or is_care_team(participant_id));
create policy i on status_review_requests for insert with check(is_own(participant_id) or is_care_team(participant_id));
create policy u on status_review_requests for update using(has_role('clinical_coordinator') or (has_role('clinician') and is_assigned(participant_id)));
create trigger audit after insert or update on status_review_requests for each row execute function log_change();
create function review_alert() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into notifications(user_id,message) select user_id,'A status review was requested.' from user_roles where role='clinical_coordinator';
 return new;
end $$;
create trigger alert after insert on status_review_requests for each row execute function review_alert();
create function enrolment_breakdown() returns table(grp text,name text,value bigint) language sql stable security definer set search_path=public as $$
 select v.g,v.n,count(*) from participants p, lateral (values ('Registration status',p.status),('Gender',coalesce(p.gender,'not given')),
 ('Region',coalesce(nullif(initcap(trim(p.region)),''),'not given'))) v(g,n) where has_role('dewel_admin','programme_coordinator') group by 1,2 order by 1,2 $$;
revoke execute on function enrolment_breakdown() from public,anon;
grant execute on function enrolment_breakdown() to authenticated;
grant update(title,body) on announcements to authenticated;
create policy u on announcements for update using(has_role('dewel_admin'));
grant update(name) on facilities to authenticated;
create policy u on facilities for update using(has_role('dewel_admin'));
create function staff_list() returns table(user_id uuid,full_name text,roles text) language sql stable security definer set search_path=public as $$
 select s.user_id,s.full_name,coalesce((select string_agg(r.role::text,', ') from user_roles r where r.user_id=s.user_id),'inactive') from staff s where has_role('dewel_admin') order by 2 $$;
create function deactivate_staff(target uuid) returns boolean language plpgsql security definer set search_path=public as $$
begin
 -- administrator accounts are managed by the super administrator only
 if not has_role('dewel_admin') or target=auth.uid() or exists(select 1 from user_roles where user_id=target and role in ('super_admin','dewel_admin')) then return false; end if;
 delete from user_roles where user_id=target and role in ('clinician','nurse','clinical_coordinator','programme_coordinator');
 if not found then return false; end if;
 insert into audit_logs(actor,action,record_id) values(auth.uid(),'staff:deactivated',target);
 return true;
end $$;
revoke execute on function staff_list(),deactivate_staff(uuid) from public,anon;
grant execute on function staff_list(),deactivate_staff(uuid) to authenticated;

-- archiving hides a participant from working lists; nothing is deleted
alter table participants add archived_at timestamptz;
grant update(archived_at) on participants to authenticated;
create function log_archive() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into audit_logs(actor,action,record_id) values(auth.uid(),case when new.archived_at is null then 'participant:restored' else 'participant:archived' end,new.id);
 return new;
end $$;
create trigger archived after update on participants for each row when (old.archived_at is distinct from new.archived_at) execute function log_archive();

-- technical flood limit, not a clinical rule
create function limit_requests() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if is_own(new.participant_id) and (select count(*) from appointments where participant_id=new.participant_id and created_at>now()-interval '1 day')>=5 then raise exception 'Too many requests today'; end if;
 return new;
end $$;
create trigger lim before insert on appointments for each row execute function limit_requests();
create function referral_performance() returns table(facility text,total bigint,attended bigint,not_attended bigint,completed bigint)
language sql stable security definer set search_path=public as $$
 select facility,count(*),count(*) filter(where status='attended'),count(*) filter(where status='not_attended'),count(*) filter(where status='completed')
 from referrals where has_role('dewel_admin','programme_coordinator') group by facility order by 2 desc $$;
revoke execute on function referral_performance() from public,anon;
grant execute on function referral_performance() to authenticated;
create or replace function programme_stats() returns table(metric text,value bigint) language sql stable security definer set search_path=public as $$
 with latest as (select distinct on (participant_id) status from health_status_history order by participant_id,id desc)
 select m,v from (values
  ('Participants',(select count(*) from participants)),
  ('Approved',(select count(*) from participants where status='approved')),
  ('Pending',(select count(*) from participants where status='pending')),
  ('Green',(select count(*) from latest where status='green')),
  ('Yellow',(select count(*) from latest where status='yellow')),
  ('Red',(select count(*) from latest where status='red')),
  ('Screening records',(select count(*) from clinical_records where kind='screening' and corrects is null)),
  ('Follow-ups done',(select count(*) from followups where completed_at is not null)),
  ('Follow-ups overdue',(select count(*) from followups where completed_at is null and due_on<current_date)),
  ('Appointments',(select count(*) from appointments)),
  ('Referrals',(select count(*) from referrals))) t(m,v)
 where has_role('dewel_admin','programme_coordinator') $$;
create function log_report(kind text) returns void language sql security definer set search_path=public as $$
 insert into audit_logs(actor,action) select auth.uid(),'report:'||left(kind,40) where exists(select 1 from user_roles where user_id=auth.uid()) $$;
revoke execute on function log_report(text) from public,anon;
grant execute on function log_report(text) to authenticated;
