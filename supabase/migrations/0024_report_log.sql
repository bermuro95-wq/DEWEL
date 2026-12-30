create function log_report(kind text) returns void language sql security definer set search_path=public as $$
 insert into audit_logs(actor,action) select auth.uid(),'report:'||left(kind,40) where exists(select 1 from user_roles where user_id=auth.uid()) $$;
revoke execute on function log_report(text) from public,anon;
grant execute on function log_report(text) to authenticated;
