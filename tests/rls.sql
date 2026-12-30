update app_flags set registration_open=true;
\set a '00000000-0000-4000-8000-00000000000a'
\set b '00000000-0000-4000-8000-00000000000b'
\set doc '00000000-0000-4000-8000-00000000000d'
\set boss '00000000-0000-4000-8000-00000000000e'
insert into auth.users select x::uuid,'{"consent_version":"t","full_name":"Test Person","phone":"+251900000000","date_of_birth":"1990-01-01"}' from unnest(array[:'a',:'b']) x;
insert into auth.users(id) values(:'doc'),(:'boss');
insert into user_roles values(:'doc','clinician'),(:'boss','super_admin');
update participants set status='approved';
set role authenticated;
set test.uid=:'a';
do $$ begin assert (select count(*) from participants)=1, 'participant sees others'; end $$;
do $$ begin update participants set dewel_id='X'; raise exception 'FAIL id edit'; exception when insufficient_privilege then null; end $$;
set test.uid=:'doc';
do $$ begin assert (select count(*) from participants)=0, 'unassigned clinician sees data'; end $$;
do $$ begin insert into health_status_history(participant_id,status,explanation) values(gen_random_uuid(),'red','not allowed'); raise exception 'FAIL status'; exception when insufficient_privilege then null; end $$;
set test.uid=:'boss';
do $$ begin assert (select count(*) from participants)+(select count(*) from health_status_history)=0, 'super admin sees data'; end $$;
\echo RLS TESTS PASSED
