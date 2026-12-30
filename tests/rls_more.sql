reset role;
insert into auth.users(id,raw_user_meta_data) values('00000000-0000-4000-8000-000000000010','{"staff_role":"nurse","full_name":"Applicant"}');
do $$ begin assert not exists(select 1 from user_roles where user_id='00000000-0000-4000-8000-000000000010'), 'role before approval'; end $$;
set role authenticated; set test.uid='00000000-0000-4000-8000-000000000010';
do $$ begin assert not decide_staff('00000000-0000-4000-8000-000000000010',true), 'self approval'; end $$;
set test.uid=:'boss';
do $$ begin assert decide_staff('00000000-0000-4000-8000-000000000010',true), 'approval'; end $$;
set test.uid=:'doc';
insert into followup_notes(followup_id,note) select id,'called today' from followups limit 1;
set test.uid=:'b';
do $$ begin assert (select count(*) from followup_notes)=0, 'participant reads notes'; end $$;
do $$ begin insert into page_text(slug,body) values('about','hack'); raise exception 'FAIL page'; exception when insufficient_privilege then null; end $$;
\echo MORE TESTS PASSED
