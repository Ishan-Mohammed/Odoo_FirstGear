/* Master timetable: instructors as rows, 6 AM to 8 PM as columns, vehicle lanes underneath. Rules 1, 2, 3 and 9. */
import * as A from '../aapi.js';
import * as D from '../adata.js';
import * as AR from '../arules.js';
import * as R from '../../instructor/irules.js';
import * as LR from '../../learner/rules.js';
import * as S from '../../instructor/data.js';
import { ic, esc, $, $$, toast, bdg, drawer, field, iname, lessonStatusBadge, reduce, stateBox } from '../ashared.js';

const HW = 96, START = 360, HOURS = 14, W = HW * HOURS;
const TODAY = '2026-12-20';
const mon0 = '2026-12-14';
let slide = null;
const sty = (l) => `left:${((l.start - START) / 60) * HW}px;width:${(l.dur / 60) * HW - 2}px`;
const cls = (l) => (l.status === 'late' ? 'late' : l.status === 'refunded' ? 'ref' : l.status === 'done' ? 'done' : l.carWait || l.coverWait ? 'wait' : l.trial ? 'trial' : 'up');
const hourHead = `<div class="tt__head"><span></span><div class="tt__hours" style="width:${W}px">${Array.from({ length: HOURS }, (_, i) => `<i>${AR.t12(START + i * 60).replace(':00', '')}</i>`).join('')}</div></div>`;
const f = { instr: '', car: '', woman: false, conf: false };
let weekStart = mon0, day = TODAY;

/* the cars that active instructors drive (follows the database: a new or edited car shows here at once) */
const schoolCars = () => { const st = S.get(); return [...new Set(Object.keys(st.instrs).filter((i) => !D.INACTIVE.has(i)).map((i) => st.instrs[i].car))].filter((c) => st.cars[c]); };
export default {
  title: 'Timetable',
  async render() {
    const ctx0 = A.schedCtx(); const conflicts = A.conflicts(); const cset = new Set(conflicts.map((c) => c.id));
    const lessons = A.lessonsOn(day);
    const inst = S.get().instrs;
    const rows = Object.keys(D.INSTR_NAMES).filter((id) => !D.INACTIVE.has(id) && (!f.instr || f.instr === id) && (!f.woman || D.WOMEN.includes(id)));
    const lessonBtn = (l) => `<button class="tt__b tt__b--${cls(l)}${cset.has(l.id) ? ' is-conf' : ''}${f.conf && !cset.has(l.id) ? ' is-dim' : ''}" style="${sty(l)}" data-id="${esc(l.id)}" aria-label="${esc(l.who)}, ${AR.t12(l.start)}, ${esc(iname(l.instr))}, ${esc(l.car || 'scooter')}">
      <b>${esc((l.who || '').split(' ')[0])}</b><small>${l.trial ? 'Trial' : esc((LR.carOf(l.car) || { name: '' }).name)}${l.status === 'late' ? ' · Late cancel' : ''}</small></button>`;
    const shiftShade = (i) => { const sh = inst[i].shift; return `<i class="tt__off" style="left:0;width:${((sh[0] - START) / 60) * HW}px"></i><i class="tt__off" style="left:${((sh[1] - START) / 60) * HW}px;width:${((1200 - sh[1]) / 60) * HW}px"></i>`; };
    const ir = rows.map((id) => { const leave = R.leaveDays(inst[id], day); const mine = lessons.filter((l) => l.instr === id && (!f.car || l.car === f.car));
      return `<div class="tt__row${leave ? ' is-leave' : ''}" data-instr="${id}"><div class="tt__who"><b>${esc(iname(id))}</b><small>${D.WOMEN.includes(id) ? 'Woman instructor · ' : ''}${leave ? 'On leave' : AR.t12(inst[id].shift[0]) + ' to ' + AR.t12(inst[id].shift[1])}</small></div><div class="tt__cells" style="width:${W}px">${leave ? '<span class="tt__leave">On leave</span>' : shiftShade(id) + mine.map(lessonBtn).join('')}</div></div>`; }).join('');
    const cars = schoolCars().filter((c) => !f.car || f.car === c);
    const cr = cars.map((c) => { const off = ctx0.cars[c].status !== 'ok'; const mine = lessons.filter((l) => l.car === c && (!f.instr || l.instr === f.instr));
      return `<div class="tt__row tt__row--car${off ? ' is-off' : ''}"><div class="tt__who"><b>${esc(ctx0.cars[c].name)}</b><small>${off ? 'Off road' : esc(ctx0.cars[c].model)}</small></div><div class="tt__cells" style="width:${W}px">${off ? '<span class="tt__leave tt__leave--red">Off road</span>' : ''}${mine.map(lessonBtn).join('')}</div></div>`; }).join('');
    const days = Array.from({ length: 7 }, (_, i) => LR.addDays(weekStart, i));
    const cnt = (d) => A.lessonsOn(d).length;
    const empty = day < TODAY;
    return {
      html: `<div class="head rise"><div><h1 class="h1">Master timetable</h1><p class="muted">Click a lesson to reassign the instructor or move the time.</p></div>
        <div class="wnav"><button class="icon-btn" id="wPrev" aria-label="Previous week">${ic.back}</button><b>${LR.dayNum(weekStart)} to ${LR.fmtDay(days[6])}</b><button class="icon-btn" id="wNext" aria-label="Next week">${ic.next}</button></div></div>
      <div class="dstrip rise">${days.map((d) => `<button class="dstrip__d${d === day ? ' is-on' : ''}" data-day="${d}"><small>${LR.weekday3(d)}</small><b>${LR.dayNum(d)}</b><i>${cnt(d) ? cnt(d) + ' lessons' : d < TODAY ? 'Past' : 'Free'}</i></button>`).join('')}</div>
      <div class="filters rise"><select id="tfI" aria-label="Instructor"><option value="">All instructors</option>${Object.entries(D.INSTR_NAMES).map(([k, n]) => `<option value="${k}" ${f.instr === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <select id="tfC" aria-label="Vehicle"><option value="">All vehicles</option>${schoolCars().map((c) => `<option value="${c}" ${f.car === c ? 'selected' : ''}>${ctx0.cars[c].name}</option>`).join('')}</select>
        <label class="switch"><input type="checkbox" id="tfW" ${f.woman ? 'checked' : ''}><i></i><span>${ic.woman} Woman instructor</span></label><label class="switch"><input type="checkbox" id="tfX" ${f.conf ? 'checked' : ''}><i></i><span>Show conflicts</span></label></div>
      ${conflicts.length ? `<div class="banner banner--warn rise" role="alert">${ic.warn}<span><b>${AR.plural(conflicts.length, 'conflict')}</b> need fixing. ${esc(conflicts[0].text)}</span><button class="btn btn--primary btn--sm" id="fixAll">Fix conflicts</button></div>` : ''}
      ${empty ? `<div class="card rise">${stateBox('empty', 'No lessons before today', 'The timetable starts on today. Past days are kept as hour summaries on each instructor\'s Pay screen.')}</div>` : `<div class="card tt rise" id="tt"><div class="tt__scroll">${hourHead}${ir || '<p class="muted">No instructor matches these filters.</p>'}<div class="tt__sep">Vehicles</div>${cr}</div></div>
      <p class="legend2"><span><i class="k k--up"></i>Upcoming</span><span><i class="k k--done"></i>Done</span><span><i class="k k--late"></i>Late cancel · lesson used</span><span><i class="k k--wait"></i>Waiting</span><span><i class="k k--trial"></i>Trial</span></p>`}`,
      mount(el, ctx) {
        const again = () => ctx.refresh({ noAnim: true });
        $('#wPrev', el).addEventListener('click', () => { weekStart = LR.addDays(weekStart, -7); day = weekStart; again(); });
        $('#wNext', el).addEventListener('click', () => { weekStart = LR.addDays(weekStart, 7); day = weekStart; again(); });
        $$('[data-day]', el).forEach((b) => b.addEventListener('click', () => { day = b.dataset.day; again(); }));
        $('#tfI', el).addEventListener('change', (e) => { f.instr = e.target.value; again(); }); $('#tfC', el).addEventListener('change', (e) => { f.car = e.target.value; again(); });
        $('#tfW', el).addEventListener('change', (e) => { f.woman = e.target.checked; again(); }); $('#tfX', el).addEventListener('change', (e) => { f.conf = e.target.checked; again(); });
        const fx = $('#fixAll', el); fx && fx.addEventListener('click', () => openConflicts(ctx));
        el.addEventListener('click', (e) => { const b = e.target.closest('.tt__b'); if (b) openLesson(b.dataset.id, ctx); });
        if (slide) { const b = $(`.tt__b[data-id="${slide.id}"]`, el); if (b && !reduce) { const dx = slide.from - b.offsetLeft; b.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.34,1.56,.64,1)' }); } slide = null; }
      },
    };
  },
};

function flash(id, kind) { $$(`.tt__b[data-id="${id}"]`).forEach((b) => { b.classList.remove('flash', 'bounce'); void b.offsetWidth; b.classList.add('flash', 'bounce'); setTimeout(() => b.classList.remove('flash', 'bounce'), 450); }); }
function targetFlash(instr, start) { const row = $(`.tt__row[data-instr="${instr}"] .tt__cells`) || $('.tt__row--car .tt__cells'); if (!row) return; const i = document.createElement('i'); i.className = 'tt__flash'; i.style.left = `${((start - START) / 60) * HW}px`; row.append(i); setTimeout(() => i.remove(), 500); }

function openLesson(id, ctx) {
  const l = A.lessonInfo(id); if (!l) return;
  const rec = l.learnerRec, trial = !!l.trial;
  const s = drawer({ title: trial ? 'Trial lesson' : 'Lesson details', html: `<div class="phead phead--s">${l.who ? `<span class="av av--big" aria-hidden="true">${esc(l.who.split(' ').map((w) => w[0]).slice(0, 2).join(''))}</span>` : ''}<div><h3 class="h3">${esc(l.who)}</h3><p class="muted small">${esc(l.area || '')}</p></div></div>
    <dl class="dl"><dt>Day</dt><dd>${esc(LR.fmtDay(l.date))}</dd><dt>Time</dt><dd>${esc(LR.fmtRange(l.start, l.dur))}</dd><dt>Instructor</dt><dd>${esc(iname(l.instr))}</dd><dt>Car</dt><dd>${esc(l.car ? (LR.carOf(l.car) || { name: l.car }).name : 'Scooter')}</dd><dt>Status</dt><dd>${trial ? bdg('Trial', 'info', 'calendar') : lessonStatusBadge(l)}${l.movedFrom ? ` <small class="muted">moved from ${esc(AR.first(iname(l.movedFrom)))}</small>` : ''}</dd></dl>
    ${trial ? '' : l.status === 'late' ? `<div class="callout callout--bad">${ic.warn}<span>${AR.lateBadge}. The learner cancelled under 3 hours before the lesson, so it counts. To give it back, write an override reason.</span></div>${field('Override reason', '<textarea id="refR" rows="2" placeholder="Why is this lesson being refunded?"></textarea>')}<p class="field__err" id="pErr" role="alert"></p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Close</button><button class="btn btn--danger" id="refGo">Refund lesson</button></div>`
      : l.status === 'upcoming' ? `<div class="sheet__btns"><button class="btn btn--ghost" id="pRe">${ic.swap} Reassign instructor</button><button class="btn btn--primary" id="pMv">${ic.clock} Move time</button></div><p class="field__err" id="pErr" role="alert"></p><div id="pForm"></div>` : '<p class="muted small">This lesson is finished.</p>'}` });
  const err = (m) => { $('#pErr', s.el).textContent = m; };
  const rg = $('#refGo', s.el); rg && rg.addEventListener('click', () => { const r = A.refundLesson(id, $('#refR', s.el).value); if (!r.ok) return err(r.msg); s.close(); toast(r.msg, 'ok'); ctx.refresh({ noAnim: true }); });
  const re = $('#pRe', s.el), mv = $('#pMv', s.el);
  re && re.addEventListener('click', () => {
    const wantsW = !!(rec && rec.women);
    $('#pForm', s.el).innerHTML = `<h4 class="h3">Reassign instructor</h4>${wantsW ? '<p class="callout callout--info">' + ic.woman + 'This learner prefers a woman instructor.</p>' : ''}<label class="switch"><input type="checkbox" id="pW" ${wantsW ? 'checked' : ''}><i></i><span>${ic.woman} Woman instructor only</span></label><div id="pList"></div>`;
    const draw = () => { const w = $('#pW', s.el).checked; const free = A.freeFor(id, w); const msg = w && !free.length ? A.woman(id) : '';
      $('#pList', s.el).innerHTML = msg ? `<p class="callout callout--warn">${ic.warn}${esc(msg)}</p>` : `<ul class="pick">${Object.keys(D.INSTR_NAMES).filter((i) => !D.INACTIVE.has(i) && i !== l.instr && (!w || D.WOMEN.includes(i))).map((i) => `<li><button class="btn btn--ghost" data-pi="${i}" ${free.includes(i) ? '' : 'aria-disabled="true"'}>${esc(iname(i))}${free.includes(i) ? '' : ' · busy or on leave'}</button></li>`).join('')}</ul>`; };
    $('#pW', s.el).addEventListener('change', draw); draw();
  });
  s.el.addEventListener('click', (e) => { const b = e.target.closest('[data-pi]'); if (!b) return; if (b.getAttribute('aria-disabled')) { const p = AR.bookingProblem(A.schedCtx(), { instr: b.dataset.pi, car: null, date: l.date, start: l.start, dur: l.dur, excludeId: id }); err(p ? p.msg : ''); flash(id); return; } const r = A.reassignLesson(id, b.dataset.pi); if (!r.ok) { err(r.msg); flash(id); return; } s.close(); toast(r.msg, 'ok'); ctx.refresh({ noAnim: true }); });
  mv && mv.addEventListener('click', () => {
    const slots = []; for (let m = 360; m + l.dur <= 1200; m += 15) slots.push(m);
    $('#pForm', s.el).innerHTML = `<h4 class="h3">Move time</h4>${field('New start time', `<select id="pT">${slots.map((m) => `<option value="${m}" ${m === l.start ? 'selected' : ''}>${AR.t12(m)}</option>`).join('')}</select>`)}<div class="sheet__btns"><button class="btn btn--primary" id="pGo">Move lesson</button></div>`;
    $('#pGo', s.el).addEventListener('click', () => {
      const t = +$('#pT', s.el).value; const old = $(`.tt__b[data-id="${id}"]`); const from = old ? old.offsetLeft : 0;
      const r = A.moveLesson(id, t); if (!r.ok) { err(r.msg); flash(id); targetFlash(l.instr, t); return; }
      slide = { id, from }; s.close(); toast(r.msg, 'ok'); ctx.refresh({ noAnim: true });
    });
  });
}
function openConflicts(ctx) {
  const cs = A.conflicts();
  const s = drawer({ title: 'Fix conflicts', html: cs.length ? `<ul class="hist hist--c">${cs.map((c) => `<li><span>${esc(c.text)}</span><button class="btn btn--primary btn--sm" data-fx="${esc(c.id)}">Fix</button></li>`).join('')}</ul><p class="field__err" id="cErr" role="alert"></p>` : '<p>No conflicts left.</p>' });
  s.el.addEventListener('click', (e) => { const b = e.target.closest('[data-fx]'); if (!b) return; const r = A.fixConflict(b.dataset.fx); if (!r.ok) { $('#cErr', s.el).textContent = r.msg; return toast(r.msg, 'warn'); } toast(r.msg, 'ok'); s.close(); ctx.refresh({ noAnim: true }); });
}
