create table clinical_records(id bigint generated always as identity primary key, participant_id uuid not null references participants,
 kind text not null check(kind in ('history','surgery','allergy','medication','family_history','screening','wellbeing','assessment','note')),
 visibility text not null default 'team' check(visibility in ('internal','team','participant')),
 body text not null check(length(trim(body))>2), author uuid not null default auth.uid(), created_at timestamptz not null default now());
create table measurements(id bigint generated always as identity primary key, participant_id uuid not null references participants,
 systolic int check(systolic>0), diastolic int check(diastolic>0), glucose_mg_dl numeric check(glucose_mg_dl>0),
 height_cm numeric check(height_cm>0), weight_kg numeric check(weight_kg>0),
 bmi numeric generated always as (round(weight_kg/((height_cm/100)*(height_cm/100)),1)) stored,
 author uuid not null default auth.uid(), created_at timestamptz not null default now());
create table referrals(id uuid primary key default gen_random_uuid(), participant_id uuid not null references participants,
 facility text not null check(length(trim(facility))>2), reason text not null check(length(trim(reason))>2),
 status text not null default 'created' check(status in ('created','attended','not_attended','completed')),
 referred_by uuid not null default auth.uid(), created_at timestamptz not null default now());

alter table clinical_records enable row level security;
alter table measurements enable row level security;
alter table referrals enable row level security;
revoke all on clinical_records,measurements,referrals from anon,authenticated;
grant select on clinical_records,measurements,referrals to authenticated;
grant insert(participant_id,kind,visibility,body) on clinical_records to authenticated;
grant insert(participant_id,systolic,diastolic,glucose_mg_dl,height_cm,weight_kg) on measurements to authenticated;
grant insert(participant_id,facility,reason), update(status) on referrals to authenticated;
create policy r on clinical_records for select using((visibility='participant' and is_own(participant_id))
 or (is_care_team(participant_id) and (visibility<>'internal' or has_role('clinician','clinical_coordinator'))));
create policy i on clinical_records for insert with check(is_assigned(participant_id) and (has_role('clinician') or (kind<>'note' and visibility='team')));
create policy r on measurements for select using(is_care_team(participant_id));
create policy i on measurements for insert with check(is_assigned(participant_id));
create policy r on referrals for select using(is_own(participant_id) or is_care_team(participant_id));
create policy i on referrals for insert with check(has_role('clinician') and is_assigned(participant_id));
create policy u on referrals for update using(has_role('clinician','clinical_coordinator') and is_care_team(participant_id));
