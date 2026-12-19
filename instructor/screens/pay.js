import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, countUp, stateBox, $, $$, reduce } from '../../learner/ui.js';

let mode = 'week';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default {
  title: 'Pay',
  render() {
    const me = A.me(); const p = A.getPay(me.id);
    const hours = mode === 'week' ? p.week : p.month;
    const bars = mode === 'week' ? p.bars : p.monthBars; const labels = mode === 'week' ? DAYS : ['3 wks ago', '2 wks ago', 'Last week', 'This week'];
    const max = Math.max(...bars, 1);
    const html = `<div class="head"><h1 class="h1">Pay</h1><div class="seg2" role="tablist" aria-label="Period"><button role="tab" data-m="week" class="${mode === 'week' ? 'is-on' : ''}" aria-selected="${mode === 'week'}">Week</button><button role="tab" data-m="month" class="${mode === 'month' ? 'is-on' : ''}" aria-selected="${mode === 'month'}">Month</button></div></div>
      <div class="card rise paycard"><p class="eyebrow">Hours taught ${mode === 'week' ? 'this week' : 'this month'}</p>
        <div class="payhrs"><b id="hrs" data-h="${hours}">0</b><span>h</span></div>
        <p class="payeq"><span>${R.money(A_RATE())} per hour</span> × <span>${R.hrs(hours)} h</span> = <b>${R.money(hours * A_RATE())}</b></p></div>
      <div class="card rise"><p class="eyebrow">${mode === 'week' ? 'Daily hours' : 'Hours by week'}</p>
        <div class="chart" role="img" aria-label="${labels.map((l, i) => `${l} ${R.hrs(bars[i])} hours`).join(', ')}">
          ${bars.map((v, i) => `<div class="chart__c"><span class="chart__v">${v ? R.hrs(v) : '0'}</span><div class="chart__bar"><i data-h="${Math.round((v / max) * 100)}" style="--d:${i * 40}ms"></i></div><small>${labels[i]}</small></div>`).join('')}</div></div>
      <div class="card rise"><p class="eyebrow">Taught today</p>
        ${p.taughtToday.length ? `<ul class="taught">${p.taughtToday.map((l) => `<li><span>${LR.fmtMin(l.start)}</span><b>${esc(A.learnerName(l.learner))}</b><em>${l.dur} min</em></li>`).join('')}</ul>` : stateBox('empty', 'Nothing taught yet', 'Lessons you finish today will be listed here.')}
        ${p.lateToday.length ? `<ul class="taught taught--late">${p.lateToday.map((l) => `<li><span>${LR.fmtMin(l.start)}</span><b>${esc(A.learnerName(l.learner))}</b><em class="badge badge--bad">${ic.warn}${R.lateBadge}</em></li>`).join('')}</ul>` : ''}
        <p class="muted small">Late-cancelled lessons are not counted in hours taught.</p></div>`;
    return {
      html,
      mount(el, ctx) {
        const h = $('#hrs', el); countUp(h, Math.round(+h.dataset.h * 100), { fmt: (n) => R.hrs(n / 100) });
        requestAnimationFrame(() => requestAnimationFrame(() => $$('.chart__bar i', el).forEach((i) => { i.style.height = Math.max(i.dataset.h > 0 ? 4 : 0, i.dataset.h) + '%'; })));
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; ctx.refresh({ noAnim: true }); } });
      },
    };
  },
};
function A_RATE() { return 300; }
