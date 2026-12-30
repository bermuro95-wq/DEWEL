create table announcements(id bigint generated always as identity primary key, title text not null check(length(trim(title))>2), body text not null check(length(trim(body))>2), created_at timestamptz not null default now());
create table contact_messages(id bigint generated always as identity primary key, name text not null check(length(name) between 2 and 100), email text not null check(length(email)<=200), phone text check(length(phone)<=20),
 subject text not null check(length(subject) between 3 and 150), message text not null check(length(message) between 10 and 3000), created_at timestamptz not null default now());
create table withdrawal_requests(id bigint generated always as identity primary key, participant_id uuid not null unique references participants, reason text check(length(reason)<=2000), created_at timestamptz not null default now());
alter table announcements enable row level security;
alter table contact_messages enable row level security;
alter table withdrawal_requests enable row level security;
revoke all on announcements,contact_messages,withdrawal_requests from anon,authenticated;
grant select on announcements,contact_messages,withdrawal_requests to authenticated;
grant insert(title,body) on announcements to authenticated;
grant insert(name,email,phone,subject,message) on contact_messages to anon,authenticated;
grant insert(participant_id,reason) on withdrawal_requests to authenticated;
create policy r on announcements for select to authenticated using(true);
create policy i on announcements for insert with check(has_role('dewel_admin'));
create policy i on contact_messages for insert with check(true);
create policy r on contact_messages for select using(has_role('dewel_admin'));
create policy r on withdrawal_requests for select using(has_role('dewel_admin') or exists(select 1 from participants p where p.id=participant_id and p.user_id=auth.uid()));
create policy i on withdrawal_requests for insert with check(exists(select 1 from participants p where p.id=participant_id and p.user_id=auth.uid()));
-- basic global flood limit
create function limit_contact() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if (select count(*) from contact_messages where created_at>now()-interval '10 minutes')>=20 then raise exception 'Too many messages'; end if;
 return new;
end $$;
create trigger l before insert on contact_messages for each row execute function limit_contact();
