set role authenticated; set test.uid=:'b';
do $$ begin assert (select count(*) from referral_performance())=0, 'participant sees performance'; end $$;
set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert (select sum(total) from referral_performance())>0, 'no data'; end $$;
\echo PERFORMANCE TESTS PASSED
