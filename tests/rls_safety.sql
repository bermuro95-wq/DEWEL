set test.uid=:'doc';
insert into health_status_history(participant_id,status,explanation) select id,'red','urgent review' from participants;
do $$ begin assert (select count(*) from followups where from_status and due_on is null)=1, 'no task';
 assert exists(select 1 from notifications where message like 'Red%'), 'no alert'; end $$;
insert into clinical_records(participant_id,kind,visibility,body,corrects) select participant_id,'history','participant','fixed text',id from clinical_records where visibility='internal' limit 1;
do $$ begin assert (select visibility from clinical_records where corrects is not null)='internal', 'correction leaked'; end $$;
reset role; update participants set status='suspended';
set role authenticated; set test.uid=:'a';
do $$ begin assert (select count(*) from health_status_history)+(select count(*) from notifications)+(select count(*) from clinical_records)+(select count(*) from followups)=0, 'suspended still reads';
 assert not update_profile('+251922222222','','','','','',''), 'suspended edits'; end $$;
\echo SAFETY TESTS PASSED
