create table status_review_requests(id bigint generated always as identity primary key, participant_id uuid not null references participants,
 reason text not null check(length(trim(reason))>4), requested_by uuid not null default auth.uid(), response text check(length(response)<=1000), resolved_at timestamptz, created_at timestamptz not null default now());
create unique index one_open_review on status_review_requests(participant_id) where resolved_at is null;
alter table status_review_requests enable row level security;
revoke all on status_review_requests from anon,authenticated;
grant select,insert(participant_id,reason),update(response,resolved_at) on status_review_requests to authenticated;
create policy r on status_review_requests for select using(is_own(participant_id) or is_care_team(participant_id));
create policy i on status_review_requests for insert with check(is_own(participant_id) or is_care_team(participant_id));
create policy u on status_review_requests for update using(has_role('clinical_coordinator') or (has_role('clinician') and is_assigned(participant_id)));
create trigger audit after insert or update on status_review_requests for each row execute function log_change();
create function review_alert() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into notifications(user_id,message) select user_id,'A status review was requested.' from user_roles where role='clinical_coordinator';
 return new;
end $$;
create trigger alert after insert on status_review_requests for each row execute function review_alert();
create function enrolment_breakdown() returns table(grp text,name text,value bigint) language sql stable security definer set search_path=public as $$
 select v.g,v.n,count(*) from participants p, lateral (values ('Registration status',p.status),('Gender',coalesce(p.gender,'not given')),
 ('Region',coalesce(nullif(initcap(trim(p.region)),''),'not given'))) v(g,n) where has_role('dewel_admin','programme_coordinator') group by 1,2 order by 1,2 $$;
revoke execute on function enrolment_breakdown() from public,anon;
grant execute on function enrolment_breakdown() to authenticated;
grant update(title,body) on announcements to authenticated;
create policy u on announcements for update using(has_role('dewel_admin'));
grant update(name) on facilities to authenticated;
create policy u on facilities for update using(has_role('dewel_admin'));
