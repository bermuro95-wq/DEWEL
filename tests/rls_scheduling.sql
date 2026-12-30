reset role;
insert into clinician_assignments(participant_id,clinician_id) select id,:'doc' from participants where user_id=:'a';
set role authenticated;
set test.uid=:'doc';
insert into followups(participant_id,due_on,method) select id,current_date,'online' from participants;
set test.uid=:'b';
do $$ begin assert (select count(*) from followups)=0, 'sees other follow-ups'; end $$;
set test.uid=:'a';
do $$ declare f uuid := (select id from followups); begin
 assert not complete_followup(f), 'participant completed own';
 assert submit_followup(f,'ok'), 'submit failed'; end $$;
insert into appointments(participant_id,requested_for,reason) select id,now(),'Check up' from participants;
do $$ begin update appointments set status='confirmed'; raise exception 'FAIL confirm'; exception when insufficient_privilege then null; end $$;
set test.uid=:'doc';
do $$ begin assert complete_followup((select id from followups)), 'complete failed';
 assert (select count(*) from followups where due_on=current_date+14)=1, 'no next follow-up'; end $$;
\echo SCHEDULING TESTS PASSED
