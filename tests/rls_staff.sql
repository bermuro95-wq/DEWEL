reset role;
update auth.users set email='boss@x.test' where id=:'boss';
insert into auth.users(id,email) values('00000000-0000-4000-8000-00000000000f','new@x.test');
set role authenticated; set test.uid=:'boss';
do $$ begin assert set_staff_role('new@x.test','nurse','New Nurse',true), 'grant failed';
 assert not set_staff_role('boss@x.test','clinician','Boss',true), 'self grant'; end $$;
set test.uid=:'a';
do $$ begin assert not set_staff_role('new@x.test','clinician','No',true), 'participant granted role';
 assert update_profile('+251911111111','','','','','',''), 'profile failed'; end $$;
\echo STAFF TESTS PASSED
