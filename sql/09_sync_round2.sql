-- FirstGear · FILE 9 · Round 2 sync: keeps "paid" in step with payments, lets learners pay and tell the office.
-- Paste in SQL Editor > New query and click RUN. Safe to run more than once.

-- every new payment adds itself to the learner's paid total (so the app never has to do the sum)
create or replace function bump_paid() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update learners set paid = paid + new.amount where id = new.learner_id;
  return new;
end $$;
drop trigger if exists payments_bump_paid on payments;
create trigger payments_bump_paid after insert on payments for each row execute function bump_paid();

-- a learner may record their own online payment, and tell the office about it
drop policy if exists "learner pays own" on payments;
create policy "learner pays own" on payments for insert to authenticated with check (my_role() = 'learner' and learner_id = my_ref());
drop policy if exists "learner tells office" on notifications;
create policy "learner tells office" on notifications for insert to authenticated with check (my_role() = 'learner' and for_role = 'office');

select 'ok' as round2_sql;
