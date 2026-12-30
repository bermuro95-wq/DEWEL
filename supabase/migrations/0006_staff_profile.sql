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
