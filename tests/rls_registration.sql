reset role;
insert into auth.users(id) values('00000000-0000-4000-8000-000000000009');
insert into user_roles values('00000000-0000-4000-8000-000000000009','dewel_admin');
update participants set status='approved' where user_id=:'b';
set role authenticated; set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert register_for('Walk In','+251933333333','1980-01-01','female'), 'admin register'; end $$;
update participants set status='correction_requested', review_note='check name' where user_id='00000000-0000-4000-8000-00000000000b';
set test.uid=:'b';
do $$ begin assert not register_for('No','+251933333333','1980-01-01',''), 'participant registered others';
 assert resubmit('Test Person','1990-01-01','male'), 'resubmit';
 assert (select status from participants)='pending', 'not pending'; end $$;
insert into storage.objects values('identity',:'b'||'/photo.png');
do $$ begin insert into storage.objects values('identity','00000000-0000-4000-8000-00000000000a/photo.png'); raise exception 'FAIL foreign folder'; exception when insufficient_privilege then null; end $$;
set test.uid=:'doc';
do $$ begin assert (select count(*) from storage.objects where bucket_id='identity')=0, 'clinician sees ID files'; end $$;
reset role;
insert into health_status_history(participant_id,status,explanation,set_by) select id,'green','fine today',gen_random_uuid() from participants where user_id is null;
\echo REGISTRATION TESTS PASSED
