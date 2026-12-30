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
