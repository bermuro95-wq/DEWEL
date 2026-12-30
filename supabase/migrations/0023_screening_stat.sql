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
