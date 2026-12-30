set role authenticated; set test.uid=:'a';
insert into status_review_requests(participant_id,reason) select id,'please review' from participants;
update status_review_requests set response='self';
do $$ begin assert (select response from status_review_requests) is null, 'self answered'; end $$;
set test.uid=:'b';
do $$ begin assert (select count(*) from status_review_requests)+(select count(*) from enrolment_breakdown())=0, 'participant leak'; end $$;
set test.uid=:'doc';
update status_review_requests set response='seen', resolved_at=now();
do $$ begin assert (select response from status_review_requests)='seen', 'clinician answer'; end $$;
set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert (select count(*) from enrolment_breakdown())>0, 'no breakdown'; end $$;
\echo REVIEW TESTS PASSED
