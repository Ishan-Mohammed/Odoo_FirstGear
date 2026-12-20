import { TODAY } from '../seed.js';
import * as R from '../rules.js';
import * as api from '../api.js';
import { ic, esc, ring, stars, stateBox, carSvg } from '../ui.js';
import { openCancel, openReschedule } from './shared.js';

const strip = (st) => {
  const cur = R.currentStop(st);
  return `<div class="jstrip" aria-label="Licence journey: step ${cur + 1} of 5, ${R.STOPS[cur]}">${R.STOPS.map((s, i) => `<a href="#/journey" class="jdot ${i < cur ? 'is-done' : i === cur ? 'is-now' : ''}"><i>${i < cur ? ic.check : i + 1}</i><small>${s}</small></a>`).join('')}</div>`;
};

export default {
  title: 'Home',
  render() {
    const { st, next, reminder, banner, note } = api.getHome();
    const lr = st.learner, done = R.doneCount(st), left = st.left, first = R.first(lr.name);
    const ins = next && R.instrOf(next.instr), info = next && R.cancelInfo(next);
    const rem = reminder && `Reminder: Tomorrow ${R.fmtMin(reminder.start)} lesson with ${R.first(R.instrOf(reminder.instr).name)}`;
    const html = `
      <h1 class="hello rise">${R.greeting()}, <span>${esc(first)}</span></h1>
      ${banner ? `<div class="banner banner--${banner.level} rise" role="${banner.level === 'danger' ? 'alert' : 'status'}">${ic.warn}<span><b>${banner.level === 'danger' ? 'Urgent' : 'Heads up'}</b> ${esc(banner.text)}</span></div>` : ''}
      ${R.courseComplete(st) ? `<div class="banner banner--info rise" role="status">${ic.info}<span>${esc(R.extraStrip())}</span></div>` : ''}
      ${rem ? `<div class="notice rise">${ic.bell}<span>${esc(rem)}</span></div>` : ''}
      <div class="grid2">
        <section class="card tilt rise" aria-labelledby="nl">
          <p class="eyebrow" id="nl">Next lesson</p>
          ${next ? `<div class="next">
            <div class="next__when"><b>${R.relDay(next.date)}</b><span>${R.fmtRange(next.start, next.dur)}</span></div>
            <ul class="facts"><li>${ic.profile}<span>${esc(ins.name)}</span></li><li>${ic.car}<span>${next.carPending ? 'Car to be assigned by the office' : esc(R.carLabel(next.car))}</span></li><li>${ic.pin}<span>Pick-up: ${esc(next.pickup)}</span></li></ul>
            ${info.late ? `<p class="hint hint--warn">${ic.clock} Free cancellation closed at ${info.closedAt}</p>` : ''}
            <div class="row"><button class="btn btn--ghost" data-act="move">Reschedule</button><button class="btn btn--ghost btn--redline" data-act="cancel">Cancel</button></div>
          </div>` : stateBox('empty', 'No lessons booked', 'Pick a time and your next lesson will show up here.') + '<a class="btn btn--primary" href="#/book">Book a lesson</a>'}
        </section>
        <section class="card tilt rise" aria-labelledby="pg">
          <p class="eyebrow" id="pg">Your course</p>
          <div class="ringrow">
            ${ring({ pct: Math.round((done / lr.total) * 100), size: 128, stroke: 11, center: `<b data-count="${done}">0</b><span>of ${lr.total}</span>`, sub: 'lessons' })}
            ${R.notEnrolled(st) ? `<div><p class="big"><span>Not enrolled yet</span></p><p class="muted">The school office will set up your course and instructor. Call or visit FirstGear to enrol. You can book a first lesson meanwhile.</p></div>` : `<div><p class="big"><span>Lesson ${done}</span> of ${lr.total}</p><p class="big big--2"><b data-count="${left}">0</b> left</p><p class="muted">${esc(lr.course)}${lr.fee ? ` · Fee ${R.inr(lr.fee)}` : ''}</p></div>`}
          </div>
          <p class="eyebrow eyebrow--sp" id="jj">Licence journey</p>${strip(st)}
        </section>
      </div>
      <section class="card rise" aria-labelledby="ln">
        <p class="eyebrow" id="ln">Latest note from your instructor</p>
        ${note ? `<div class="note"><div class="note__top"><b>Lesson ${note.no} · ${esc(R.instrOf(note.instr).name)}</b><span>${R.fmtDay(note.date)}</span></div><p>${esc(note.note)}</p>${stars(note.stars)}</div>` : stateBox('empty', 'No notes yet', 'Your instructor will add a note after each lesson.')}
      </section>
      <div class="quick rise"><a class="quick__b" href="#/book">${ic.book}<span>Book a lesson</span></a><a class="quick__b" href="#/practice">${ic.practice}<span>Practice test</span></a><a class="quick__b" href="#/bills">${ic.bills}<span>Pay</span></a></div>`;
    return {
      html,
      mount(el, { refresh }) {
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-act]'); if (!b || !next) return;
          (b.dataset.act === 'cancel' ? openCancel : openReschedule)(next, refresh);
        });
      },
    };
  },
};
