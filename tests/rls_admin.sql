reset role; update participants set status='approved' where user_id=:'b';
set role authenticated; set test.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert (select count(*) from staff_list())>0, 'no list'; assert deactivate_staff('00000000-0000-4000-8000-000000000010'), 'deactivate';
 assert not deactivate_staff('00000000-0000-4000-8000-000000000009'), 'self'; end $$;
update participants set archived_at=now() where full_name='Walk In';
do $$ begin assert exists(select 1 from participants where archived_at is not null), 'archive'; end $$;
set test.uid=:'b';
do $$ declare ok boolean := false; begin
 assert (select count(*) from staff_list())=0 and not deactivate_staff('00000000-0000-4000-8000-00000000000d'), 'participant manages staff';
 begin for i in 1..6 loop insert into appointments(participant_id,requested_for,reason) select id,now(),'Check up' from participants; end loop;
 exception when others then ok := sqlerrm='Too many requests today'; end;
 assert ok, 'no limit'; end $$;
\echo ADMIN TESTS PASSED
