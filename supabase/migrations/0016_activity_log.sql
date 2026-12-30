-- records who changed what and when, never the clinical content
create function log_change() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into audit_logs(actor,action,record_id) values(auth.uid(),tg_table_name||':'||lower(tg_op),new.participant_id);
 return new;
end $$;
create trigger audit after insert on clinician_assignments for each row execute function log_change();
create trigger audit after insert on health_status_history for each row execute function log_change();
create trigger audit after insert on clinical_records for each row execute function log_change();
create trigger audit after insert or update on measurements for each row execute function log_change();
create trigger audit after insert or update on referrals for each row execute function log_change();
create trigger audit after insert on medical_documents for each row execute function log_change();
