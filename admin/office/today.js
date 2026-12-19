import * as A from '../aapi.js';
import * as AR from '../arules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, kpi, bdg, iname, lessonStatusBadge, stateBox } from '../ashared.js';

const ICON = { car: 'car', warn: 'warn' };
export default {
  title: 'Today',
  async render() {
    const d = A.today();
    const alerts = d.alerts.length ? `<ul class="alerts">${d.alerts.map((a) => `<li class="alert alert--${a.kind}"><a href="#/${a.to}">${ic[ICON[a.icon] || 'warn']}<span>${esc(a.text)}</span>${bdg(a.kind === 'bad' ? 'Urgent' : 'Soon', a.kind, 'warn')}</a></li>`).join('')}</ul>` : stateBox('empty', 'No alerts', 'Nothing needs attention right now.');
    const rows = d.lessons.length ? `<ol class="tline2">${d.lessons.map((l) => `<li class="rise"><b>${AR.t12(l.start)}</b><span><strong>${esc(A.nameOfLearner(l.learner))}</strong><small>${esc(iname(l.instr))} · ${esc((LR.carOf(l.car) || { name: l.car }).name)}</small></span>${lessonStatusBadge(l)}</li>`).join('')}</ol>` : stateBox('empty', 'No lessons today', 'The timetable is clear.');
    return {
      html: `<h1 class="hello rise">Good morning, <span>Office team</span></h1>
      <div class="kpis">${kpi({ label: 'Lessons today', count: d.count, icon: 'calendar', sub: 'Across 4 instructors' })}${kpi({ label: 'New enquiries', count: d.newEnq, icon: 'chat', sub: '<a href="#/enquiries">Open the board</a>' })}${kpi({ label: 'Collected today', count: d.collected.amount, fmt: 'inr', icon: 'rupee', kind: 'ok', sub: `${AR.plural(d.collected.count, 'payment')}${d.collected.govt ? ` · plus ${AR.inr(d.collected.govt)} RTO fees passed on` : ''}` })}${kpi({ label: 'Tests next week', count: d.tests.length, icon: 'flag', sub: '<a href="#/licence">See the tracker</a>' })}</div>
      <div class="cols2">
        <div><h2 class="h2 h2--0">Alerts</h2>${alerts}
          <div class="card rise tilt remcard"><span class="eyebrow">Reminders sent</span><div class="remcard__n"><b data-count="${d.reminders}">${d.reminders}</b><span>day-before reminders for tomorrow's lessons</span></div><p class="muted small">Learners get an SMS and a WhatsApp message the day before. They can reply to move a lesson.</p></div></div>
        <div><h2 class="h2 h2--0">Today's lessons</h2><div class="card rise">${rows}</div></div>
      </div>`,
    };
  },
};
