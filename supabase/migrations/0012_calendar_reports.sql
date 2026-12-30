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
