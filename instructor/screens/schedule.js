import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as LR from '../../learner/rules.js';
import { TODAY } from '../../learner/seed.js';
import { ic, esc, toast, sheet, stateBox, $, $$ } from '../../learner/ui.js';
import { lessonRow, bindLessons } from './shared.js';

const V = { mode: 'day', sel: TODAY, mon: null };

export default {
  title: 'Schedule',
  render() {
    const me = A.me(); const w = A.getWeek(me.id, V.mon);
    if (!w.days.some((d) => d.date === V.sel)) V.sel = w.days[0].date >= TODAY ? w.days[0].date : TODAY;
    const dots = (n) => `<span class="dots3" aria-hidden="true">${Array.from({ length: Math.min(n, 5) }, () => '<i></i>').join('')}</span>`;
    const strip = `<div class="wstrip" role="group" aria-label="Pick a day">${w.days.map((d) => `<button class="wday ${d.date === V.sel ? 'is-sel' : ''} ${d.date === TODAY ? 'is-today' : ''}" data-d="${d.date}" aria-pressed="${d.date === V.sel}" aria-label="${LR.fmtDay(d.date)}, ${d.count} lessons"><small>${LR.weekday3(d.date)}</small><b>${LR.dayNum(d.date)}</b>${d.leave ? `<span class="wday__l">${ic.leave}</span>` : dots(d.count)}<small>${d.count}</small></button>`).join('')}</div>`;
    const dayList = (d) => {
      if (d.leave) return `<div class="alert alert--info">${ic.leave}<span>You are on leave on ${LR.fmtDay(d.date)}.</span></div>`;
      if (d.past) return `<div class="card"><b>${R.plural(d.count, 'lesson')} taught</b><p class="muted small">${d.hrs ? R.hrs(d.hrs) + ' h · ' + R.money(d.hrs * 300) : 'No lessons'}</p></div>`;
      if (!d.list.length) return stateBox('empty', 'No lessons', 'Nothing booked for this day.');
      const nextId = d.date === TODAY ? (A.getToday(me.id).nextL || {}).id : null;
      return `<ol class="lrows">${d.list.map((l) => lessonRow(l, nextId)).join('')}</ol>`;
    };
    const body = V.mode === 'day' ? dayList(w.days.find((d) => d.date === V.sel)) : w.days.map((d) => `<section class="wk"><p class="eyebrow eyebrow--sp">${LR.relDay(d.date)} · ${R.plural(d.count, 'lesson')}</p>${dayList(d)}</section>`).join('');
    const nextWeek = LR.addDays(w.mon, 7), prevWeek = LR.addDays(w.mon, -7);
    const html = `<div class="head"><h1 class="h1">Schedule</h1><button class="btn btn--ghost btn--sm" id="leaveBtn">${ic.leave} Mark leave</button></div>
      <div class="row sched__bar"><div class="seg2" role="tablist" aria-label="View"><button role="tab" class="${V.mode === 'day' ? 'is-on' : ''}" data-m="day" aria-selected="${V.mode === 'day'}">Day</button><button role="tab" class="${V.mode === 'week' ? 'is-on' : ''}" data-m="week" aria-selected="${V.mode === 'week'}">Week</button></div>
        <div class="wnav"><button class="icon-btn" data-wk="${prevWeek}" aria-label="Previous week">${ic.back}</button><span>${LR.fmtDay(w.mon).replace(/^\w+ /, '')} to ${LR.fmtDay(w.days[6].date).replace(/^\w+ /, '')}</span><button class="icon-btn" data-wk="${nextWeek}" aria-label="Next week">${ic.next}</button></div></div>
      ${strip}<div id="sbody">${body}</div>`;
    return {
      html,
      mount(el, ctx) {
        bindLessons(el);
        el.addEventListener('click', (e) => {
          const m = e.target.closest('[data-m]'); if (m) { V.mode = m.dataset.m; return ctx.refresh({ noAnim: true }); }
          const d = e.target.closest('.wday'); if (d) { V.sel = d.dataset.d; V.mode = 'day'; return ctx.refresh({ noAnim: true }); }
          const wk = e.target.closest("[data-wk]"); if (wk) { V.mon = wk.dataset.wk; V.sel = wk.dataset.wk; return ctx.refresh({ noAnim: true }); }
        });
        $('#leaveBtn', el).addEventListener('click', () => leaveSheet(me.id, ctx, el));
      },
    };
  },
};

function leaveSheet(iid, ctx, page) {
  const tomorrow = LR.addDays(TODAY, 1);
  const s = sheet({ title: 'Mark leave', cls: 'sheet--tall', html: `
    <p class="muted">Pick one day or a range. Your lessons in that time are handed to instructors who are free and on shift.</p>
    <label class="field"><span>From</span><input type="date" id="lvFrom" min="${TODAY}" value="${tomorrow}"></label>
    <label class="field"><span>To (same day if one day)</span><input type="date" id="lvTo" min="${TODAY}" value="${tomorrow}"></label>
    <p class="warnbox" id="lvMsg" role="status">${ic.warn}<span></span></p>
    <p class="inline-err" id="lvErr" role="alert" hidden>${ic.warn}<span></span></p>
    <div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn btn--danger" id="lvGo">${ic.leave} Confirm leave</button></div>`,
  mount(el, close) {
    const f = $('#lvFrom', el), t = $('#lvTo', el), msg = $('#lvMsg span', el), err = $('#lvErr', el), go = $('#lvGo', el);
    const upd = () => {
      if (t.value < f.value) t.value = f.value;
      const p = A.leavePlan(iid, f.value, t.value);
      msg.textContent = R.leaveMessage(p.lessons.length); err.hidden = true;
    };
    f.addEventListener('input', upd); t.addEventListener('input', upd); upd();
    go.addEventListener('click', async () => {
      if (!f.value || f.value < TODAY) { err.hidden = false; $('span', err).textContent = 'Pick a date from today onwards.'; return; }
      const plan = A.leavePlan(iid, f.value, t.value); const ids = new Set(plan.lessons.map((l) => l.id));
      close();
      $$('.lrow', page).filter((r) => ids.has(r.dataset.id)).forEach((r) => r.classList.add('out'));
      await new Promise((r) => setTimeout(r, ids.size && $$('.lrow.out', page).length ? 420 : 0));
      try { const r = A.markLeave(iid, f.value, t.value); toast(r.stuck ? `Leave marked. ${R.plural(r.notified, 'learner')} told. ${r.stuck} waiting for the office.` : `Leave marked · ${R.plural(r.notified, 'learner')} told`, 'ok'); }
      catch (e) { toast('Could not mark leave. Check your connection.', 'bad'); }
      ctx.refresh({ noAnim: true });
    });
  } });
  return s;
}
