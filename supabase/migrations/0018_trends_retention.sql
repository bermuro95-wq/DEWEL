-- a setting only: nothing is archived or deleted automatically
create table retention_settings(id boolean primary key default true check(id), years int check(years between 1 and 100), note text check(length(note)<=1000), updated_at timestamptz not null default now());
alter table retention_settings enable row level security;
revoke all on retention_settings from anon,authenticated;
grant select,insert,update on retention_settings to authenticated;
create policy admin on retention_settings for all using(has_role('super_admin')) with check(has_role('super_admin'));
create function status_trend() returns table(month text,status text,value bigint) language sql stable security definer set search_path=public as $$
 select to_char(eat(created_at),'YYYY-MM'),h.status,count(*) from health_status_history h where has_role('dewel_admin','programme_coordinator') group by 1,2 order by 1 desc,2 limit 36 $$;
revoke execute on function status_trend() from public,anon;
grant execute on function status_trend() to authenticated;
