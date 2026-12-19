import * as R from '../rules.js';
import * as api from '../api.js';
import { ic, esc, ring, animate, countUp, toast, $, $$, stateBox, reduce } from '../ui.js';

const LETTERS = 'ABCD';
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default {
  title: 'Practice test',
  render() {
    const best = api.getJourney().practice.best;
    return {
      html: `<div class="head"><h1 class="h1">Practice test</h1></div><div id="pt"></div>`,
      mount(el) {
        const box = $('#pt', el);
        let qs = [], i = 0, res = [], picked = null, secs = 900, timer = null;
        const stop = () => { clearInterval(timer); timer = null; };
        const intro = () => {
          stop();
          const b = api.getJourney().practice.best;
          box.innerHTML = `<section class="card pt-intro"><p class="eyebrow">Road signs and rules</p><h2 class="h2 h2--0">Are you ready?</h2>
            <ul class="facts facts--big"><li>${ic.practice}<span><b>20</b> questions</span></li><li>${ic.clock}<span><b>15</b> minutes</span></li><li>${ic.check}<span>Pass at <b>12</b></span></li></ul>
            <p class="muted">${b != null ? `Your best score: <b>${b}/20</b>` : 'You have not taken a practice test yet.'}</p>
            <button class="btn btn--primary" id="start" data-autofocus>Start the test</button></section>`;
          $('#start', box).addEventListener('click', start);
        };
        function start() {
          try { qs = api.getQuestions(); } catch (e) { box.innerHTML = stateBox('error', 'Could not load questions', 'Check your connection and try again.', 'Retry'); $('[data-retry]', box).addEventListener('click', start); return; }
          i = 0; res = []; picked = null; secs = 900; stop();
          timer = setInterval(() => { secs--; const t = $('#clock', box); if (t) { t.textContent = mmss(secs); t.classList.toggle('low', secs <= 60); } if (secs <= 0) finish(true); }, 1000);
          question();
        }
        function question() {
          const q = qs[i]; picked = null;
          box.innerHTML = `<div class="pt-top"><span class="chip chip--big" role="timer"><span aria-hidden="true">${ic.clock}</span> <b id="clock">${mmss(secs)}</b></span><span class="muted">Question ${i + 1} of ${qs.length}</span></div>
            <div class="dots" role="img" aria-label="Question ${i + 1} of 20">${qs.map((_, k) => `<i class="${k < res.length ? (res[k].ok ? 'ok' : 'bad') : k === i ? 'now' : ''}"></i>`).join('')}</div>
            <section class="card q"><div class="q__t">${q.svg ? `<div class="sign">${q.svg}</div>` : ''}<h2 class="h2 h2--0">${esc(q.q)}</h2></div>
            <div class="opts" role="group" aria-label="Answers">${q.options.map((o, k) => `<button class="opt" data-k="${k}"><b>${LETTERS[k]}</b><span>${esc(o)}</span></button>`).join('')}</div>
            <p class="fb" id="fb" role="status" aria-live="polite"></p>
            <div class="row"><button class="btn btn--primary" id="next" hidden>${i === qs.length - 1 ? 'See result' : 'Next question'}</button></div></section>`;
          $$('.opt', box)[0].focus({ preventScroll: true });
        }
        function answer(k) {
          if (picked != null) return; picked = k; const q = qs[i], ok = k === q.answer;
          res.push({ q, k, ok });
          $$('.opt', box).forEach((b, n) => { b.disabled = true; if (n === q.answer) b.classList.add('is-ok'); if (n === k && !ok) b.classList.add('is-bad'); });
          $('#fb', box).innerHTML = ok ? `<span class="t-ok">${ic.check} Correct</span>` : `<span class="t-bad">${ic.x} Not quite.</span> The answer is <b>${LETTERS[q.answer]}: ${esc(q.options[q.answer])}</b>`;
          const nx = $('#next', box); nx.hidden = false; nx.focus({ preventScroll: true });
        }
        function finish() {
          stop();
          const score = res.filter((r) => r.ok).length;
          let note = '';
          try { api.submitAttempt(score); } catch (e) { note = 'Your score could not be saved. '; }
          const v = R.verdict(score), wrong = res.filter((r) => !r.ok);
          const unanswered = qs.slice(res.length).map((q) => ({ q, k: null, ok: false }));
          const review = [...wrong, ...unanswered];
          box.innerHTML = `<section class="card result"><p class="eyebrow">Your result</p>
            ${ring({ pct: (score / 20) * 100, size: 150, stroke: 12, color: v.level === 'ok' ? 'var(--success)' : v.level === 'warn' ? 'var(--warning)' : 'var(--danger)', center: `<b id="sc">0</b><span>of 20</span>` })}
            <p class="verdict verdict--${v.level}">${v.level === 'ok' ? ic.check : v.level === 'warn' ? ic.info : ic.x} ${esc(v.text)}</p>
            <p class="muted">${note}Pass mark is ${R.PASS_MARK}. Best score: <b>${api.getJourney().practice.best}/20</b></p>
            <div class="row"><button class="btn btn--primary" id="again">Try again</button><a class="btn btn--ghost" href="#/progress">See progress</a></div></section>
            <section class="card"><p class="eyebrow">Review wrong answers (${review.length})</p>
            ${review.length ? `<ul class="rev">${review.map((r) => `<li>${r.q.svg ? `<div class="sign sign--s">${r.q.svg}</div>` : ''}<div><b>${esc(r.q.q)}</b><p class="t-bad">Your answer: ${r.k == null ? 'No answer' : esc(r.q.options[r.k])}</p><p class="t-ok">Correct: ${esc(r.q.options[r.q.answer])}</p></div></li>`).join('')}</ul>` : stateBox('empty', 'Full marks!', 'Nothing to review. Great work.')}</section>`;
          animate(box); countUp($('#sc', box), score);
          $('#again', box).addEventListener('click', start);
        }
        box.addEventListener('click', (e) => {
          const o = e.target.closest('.opt'); if (o) return answer(+o.dataset.k);
          if (e.target.closest('#next')) { if (i === qs.length - 1) finish(); else { i++; question(); } }
        });
        intro();
        return stop;
      },
    };
  },
};
