-- 16: PARENT PROGRESS LINK
-- Office creates a private link for each learner. The parent opens it with no login and sees a live,
-- read-only progress report. The link holds a long random token; nothing else in the database is exposed.

alter table learners add column if not exists parent_token text unique;

-- OFFICE: get (or create) the parent link token for one learner. p_new = true makes a fresh token and kills the old link.
create or replace function parent_link(p_learner text, p_new boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if coalesce(my_role(), '') <> 'office' then raise exception 'Only the front office can make parent links.'; end if;
  select parent_token into t from learners where id = p_learner;
  if not found then raise exception 'This learner is not saved in the database yet.'; end if;
  if t is null or p_new then
    t := replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    update learners set parent_token = t where id = p_learner;
  end if;
  return t;
end $$;
revoke all on function parent_link(text, boolean) from public, anon;
grant execute on function parent_link(text, boolean) to authenticated;

-- PARENT: read-only report for one token. Works without login. Returns null for a wrong or revoked token.
create or replace function parent_report(p_token text)
returns json language plpgsql stable security definer set search_path = public as $$
declare l learners; c courses; i instructors; out json;
begin
  if p_token is null or length(p_token) < 20 then return null; end if;
  select * into l from learners where parent_token = p_token;
  if not found then return null; end if;
  select * into c from courses where id = l.course_id;
  select * into i from instructors where id = l.instr_id;
  select json_build_object(
    'name', l.name, 'parent', l.parent, 'course', c.name, 'course_lessons', c.lessons, 'vehicle', l.vehicle,
    'instructor', i.name, 'stage', l.stage, 'test_date', l.test_date, 'll_issue', l.ll_issue, 'joined', l.joined,
    'fee', l.fee, 'paid', l.paid, 'now', now(),
    'lessons', coalesce((
      select json_agg(json_build_object(
        'day', x.day, 'start', x.start_min, 'dur', x.dur, 'status', x.status, 'note', x.note, 'stars', x.stars,
        'instructor', (select name from instructors where id = x.instr_id)
      ) order by x.day, x.start_min)
      from lessons x where x.learner_id = l.id and x.status <> 'cancelled'), '[]'::json)
  ) into out;
  return out;
end $$;
revoke all on function parent_report(text) from public;
grant execute on function parent_report(text) to anon, authenticated;
