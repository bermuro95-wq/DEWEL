set test.uid=:'doc';
insert into storage.objects select 'medical', id||'/x.pdf' from participants;
insert into medical_documents(participant_id,path,title) select id,id||'/x.pdf','Lab result' from participants;
do $$ begin insert into storage.objects values('medical','other/x.pdf'); raise exception 'FAIL upload'; exception when insufficient_privilege then null; end $$;
insert into health_status_history(participant_id,status,explanation) select id,'green','reviewed today' from participants;
set test.uid=:'a';
do $$ begin assert (select count(*) from storage.objects)=0, 'unshared file visible';
 assert (select count(*) from programme_stats())=0, 'participant sees stats';
 assert (select count(*) from notifications)=1, 'no notification'; end $$;
set test.uid=:'boss';
do $$ begin assert (select count(*) from medical_documents)+(select count(*) from storage.objects)=0, 'super admin sees files'; end $$;
\echo DOCUMENT TESTS PASSED
