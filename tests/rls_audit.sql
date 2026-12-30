set role authenticated;
set test.uid=:'doc';
insert into measurements(participant_id,weight_kg) select id,70 from participants;
set test.uid=:'boss';
do $$ begin assert exists(select 1 from audit_logs where action='measurements:insert'), 'not logged'; end $$;
set test.uid=:'b';
do $$ begin assert (select count(*) from audit_logs)=0, 'participant reads log'; end $$;
\echo ACTIVITY LOG TESTS PASSED
