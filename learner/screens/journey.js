import { TODAY } from '../seed.js';
import * as R from '../rules.js';
import * as api from '../api.js';
import { ic, esc, carSvg, toast, confetti, $, $$, reduce, stars } from '../ui.js';

const pct = (i) => 10 + 20 * i;
const STOP_IC = [ic.docs, ic.practice, ic.clock, ic.flag, ic.trophy];
const sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
const LOOP_R = 38;

function gateHtml(st) {
  const g = R.testGate(st), j = st.journey;
  if (j.stage !== 'wait') return '';
  if (j.testBooked) return `<div class="okbox">${ic.check}<span>Test booked for <b>${R.fmtDate(j.testDate)}</b> · ${esc(R.carLabel('car3'))}</span></div>`;
  return `<div class="tgate">
    <button class="btn ${g.locked ? 'btn--locked' : 'btn--primary'}" id="bookTest" ${g.locked ? 'aria-disabled="true"' : ''} aria-describedby="tgTip" title="${g.dateLock ? esc(g.tip) : ''}">${g.locked ? ic.lock : ic.flag} ${g.locked ? 'Book test' : 'Book my RTO test'}</button>
    <div class="tgate__t" id="tgTip">
      ${g.dateLock ? `<p class="hint hint--warn">${ic.lock} ${esc(g.dateText)}</p><p class="muted small">${esc(g.tip)}</p>` : `<p class="hint hint--ok">${ic.check} Your test is unlocked.</p>`}
      ${g.bal ? `<p class="hint hint--warn">${ic.lock} ${esc(g.balText)} <a href="#/bills">Pay now</a></p>` : ''}
    </div></div>`;
}

export default {
  title: 'Licence journey',
  render() {
    const st = api.getJourney(), j = st.journey, days = R.licenceDays(st);
    if (R.noLicenceYet(st)) { const cur0 = R.currentStop(st); return { html: `<div class="head"><h1 class="h1">Licence journey</h1></div><section class="card"><ol class="jstrip" aria-label="Licence journey">${R.STOPS.map((s, i) => `<li class="jdot ${i < cur0 ? 'is-done' : i === cur0 ? 'is-now' : ''}"><i>${i < cur0 ? ic.check : i + 1}</i><small>${s}</small></li>`).join('')}</ol><p style="margin-top:14px"><b>${cur0 === 0 ? 'Next: hand in your documents.' : "Your learner's licence has been applied for."}</b></p><p class="muted" style="margin-top:6px">You have no learner's licence yet, so there are no dates to show. Once the licence is issued, the 30-day wait before the RTO test starts counting here.</p></section>`, mount() {} }; }
    const cur = R.currentStop(st), shown = Math.min(30, days);
    const exp = R.licenceExpiry(st), span = R.diffDays(exp, st.licence.issue), validPct = Math.min(100, Math.round((days / span) * 100));
    const name = st.learner.name.toUpperCase();
    const html = `
      <div class="head"><h1 class="h1">Licence journey</h1><span class="chip chip--big">Day ${shown} of 30</span></div>
      <section class="card jcard" aria-label="Your road to the licence">
        <div class="road ${j.stage === 'failed' ? 'has-loop' : ''}" id="road">
          <div class="road__bed" id="bed"><i></i></div>
          ${R.STOPS.map((s, i) => `<div class="stop ${i < cur ? 'is-done' : i === cur ? 'is-now' : ''}" data-i="${i}" style="left:${pct(i)}%"><span class="stop__c">${i < cur ? ic.check : STOP_IC[i]}</span><b>${s}</b></div>`).join('')}
          <div class="tl" id="tl" hidden aria-hidden="true"><i class="l r"></i><i class="l a"></i><i class="l g"></i></div>
          <div class="gate" id="gate" hidden aria-hidden="true"><span>GO</span></div>
          <div class="flag" id="flag" hidden aria-hidden="true">🏁</div>
          <svg class="loop" id="loop" hidden aria-hidden="true"><circle id="loopC" fill="none" stroke="var(--warning)" stroke-width="3" stroke-dasharray="7 6"/></svg>
          <div class="rcar" id="rcar" aria-hidden="true">${carSvg}</div>
        </div>
        <p class="jday" id="jday"><b>Day ${shown} of 30</b> · Test unlocks ${R.fmtDate(R.testUnlockDate(st))}</p>
        <div class="ticks" id="ticks" role="img" aria-label="${shown} of 30 days done">${Array.from({ length: 30 }, (_, i) => `<i class="${i < shown ? 'on' : ''}"></i>`).join('')}</div>
        <div class="valid"><div class="valid__t"><span>Learner's licence valid till <b>${R.fmtDate(exp)}</b></span><span>${R.expiryDaysLeft(st)} days left</span></div><div class="bar bar--thin"><i data-w="${validPct}"></i></div></div>
        <div id="gateBox">${gateHtml(st)}</div>
        <div id="testInfo" ${j.stage === 'testday' ? '' : 'hidden'} class="infobox">${ic.car}<span><b>Today is test day.</b> Your test car: ${esc(R.carLabel('car3'))}, the car you practised in.</span></div>
        <div id="failBox" hidden>
          <div class="warnbox warnbox--soft" role="status">${ic.info}<span><b>Almost there.</b> Let's fix reverse parking.</span></div>
          <div class="chips"><span class="chip">2 extra lessons · ${R.inr(R.EXTRA_BASE)} each</span><span class="chip">New test date: 24 Jan 2027</span></div>
          <a class="btn btn--primary" href="#/book">Book 2 extra lessons</a>
        </div>
        <div id="passBox" hidden>
          <div class="flipwrap"><div class="flip" id="flip"><div class="flip__f"><b>L</b><small>Learner</small></div><div class="flip__b"><div class="dl"><small>FirstGear · Driving Licence</small><b>${esc(name)}</b><span>Class: LMV · Issued ${R.fmtDate(TODAY)}</span><i>${ic.trophy}</i></div></div></div></div>
          <div class="slideups">
            <section class="card su" id="rateCard"><p class="eyebrow">Rate your experience</p>
              ${j.rated ? `<p>Thanks for rating us ${stars(j.rating)}</p>` : `<div class="rate" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => `<button class="rate__s" role="radio" aria-checked="false" data-n="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">${ic.star}</button>`).join('')}</div>
              <label class="field"><span>Comment (optional)</span><textarea id="rateTxt" rows="2" maxlength="200" placeholder="Tell us how it went"></textarea></label><button class="btn btn--primary" id="rateGo" disabled>Send rating</button>`}</section>
            <section class="card su"><p class="eyebrow">Next course</p><h3 class="h3">Refresher</h3><p class="muted">${R.inr(700)} per lesson. Get your confidence back after a break.</p><a class="btn btn--ghost" href="#/book">Book a refresher lesson</a></section>
          </div>
        </div>
      </section>
      <details class="demo card" id="demoJ"><summary>Demo controls</summary>
        <label class="field"><span>Days since learner's licence: <b id="dval">${shown}</b></span><input type="range" min="0" max="30" value="${shown}" id="dslider" aria-label="Days since learner's licence"></label>
        <div class="row row--wrap"><button class="btn btn--ghost" data-d="unlock">Unlock test</button><button class="btn btn--ghost" data-d="testday">Set Test day</button><button class="btn btn--ghost" data-d="pass">Mark Pass</button><button class="btn btn--ghost" data-d="fail">Mark Fail</button><button class="btn btn--ghost" data-d="wait">Back to waiting</button></div>
      </details>`;
    return {
      html,
      async mount(el, { refresh }) {
        const road = $('#road', el), car = $('#rcar', el), tl = $('#tl', el);
        const st2 = api.getJourney(), g = st2.journey, stage = g.stage, changed = g.changed;
        const left = (p) => `calc(${p}% - 23px)`;
        const place = (p) => { car.style.left = left(p); car.style.top = ''; car.style.transform = ''; };
        const drive = (a, b, ms = 1200) => {
          if (reduce) { place(b); return Promise.resolve(); }
          const an = car.animate([{ left: left(a) }, { left: left(b) }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
          return an.finished.then(() => { place(b); an.cancel(); });
        };
        const light = (c) => { tl.hidden = false; tl.className = 'tl is-' + c; };
        const show = (id) => { const x = $(id, el); x.hidden = false; return x; };
        const showStatic = () => {
          if (stage === 'testday') { light('g'); show('#testInfo'); }
          if (stage === 'failed') { light('r'); show('#failBox'); drawLoop(); }
          if (stage === 'passed') { light('g'); show('#gate'); show('#flag'); show('#passBox'); $('#flip', el).classList.add('is-flipped'); $$('.su', el).forEach((c) => c.classList.add('in')); }
        };
        function drawLoop() {
          const W = road.clientWidth, cx = W * 0.7, cy = 70 + 24 + LOOP_R;
          const svg = $('#loop', el); svg.hidden = false; svg.setAttribute('width', W); svg.setAttribute('height', 200);
          const c = $('#loopC', el); c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', LOOP_R);
        }
        async function driveLoop() {
          if (reduce) return;
          const W = road.clientWidth, cx = W * 0.7, cy = 70 + 24 + LOOP_R, N = 48, kf = [];
          kf.push({ left: `${cx - 23}px`, top: '58px', transform: 'rotate(90deg)' });
          for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + (i / N) * 2 * Math.PI; kf.push({ left: `${cx + LOOP_R * Math.cos(a) - 23}px`, top: `${cy + LOOP_R * Math.sin(a) - 14}px`, transform: `rotate(${(a * 180) / Math.PI + 90}deg)` }); }
          kf.push({ left: `${cx - 23}px`, top: '58px', transform: 'rotate(-90deg)' });
          kf.push({ left: `${cx - 23}px`, top: '', transform: '' });
          const an = car.animate(kf.map((k) => ({ ...k, top: k.top || '58px' })), { duration: 2200, easing: 'linear', fill: 'forwards' });
          await an.finished; place(70); an.cancel();
        }

        /* 1. the road draws, stops pop in, car drives to the current stop */
        if (!reduce) {
          $('#bed', el).classList.add('draw');
          $$('.stop', el).forEach((s, i) => { s.style.animationDelay = `${0.8 + i * 0.08}s`; s.classList.add('pop'); });
        }
        place(10);
        await sleep(reduce ? 0 : 900);
        if (!el.isConnected) return;
        const target = stage === 'passed' ? 70 : stage === 'failed' ? 64 : stage === 'testday' ? 70 : pct(R.currentStop(st2));
        await drive(10, target, 1200);
        if (!el.isConnected) return;

        /* 2. special sequences, played once when the demo button was pressed */
        if (stage === 'testday' && changed === 'testday') {
          show('#testInfo'); light('r'); await sleep(550); light('a'); await sleep(550); light('g');
        } else if (stage === 'passed' && changed === 'passed') {
          light('g'); show('#gate'); await drive(70, 90, 1200); show('#flag'); await sleep(350);
          show('#passBox'); await sleep(450); $('#flip', el).classList.add('is-flipped'); await sleep(450); confetti($('.jcard', el)); await sleep(500);
          $$('.su', el).forEach((c, i) => setTimeout(() => c.classList.add('in'), i * 120));
        } else if (stage === 'failed' && changed === 'failed') {
          light('r'); await sleep(250);
          if (!reduce) { await car.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 300 }).finished; }
          show('#failBox'); road.classList.add('has-loop'); drawLoop();
          await sleep(300); await drive(64, 70, 500); await driveLoop();
        } else {
          if (stage === 'passed') { show('#gate'); await drive(70, 90, 1); }
          showStatic();
        }
        if (stage === 'passed' && changed !== 'passed') place(90);
        if (stage === 'failed') place(70);
        api.clearChanged();
        if (stage === 'passed') place(90);

        /* controls */
        el.addEventListener('click', (e) => {
          if (e.target.closest('#bookTest')) {
            const r = api.bookTest();
            if (!r.ok) return toast(r.msg, 'warn');
            toast(`Test booked for ${R.fmtDate(r.date)}`); return refresh({ keep: true });
          }
          const d = e.target.closest('[data-d]');
          if (d) {
            const k = d.dataset.d;
            if (k === 'unlock') api.setLicenceDay(30);
            if (k === 'wait') api.setLicenceDay(Math.min(30, R.licenceDays(api.getJourney())));
            if (k === 'testday') api.setStage('testday');
            if (k === 'pass') api.setStage('passed');
            if (k === 'fail') api.setStage('failed');
            refresh({ keep: true });
          }
          const s = e.target.closest('.rate__s');
          if (s) { $$('.rate__s', el).forEach((b) => { const on = +b.dataset.n <= +s.dataset.n; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(+b.dataset.n === +s.dataset.n)); }); el.dataset.stars = s.dataset.n; $('#rateGo', el).disabled = false; }
          if (e.target.closest('#rateGo')) { api.rateExperience(+el.dataset.stars, ($('#rateTxt', el) || {}).value || ''); toast('Thanks for your rating'); refresh({ keep: true, noAnim: true }); }
        });
        const sl = $('#dslider', el);
        sl.addEventListener('input', () => { const n = +sl.value; $('#dval', el).textContent = n; $$('#ticks i', el).forEach((t, i) => t.classList.toggle('on', i < n)); });
        sl.addEventListener('change', () => { api.setLicenceDay(+sl.value); refresh({ keep: true }); });
        if (el.dataset.demo === '1') $('#demoJ', el).open = true;
        $('#demoJ', el).addEventListener('toggle', (e) => { sessionStorage.fg_demoj = e.target.open ? '1' : ''; });
        if (sessionStorage.fg_demoj) $('#demoJ', el).open = true;
      },
    };
  },
};
