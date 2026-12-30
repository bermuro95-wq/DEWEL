reset role; insert into staff values(:'doc','Doc') on conflict do nothing;
set role authenticated; set test.uid=:'doc';
update appointments set clinician_id=:'doc';
do $$ begin assert exists(select 1 from appointments where clinician_id is not null), 'assign failed'; end $$;
set test.uid=:'b';
do $$ begin assert (select count(*) from period_stats('2000-01-01','2100-01-01'))=0, 'participant sees report';
 assert (select count(*) from staff)=0, 'staff names leaked'; end $$;
set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert (select value from period_stats('2000-01-01','2100-01-01') where metric='Enrolments')>=3, 'bad count'; end $$;
\echo DAILY TESTS PASSED
