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
