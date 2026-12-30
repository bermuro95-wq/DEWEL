set test.uid=:'doc';
insert into clinical_records(participant_id,kind,visibility,body) select id,'note',v,'test note' from participants, unnest(array['internal','participant']) v;
insert into measurements(participant_id,height_cm,weight_kg) select id,200,80 from participants;
do $$ begin assert (select bmi from measurements)=20, 'bmi'; end $$;
set test.uid=:'a';
do $$ begin assert (select count(*) from clinical_records)=1, 'internal note leaked';
 assert (select count(*) from measurements)=0, 'measurement leaked'; end $$;
set test.uid=:'b';
do $$ begin assert (select count(*) from clinical_records)=0, 'other participant leak'; end $$;
set test.uid=:'boss';
do $$ begin assert (select count(*) from clinical_records)=0, 'super admin leak'; end $$;
\echo CLINICAL TESTS PASSED
