-- DEWEL's clinical leadership writes the questions; none are pre-filled
create table questions(id bigint generated always as identity primary key, prompt text not null check(length(trim(prompt))>4), active boolean not null default true);
alter table questions enable row level security;
revoke all on questions from anon,authenticated;
grant select, insert(prompt), update(active) on questions to authenticated;
create policy r on questions for select using(true);
create policy i on questions for insert with check(has_role('clinical_coordinator'));
create policy u on questions for update using(has_role('clinical_coordinator'));
alter table referrals add appointment_at timestamptz;
grant update(appointment_at) on referrals to authenticated;
