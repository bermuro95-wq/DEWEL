reset role; set role anon;
do $$ begin insert into posts(kind,title,body) values('news','Bad','not allowed'); raise exception 'FAIL anon post'; exception when insufficient_privilege then null; end $$;
reset role; set role authenticated; set test.uid='00000000-0000-4000-8000-00000000000f';
insert into staff_messages(recipient,body) values('00000000-0000-4000-8000-00000000000f','test note');
set test.uid=:'a';
do $$ begin insert into facilities(name) values('Not allowed'); raise exception 'FAIL facility'; exception when insufficient_privilege then null; end $$;
do $$ begin assert (select count(*) from staff_messages)+(select count(*) from staff)=0, 'participant sees staff data'; end $$;
\echo CONTENT TESTS PASSED
