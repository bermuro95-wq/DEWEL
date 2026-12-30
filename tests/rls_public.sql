reset role; set role anon;
insert into contact_messages(name,email,subject,message) values('Test','t@example.com','Hello','A test message');
do $$ begin perform 1 from contact_messages; raise exception 'FAIL anon read'; exception when insufficient_privilege then null; end $$;
reset role; set role authenticated; set test.uid=:'a';
do $$ begin assert (select count(*) from contact_messages)=0, 'participant reads inbox'; end $$;
do $$ begin insert into announcements(title,body) values('Bad','not allowed'); raise exception 'FAIL announce'; exception when insufficient_privilege then null; end $$;
insert into withdrawal_requests(participant_id) select id from participants;
set test.uid=:'b';
do $$ begin assert (select count(*) from withdrawal_requests)=0, 'sees other withdrawal'; end $$;
\echo PUBLIC TESTS PASSED
