set role authenticated; set test.uid=:'b';
insert into notification_preferences(user_id,sms) values(:'b',true);
do $$ begin insert into notification_preferences(user_id) values('00000000-0000-4000-8000-00000000000a'); raise exception 'FAIL other prefs'; exception when insufficient_privilege then null; end $$;
set test.uid=:'doc';
do $$ begin assert (select count(*) from notification_preferences)=0, 'prefs leaked'; end $$;
\echo PREFERENCE TESTS PASSED
