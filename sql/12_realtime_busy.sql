-- FirstGear · FILE 12 · Instant updates: live lesson changes + "which slots are taken" for learners. Paste in SQL Editor > RUN. Safe to re-run.

-- 1) Learners may see WHICH slots are busy (instructor, car, time) but never who booked them.
create or replace function busy_slots(p_from date)
returns table (instr_id text, vehicle_id text, day date, start_min int, dur int)
language sql stable security definer set search_path = public as $$
  select l.instr_id, l.vehicle_id, l.day, l.start_min, l.dur
    from lessons l
   where l.day >= p_from and l.status in ('upcoming','done','late')
     and l.learner_id is distinct from my_ref();
$$;
grant execute on function busy_slots(date) to authenticated;

-- 2) Turn on Realtime for the tables that need to update screens instantly.
do $$
declare t text;
begin
  foreach t in array array['lessons','payments','learners','enquiries','notifications'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

select 'ok' as realtime_ready, (select count(*) from pg_publication_tables where pubname='supabase_realtime' and schemaname='public') as live_tables;
