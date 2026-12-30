create function referral_performance() returns table(facility text,total bigint,attended bigint,not_attended bigint,completed bigint)
language sql stable security definer set search_path=public as $$
 select facility,count(*),count(*) filter(where status='attended'),count(*) filter(where status='not_attended'),count(*) filter(where status='completed')
 from referrals where has_role('dewel_admin','programme_coordinator') group by facility order by 2 desc $$;
revoke execute on function referral_performance() from public,anon;
grant execute on function referral_performance() to authenticated;
