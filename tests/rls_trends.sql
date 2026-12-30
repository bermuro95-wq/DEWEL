set role authenticated; set test.uid=:'boss';
insert into retention_settings(note) values('Pending DEWEL decision');
set test.uid=:'b';
do $$ begin assert (select count(*) from retention_settings)+(select count(*) from status_trend())=0, 'participant sees settings or trend'; end $$;
set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert (select count(*) from status_trend())>0, 'no trend'; end $$;
\echo TREND TESTS PASSED
