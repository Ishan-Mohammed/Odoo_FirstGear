import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, toast, $, $$, ring } from '../../learner/ui.js';
import { lessonRow, bindLessons, callSheet, av, tag, learnerTags, chipHtml } from './shared.js';

export default {
  title: 'Today',
  render() {
    const me = A.me(); const d = A.getToday(me.id); const now = A.liveNow();
    const first = A.firstName(d.ins.name);
    const hello = `<div class="hello">${R.greeting(A.NOW)}, <span>${esc(first)}</span></div>
      <p class="shiftline">${d.onLeave ? 'You are on leave today' : esc(R.shiftLine(d.ins.shift, A.NOW))}</p>`;
    if (d.onLeave) return { html: onLeaveHtml(hello, d), mount: (el) => { bindLessons(el); } };

    const lessons = d.lessons;
    const count = lessons.filter((l) => l.status !== 'late').length;
    const carOff = d.car.status !== 'ok';
    const chk = d.ins.checkin;
    const justDone = sessionStorage.getItem('fg_justdone'); sessionStorage.removeItem('fg_justdone');
    const nx = d.nextL;
    const lrN = nx ? A.learnerView(nx.learner) : null;
    const html = `${hello}
      <div class="sumrow">
        <div class="sum-t rise"><small>Lessons today</small><b data-count="${count}">0</b></div>
        <div class="sum-t rise"><small>Hours taught</small><b>${R.hrs(d.hoursSoFar)} h</b><em>of ${R.hrs(d.hoursAll)} h</em></div>
        <div class="sum-t rise ${d.pending ? 'is-warn' : ''}"><small>Notes pending</small><b data-count="${d.pending}">0</b>${d.pending ? `<em>${ic.note} ${R.plural(d.pending, 'note')} pending</em>` : '<em>All caught up</em>'}</div>
        <div class="sum-t rise ${carOff ? 'is-bad' : 'is-ok'}"><small>${esc(d.car.name)}</small><b>${carOff ? 'Off road' : 'Ready'}</b><em>${carOff ? ic.warn : ic.check} ${carOff ? 'Not usable' : 'On the road'}</em></div>
      </div>
      ${d.alerts.length ? `<ul class="alerts" aria-label="Alerts">${d.alerts.map((a) => `<li class="alert alert--${a.kind} rise">${ic[a.icon] || ic.info}<span>${esc(a.text)}</span></li>`).join('')}</ul>` : ''}
      <div class="card rise checkin ${chk ? 'card--ok' : ''}">${chk ? `<span class="hint hint--ok">${ic.check}${esc(R.checkinLine(d.ins.name, chk.time))}</span>` : `<div><b>Start of duty</b><p class="muted small">Checking in records you as the driver of ${esc(d.car.name)}, so fines can be traced.</p></div><button class="btn btn--primary" id="chk" ${carOff ? 'disabled' : ''}>${ic.car} Check in to ${esc(d.car.name)}</button>`}</div>
      ${nx ? nextCard(nx, lrN, now) : `<div class="card rise"><p class="eyebrow">Next lesson</p><p class="muted">${lessons.some((l) => l.status === 'done') ? 'No more lessons today. Nice work.' : 'No lessons left today.'}</p></div>`}
      <section aria-labelledby="tlh"><p class="eyebrow eyebrow--sp" id="tlh">Today's timeline</p>
        ${lessons.length ? `<ol class="lrows" id="tl">${lessons.map((l) => lessonRow(l, nx && nx.id).replace('class="lrow ', `class="lrow ${l.id === justDone ? 'just ' : ''}`)).join('')}</ol>` : `<div class="statebox"><h3>No lessons today</h3><p>Enjoy the day off.</p></div>`}
      </section>
      ${d.tests.length ? `<div class="card rise"><p class="eyebrow">Test next week</p><ul class="tests">${d.tests.map((l) => `<li><a href="#/learners/${l.id}">${av(l.name)}<span><b>${esc(l.name)}</b><small>${esc(l.area)}</small></span></a><span class="badge badge--${l.test === 'Ready' ? 'ok' : l.test === 'Almost' ? 'warn' : 'bad'}">${ic[l.test === 'Ready' ? 'check' : 'warn']}${esc(l.test)}</span></li>`).join('')}</ul><p class="muted small">10 learners school-wide have an RTO test next week. These ${d.tests.length} are yours.</p></div>` : ''}`;
    return {
      html,
      mount(el, ctx) {
        bindLessons(el);
        const chkBtn = $('#chk', el); chkBtn && chkBtn.addEventListener('click', () => { const r = A.checkIn(me.id); if (!r.ok) return toast(r.msg, 'warn'); toast(`Checked in to ${LR.carOf(r.car).name}`, 'ok'); ctx.refresh(); });
        const call = $('#callBtn', el); call && call.addEventListener('click', () => callSheet(lrN));
        const start = $('#startBtn', el); start && start.addEventListener('click', () => { sessionStorage.setItem('fg_started', nx.id); toast(`Lesson started with ${A.firstName(lrN.name)}`, 'ok'); ctx.refresh(); });
        // the countdown ticks every minute
        const cd = $('#cd', el); let timer = 0;
        if (cd && nx) timer = setInterval(() => { const n = A.liveNow(); cd.textContent = R.startsIn(nx.start, n); $('#nextCard', el).classList.toggle('pulse', R.pulse(nx.start, n)); }, 60000);
        const jd = $('.lrow.just', el); if (jd) setTimeout(() => jd.classList.remove('just'), 1600);
        return () => clearInterval(timer);
      },
    };
  },
};

function nextCard(nx, lr, now) {
  const started = sessionStorage.getItem('fg_started') === nx.id;
  return `<div class="card rise next tilt ${R.pulse(nx.start, now) ? 'pulse' : ''}" id="nextCard">
    <p class="eyebrow">Next lesson</p>
    <div class="next__when"><b id="cd">${started ? 'In progress' : esc(R.startsIn(nx.start, now))}</b><span>${LR.fmtRange(nx.start, nx.dur)}</span></div>
    <div class="chips">${learnerTags(lr, nx.instr)}</div>
    <ul class="facts"><li>${ic.profile}<span>${esc(lr.name)} · lesson ${lr.done + 1} of ${lr.total}</span></li><li>${ic.pin}<span>Pick-up: ${esc(nx.pickup || lr.pickup)}</span></li><li>${ic.car}<span>${esc(LR.carLabel(nx.car) || nx.car)}${nx.carWait ? ' · ' + esc(R.waitMessage) : ''}</span></li></ul>
    <div class="row"><button class="btn btn--ghost" id="callBtn">${ic.phone} Call learner</button><button class="btn btn--primary" id="startBtn" ${started ? 'disabled' : ''}>${ic.flag} ${started ? 'Started' : 'Start lesson'}</button><a class="btn btn--ghost" href="#/note/${encodeURIComponent(nx.id)}">${ic.note} Add note</a></div></div>`;
}

function onLeaveHtml(hello, d) {
  const car = d.car;
  return `${hello}
    <div class="card rise leavecard"><span class="leavecard__i">${ic.leave}</span><div><h2 class="h2 h2--0">You are on leave today</h2><p class="muted">Rest well. Your lessons have been moved so no learner is left waiting.</p></div></div>
    <div class="alert alert--danger rise" role="status">${ic.car}<span><b>${esc(car.name)} · Off road</b> (${esc(car.plate)})</span></div>
    <section><p class="eyebrow eyebrow--sp">Lessons already moved</p>
      ${d.movedOut.length ? `<ul class="moved">${d.movedOut.sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1)).map((l) => `<li class="card rise"><div>${av(A.learnerName(l.learner))}</div><div><b>${esc(A.learnerName(l.learner))}</b><small>${LR.relDay(l.date)} · ${LR.fmtMin(l.start)}</small></div><span class="badge badge--ok">${ic.check}Moved to ${esc(A.getToday(l.instr).ins.name)}</span></li>`).join('')}</ul>` : '<div class="statebox"><h3>Nothing moved</h3></div>'}
    </section>`;
}
