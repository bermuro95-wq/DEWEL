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
