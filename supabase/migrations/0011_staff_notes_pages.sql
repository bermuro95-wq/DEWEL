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
