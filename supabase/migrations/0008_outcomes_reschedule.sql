alter table referrals add outcome text check(length(outcome)<=2000);
grant update(outcome) on referrals to authenticated;
grant update(requested_for) on appointments to authenticated;
