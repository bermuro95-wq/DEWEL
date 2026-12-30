alter table page_text drop constraint page_text_slug_check;
alter table page_text add constraint page_text_slug_check check(slug in ('about','services','privacy','contact'));
