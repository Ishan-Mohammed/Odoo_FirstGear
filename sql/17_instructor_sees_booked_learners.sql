-- 17: an instructor can see any learner who has booked a lesson with them
-- Problem: a brand-new learner has no "usual instructor", so the old rule hid them from the instructor
--          and their booked lesson never showed up on the instructor's screen.
-- A helper function is used (not a direct sub-query) so the rules do not loop into each other.

create or replace function instr_has_learner(p_learner text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from lessons where learner_id = p_learner and instr_id = my_ref())
$$;
grant execute on function instr_has_learner(text) to authenticated;

drop policy if exists "instructor reads own learners" on learners;
create policy "instructor reads own learners" on learners for select
  using (my_role() = 'instructor' and (instr_id = my_ref() or instr_has_learner(id)));
