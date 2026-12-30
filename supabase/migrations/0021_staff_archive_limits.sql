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
