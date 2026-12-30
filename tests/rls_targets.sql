set test.uid='00000000-0000-4000-8000-000000000009';
insert into announcements(title,body,recipient) values('Private','for one person',:'b');
insert into announcements(title,body,audience) values('Team','staff only','staff');
set test.uid=:'b';
do $$ begin assert (select string_agg(title,',') from announcements where title in ('Private','Team'))='Private', 'participant audience'; end $$;
set test.uid=:'doc';
do $$ begin assert (select string_agg(title,',') from announcements where title in ('Private','Team'))='Team', 'staff audience'; end $$;
update followups set responsible=:'doc';
do $$ begin assert exists(select 1 from followups where responsible is not null), 'responsible'; end $$;
reset role;
insert into auth.users(id,raw_user_meta_data) values('00000000-0000-4000-8000-000000000011','{"consent_version":"t","full_name":"Full Details","phone":"+251944444444","date_of_birth":"1995-01-01","city":"Test City"}');
do $$ begin assert exists(select 1 from participants where city='Test City'), 'details lost'; end $$;
\echo TARGET TESTS PASSED
