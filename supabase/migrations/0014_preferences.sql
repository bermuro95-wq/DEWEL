create table notification_preferences(user_id uuid primary key references auth.users, sms boolean not null default false, email boolean not null default false, whatsapp boolean not null default false, language text not null default 'en' check(language in ('en','am','om')));
alter table notification_preferences enable row level security;
revoke all on notification_preferences from anon,authenticated;
grant select,insert,update on notification_preferences to authenticated;
create policy own on notification_preferences for all using(user_id=auth.uid()) with check(user_id=auth.uid());
