set role authenticated; set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert exists(select 1 from programme_stats() where metric='Screening records'), 'no screening count'; end $$;
set test.uid=:'b';
do $$ begin assert (select count(*) from programme_stats())=0, 'participant sees stats'; end $$;
\echo STATS TESTS PASSED
