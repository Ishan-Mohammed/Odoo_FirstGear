import { TODAY } from '../seed.js';
import * as R from '../rules.js';
import * as api from '../api.js';
import { ic, esc, sheet, toast, $, $$ } from '../ui.js';

export const next7 = () => Array.from({ length: 7 }, (_, i) => R.addDays(TODAY, i));
export const dateStrip = (sel) => `<div class="dates" role="group" aria-label="Pick a date">${next7().map((d) =>
  `<button class="date ${d === sel ? 'is-sel' : ''}" data-d="${d}" aria-pressed="${d === sel}"><small>${d === TODAY ? 'Today' : R.weekday3(d)}</small><b>${R.dayNum(d)}</b><small>${R.monthShort(d)}</small></button>`).join('')}</div>`;

/* one chip per start time. rows come from api.getSlots */
export function slotGrid(rows, selStart) {
  const chip = (r) => {
    let cls = 'is-free', sub = 'Free', dis = false;
    const clash = r.state === 'free' && r.carClash;
    if (r.state === 'free' && !clash) { cls = 'is-free'; sub = 'Free'; }
    else if (r.state === 'mine') { cls = 'is-mine'; sub = r.reason && /Late cancel/.test(r.reason) ? 'Used · late cancel' : 'Your lesson'; dis = true; }
    else if (r.state === 'past') { cls = 'is-past'; sub = 'Passed'; dis = true; }
    else if (r.state === 'out') { cls = 'is-past'; sub = 'Closed'; dis = true; }
    else if (clash) { cls = 'is-free'; sub = 'Free'; }
    else { cls = 'is-taken'; sub = r.reason; }
    if (selStart === r.start && !dis) cls = 'is-sel';
    const taken = r.state === 'taken';
    return `<button class="slot ${cls}" data-s="${r.start}" ${dis ? 'disabled' : ''} aria-pressed="${selStart === r.start}" ${taken ? `aria-describedby="" title="${esc(r.reason)}"` : ''}>
      <b>${R.fmtMin(r.start)}</b><small>${esc(sub)}</small></button>`;
  };
  return `<div class="slots" role="group" aria-label="Pick a start time">${rows.map(chip).join('')}</div>`;
}

/* ---------- cancel (rule 3) ---------- */
export function openCancel(l, done) {
  const info = R.cancelInfo(l), ins = R.instrOf(l.instr);
  sheet({
    title: 'Cancel this lesson?', cls: 'sheet--modal',
    html: `<p class="sheet__line">${ic.clock}<span><b>${R.relDay(l.date)}, ${R.fmtRange(l.start, l.dur)}</b> with ${esc(ins.name)}</span></p>
      ${info.late ? `<div class="warnbox" role="alert">${ic.warn}<span>${esc(info.cancelText)}</span></div>` : `<div class="okbox">${ic.check}<span>${esc(info.cancelText)}</span></div>`}
      <div class="sheet__btns"><button class="btn btn--ghost" data-x data-autofocus>Keep lesson</button>
      <button class="btn btn--danger" id="doCancel">${info.late ? 'Cancel Anyway' : 'Cancel lesson'}</button></div>`,
    mount(el, close) {
      $('#doCancel', el).addEventListener('click', () => {
        try {
          const r = api.cancelLesson(l.id); close();
          toast(r.late ? 'Late cancel · lesson used' : 'Lesson cancelled · your lesson is back', r.late ? 'warn' : 'ok');
          done && done();
        } catch (e) { toast('Could not cancel. Check your connection and retry.', 'bad'); }
      });
    },
  });
}

/* ---------- reschedule (rule 3) ---------- */
export function openReschedule(l, done) {
  const info = R.cancelInfo(l); let date = l.date, start = null;
  const s = sheet({
    title: 'Reschedule lesson', cls: 'sheet--tall',
    html: `<p class="sheet__line">${ic.clock}<span>Now: <b>${R.relDay(l.date)}, ${R.fmtMin(l.start)}</b> with ${esc(R.instrOf(l.instr).name)}</span></p>
      <div id="rsNote" class="${info.late ? 'warnbox' : 'okbox'}">${info.late ? ic.warn : ic.check}<span>${esc(info.moveText)}</span></div>
      <div id="rsDates"></div><div id="rsSlots"></div><p class="inline-err" id="rsErr" role="alert" hidden></p>
      <div class="sheet__btns"><button class="btn btn--ghost" data-x>Close</button><button class="btn ${info.late ? 'btn--danger' : 'btn--primary'}" id="rsGo" disabled>${info.late ? 'Move Anyway' : 'Move lesson'}</button></div>`,
    mount(el, close) {
      const paint = () => {
        $('#rsDates', el).innerHTML = dateStrip(date);
        let rows = []; try { rows = api.getSlots(date, { instr: l.instr, woman: false, car: 'auto', excludeId: l.id }); } catch (e) { rows = []; }
        $('#rsSlots', el).innerHTML = slotGrid(rows, start);
        $('#rsGo', el).disabled = start == null;
      };
      el.addEventListener('click', (e) => {
        const d = e.target.closest('.date'); if (d) { date = d.dataset.d; start = null; $('#rsErr', el).hidden = true; paint(); return; }
        const c = e.target.closest('.slot'); if (c && !c.disabled) { if (c.classList.contains('is-taken')) { const m = c.title; const er = $('#rsErr', el); er.textContent = m; er.hidden = false; return; } start = +c.dataset.s; $('#rsErr', el).hidden = true; paint(); }
        if (e.target.closest('#rsGo') && start != null) {
          try { const r = api.moveLesson(l.id, { date, start });
            if (!r.ok) { const er = $('#rsErr', el); er.textContent = r.msg; er.hidden = false; return; }
            close(); toast(r.late ? 'Lesson moved · one lesson used' : 'Lesson moved', r.late ? 'warn' : 'ok'); done && done();
          } catch (err) { toast('Could not move the lesson. Retry.', 'bad'); }
        }
      });
      paint();
    },
  });
  return s;
}
