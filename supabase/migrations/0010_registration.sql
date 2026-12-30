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
