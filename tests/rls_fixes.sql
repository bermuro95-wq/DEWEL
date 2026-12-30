reset role; update app_flags set registration_open=false; update participants set status='approved' where user_id=:'a';
do $$ declare ok boolean := false; begin
 begin insert into auth.users(id,raw_user_meta_data) values(gen_random_uuid(),'{"consent_version":"t"}'); exception when others then ok := sqlerrm='Registration is closed'; end;
 assert ok, 'sign-up not blocked'; end $$;
insert into auth.users(id,email) values('00000000-0000-4000-8000-000000000013','walkin@x.test');
set role authenticated; set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert not link_login((select id from participants where full_name='Walk In'),'walkin@x.test'), 'admin linked'; end $$;
set test.uid='00000000-0000-4000-8000-000000000012';
do $$ declare ok boolean := false; begin
 assert link_login((select id from participants where full_name='Walk In'),'walkin@x.test'), 'link failed';
 begin update appointments set clinician_id='00000000-0000-4000-8000-000000000009'; exception when others then ok := sqlerrm='Not a clinician or nurse'; end;
 assert ok, 'non-clinician assigned'; end $$;
set test.uid=:'doc';
do $$ begin assert share_measurement((select max(id) from measurements where error_note is null)), 'share failed'; end $$;
set test.uid=:'a';
do $$ begin assert (select count(*) from measurements)=1, 'participant measurements'; end $$;
\echo FIX TESTS PASSED
