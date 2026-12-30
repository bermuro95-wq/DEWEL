reset role;
insert into auth.users(id) values('00000000-0000-4000-8000-000000000012');
insert into user_roles values('00000000-0000-4000-8000-000000000012','clinical_coordinator');
set role authenticated; set test.uid='00000000-0000-4000-8000-000000000012';
insert into questions(prompt) values('Test question one');
set test.uid=:'b';
do $$ begin insert into questions(prompt) values('Not allowed'); raise exception 'FAIL question'; exception when insufficient_privilege then null; end $$;
set test.uid=:'doc';
update referrals set appointment_at=now();
set test.uid=:'a';
update referrals set appointment_at=null;
reset role;
do $$ begin assert exists(select 1 from referrals where appointment_at is not null), 'referral date'; end $$;
\echo QUESTION TESTS PASSED
