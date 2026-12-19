/* Licence tracker, plus the "Book RTO test" drawer that the learner profile reuses. Rules 4 and 5. */
import * as A from '../aapi.js';
import * as D from '../adata.js';
import * as AR from '../arules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, $, $$, toast, bdg, drawer, sheet, field, table, licBadge, readyBadge, av, inr, kpi, csv, iname, confirmBox } from '../ashared.js';

const STAGE_IX = { docs: 0, applied: 1, wait: 2, booked: 3, passed: 4, failed: 4 };
export const miniStepper = (l) => { const ix = STAGE_IX[l.stage]; return `<span class="mini" aria-label="Stage: ${esc(D.STAGES.find((s) => s[0] === l.stage)[1])}">${['Docs', 'LL', 'Wait', 'Test', 'Result'].map((n, i) => `<i class="${i < ix ? 'd' : i === ix ? (l.stage === 'failed' ? 'f' : 'c') : ''}" title="${n}"></i>`).join('')}</span><small>${esc(D.STAGES.find((s) => s[0] === l.stage)[1])}</small>`; };
export const dayLabel = (l) => (l.ll ? `Day ${Math.min(AR.licenceDay(l.ll), 999)} of 30${AR.licenceDay(l.ll) >= 30 ? ' · unlocked' : ''}` : '—');
export const balLabel = (l) => (l.due > 0 ? bdg(`${inr(l.due)} due`, 'warn', 'rupee') : bdg('Cleared', 'ok', 'check'));

export function openBookTest(l, done) {
  const g = AR.testGate(l);
  const days = Array.from({ length: 21 }, (_, i) => LR.addDays('2026-12-20', i + 1));
  const s = drawer({ title: `Book RTO test · ${l.name}`, html: g.ok
    ? `${g.warn ? `<p class="callout callout--warn">${ic.warn}${esc(g.warn)}</p>` : `<p class="callout callout--ok">${ic.check}Everything is in place: licence is 30 days old, balance cleared, documents verified.</p>`}
      ${field('Test day', `<select id="bDay">${days.map((d) => `<option value="${d}">${LR.fmtDay(d)}</option>`).join('')}</select>`)}<p class="muted small">Test car: the car the learner practised in (${esc((LR.carOf(A.practiceCar(l)) || { name: 'Car 3' }).name)}).</p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn btn--primary" id="bGo">Book RTO test</button></div>`
    : `<p class="callout callout--bad" role="alert">${ic.lock}<span>${esc(g.reason)}</span></p><p class="muted small">The test cannot be booked until this is fixed.</p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Close</button></div>` });
  if (!g.ok) return s;
  $('#bGo', s.el).addEventListener('click', () => {
    let r; try { r = A.bookTest(l.id, $('#bDay', s.el).value); } catch (e) { r = { ok: false, msg: 'That did not work. Try again.' }; }
    if (!r.ok) return toast(r.msg, 'warn'); s.close(); toast(`RTO test booked for ${LR.fmtDate($('#bDay', s.el).value)}`, 'ok'); done && done();
  });
}

export default {
  title: 'Licence tracker',
  async render() {
    const { rows, counts } = A.tracker();
    const sorted = rows.slice().sort((a, b) => (a.ll && AR.expiryDays(a.ll) < 30 && !['passed', 'failed'].includes(a.stage) ? -1 : 0) - (b.ll && AR.expiryDays(b.ll) < 30 && !['passed', 'failed'].includes(b.stage) ? -1 : 0) || a.name.localeCompare(b.name));
    const cols = [
      { h: 'Learner', f: (l) => `<a class="who" href="#/learners/${esc(l.id)}">${av(l.name)}<span><b>${esc(l.name)}</b><small>${esc(l.courseName)}</small></span></a>` },
      { h: 'Stage', f: miniStepper }, { h: 'Day count', f: (l) => esc(dayLabel(l)) },
      { h: "LL expiry", f: (l) => l.ll ? `${esc(LR.fmtDate(AR.llExpiry(l.ll)))} ${['passed', 'failed'].includes(l.stage) ? '' : licBadge(l.ll)}` : '—' },
      { h: 'Balance', f: balLabel },
      { h: 'Test', f: (l) => l.test ? `<b>${esc(LR.fmtDay(l.test.date))}</b> ${readyBadge(l.test.ready)}<small class="muted">Test car: ${esc((LR.carOf(A.practiceCar(l)) || { name: A.practiceCar(l) }).name)}</small>` : '—' },
      { h: 'Action', c: 'act', f: (l) => l.stage === 'booked' ? `<button class="btn btn--primary btn--sm" data-pass="${l.id}">Mark Passed</button><button class="btn btn--ghost btn--sm" data-fail="${l.id}">Mark Failed</button>` : ['passed', 'failed'].includes(l.stage) ? bdg(l.stage === 'passed' ? 'Passed' : `Retest ${LR.fmtDay(l.test.date)}`, l.stage === 'passed' ? 'ok' : 'warn', l.stage === 'passed' ? 'check' : 'retry') : `<button class="btn btn--ghost btn--sm" data-book="${l.id}">Book RTO test</button>` },
    ];
    return {
      html: `<div class="head rise"><div><h1 class="h1">Licence tracker</h1><p class="muted">Amber under 30 days to expiry, red under 7.</p></div></div>
      <div class="chips2 rise">${D.STAGES.map(([k, n]) => `<span class="chip2"><b data-count="${counts[k]}">${counts[k]}</b>${n}</span>`).join('')}</div>
      <div class="card rise">${table(cols, sorted, { cls: 'tbl--dense', empty: 'No learners yet.' })}</div>`,
      mount(el, ctx) {
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-book]'), p = e.target.closest('[data-pass]'), f = e.target.closest('[data-fail]');
          if (b) { const l = A.learnerById(b.dataset.book); const g = AR.testGate(l); if (!g.ok) toast(g.reason, 'warn'); openBookTest(l, () => ctx.refresh({ noAnim: true })); }
          const res = (id, kind) => { let r; try { r = A.markResult(id, kind); } catch (x) { return toast('That did not work. Try again.', 'bad'); } toast(r.msg, r.ok ? (kind === 'passed' ? 'ok' : 'warn') : 'bad'); ctx.refresh({ noAnim: true }); };
          if (p) confirmBox({ title: 'Mark as passed?', text: 'A review request and the next-course offer will be sent to the learner.', ok: 'Mark Passed', onOk: () => res(p.dataset.pass, 'passed') });
          if (f) confirmBox({ title: 'Mark as failed?', text: `${AR.extraMessage(2)} will be added, and the new test date will be 24 Jan 2027.`, ok: 'Mark Failed', danger: true, onOk: () => res(f.dataset.fail, 'failed') });
        });
      },
    };
  },
};
