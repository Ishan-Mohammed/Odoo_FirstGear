import * as R from '../rules.js';
import * as api from '../api.js';
import { ic, esc, stars, stateBox, $ } from '../ui.js';

function dial(pct) {
  const L = Math.PI * 90;
  return `<div class="dial"><svg viewBox="0 0 200 112" aria-hidden="true"><path d="M10 100A90 90 0 0 1 190 100" fill="none" stroke="var(--line)" stroke-width="14" stroke-linecap="round"/>
    <path class="dial__v" d="M10 100A90 90 0 0 1 190 100" fill="none" stroke="url(#dg)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L}" data-off="${L * (1 - pct / 100)}"/>
    <defs><linearGradient id="dg" x1="0" x2="1"><stop offset="0" stop-color="#ff5c5c"/><stop offset=".5" stop-color="#ffb020"/><stop offset="1" stop-color="#3ddc84"/></linearGradient></defs>
    <g class="dial__n" data-a="${pct * 1.8 - 90}" style="transform:rotate(-90deg)"><path d="M100 100L100 28" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="100" r="8" fill="#fff"/></g></svg>
    <p class="dial__p"><b>${pct}%</b></p></div>`;
}

export default {
  title: 'Progress',
  render() {
    const { st, last5, history, weak } = api.getProgress();
    const lows = new Set(weak.map((w) => w));
    const order = st.skills.filter(([n]) => lows.has(n.toLowerCase())).map(([n]) => n.toLowerCase());
    const pct = st.ready;
    const lead = pct >= 80 ? 'Test ready.' : pct >= 50 ? 'Almost ready.' : 'Keep practising.';
    const html = `
      <div class="head"><h1 class="h1">Progress and notes</h1></div>
      <div class="grid2">
        <section class="card" aria-labelledby="sk"><p class="eyebrow" id="sk">Skills</p>
          <ul class="skills">${st.skills.map(([n, v]) => `<li><div class="skills__t"><span>${esc(n)}</span><b>${v}%</b></div><div class="bar"><i data-w="${v}" class="${v < 60 ? 'bar--low' : ''}"></i></div></li>`).join('')}</ul></section>
        <section class="card" aria-labelledby="rd"><p class="eyebrow" id="rd">Ready for test?</p>${dial(pct)}
          <p class="verdict"><b>${lead}</b> Focus on ${esc(order.join(' and '))}.</p>
          <p class="muted small">${st.practice.best != null ? `Best practice score: <b>${st.practice.best}/20</b>` : 'No practice test taken yet.'} <a href="#/practice">${st.practice.best != null ? 'Practise again' : 'Take one'}</a></p></section>
      </div>
      <section class="card" aria-labelledby="tl"><p class="eyebrow" id="tl">Last 5 lessons</p>
        ${last5.length ? `<ol class="tline">${last5.map((l) => `<li><i></i><div><div class="note__top"><b>Lesson ${l.no} · ${esc(R.instrOf(l.instr).name)}</b><span>${R.fmtDay(l.date)}</span></div><p>${esc(l.note)}</p>${stars(l.stars)}</div></li>`).join('')}</ol>` : stateBox('empty', 'No lessons yet', 'Your lesson notes will show up here.')}</section>
      <section class="card" aria-labelledby="hs"><p class="eyebrow" id="hs">Lesson history</p>
        ${history.length ? `<ul class="hist">${history.map((l) => `<li><span>${R.fmtDay(l.date)} · ${R.fmtMin(l.start)}</span>${l.status === 'late' ? `<em class="badge badge--warn">${ic.warn} Late cancel · lesson used</em>` : `<em class="badge badge--info">${ic.check} Cancelled · lesson returned</em>`}</li>`).join('')}</ul>` : stateBox('empty', 'Nothing here', 'Cancelled lessons will be listed here.')}</section>`;
    return {
      html,
      mount(el) {
        const n = $('.dial__n', el), v = $('.dial__v', el);
        requestAnimationFrame(() => { v.style.transition = 'stroke-dashoffset .6s ease-out'; v.style.strokeDashoffset = v.dataset.off; n.style.transition = 'transform .6s cubic-bezier(.3,1.4,.5,1)'; n.style.transformOrigin = '100px 100px'; n.style.transform = `rotate(${n.dataset.a}deg)`; });
      },
    };
  },
};
