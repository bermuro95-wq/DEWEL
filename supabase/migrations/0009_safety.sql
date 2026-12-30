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
