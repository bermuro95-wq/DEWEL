set role authenticated; set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin perform log_report('programme'); end $$;
set test.uid=:'boss';
do $$ begin assert exists(select 1 from audit_logs where action='report:programme'), 'report not logged'; end $$;
\echo REPORT LOG TESTS PASSED
