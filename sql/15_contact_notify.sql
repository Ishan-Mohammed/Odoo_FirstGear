-- FirstGear · FILE 15 · When someone sends the website contact form, the Office gets a notification. Paste in SQL Editor > RUN. Safe to re-run.
create or replace function notify_office_contact() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.source = 'website' and coalesce(new.notes,'') not like 'Signed up%' then
    insert into notifications (for_role, kind, body)
    values ('office', 'enquiry', 'New website message from ' || new.name || coalesce(' (' || nullif(new.phone,'') || ')', '') || '. Reply on WhatsApp or email from Enquiries.');
  end if;
  return new;
end $$;
drop trigger if exists enquiry_notify_office on enquiries;
create trigger enquiry_notify_office after insert on enquiries for each row execute function notify_office_contact();
select 'ok' as contact_notify_ready;
