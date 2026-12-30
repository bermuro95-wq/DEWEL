set test.uid=:'doc';
insert into referrals(participant_id,facility,reason) select id,'Test clinic','test reason' from participants;
update referrals set outcome='seen';
set test.uid=:'a';
update referrals set outcome='changed';
do $$ begin assert (select outcome from referrals)='seen', 'participant edited outcome'; end $$;
do $$ begin update appointments set requested_for=now()+interval '1 day'; raise exception 'FAIL move'; exception when insufficient_privilege then null; end $$;
\echo FOLLOW-ON TESTS PASSED
