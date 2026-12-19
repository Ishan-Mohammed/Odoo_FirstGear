import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as S from '../data.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, toast, stars, stateBox, $, $$ } from '../../learner/ui.js';
import { av, tag, learnerTags } from './shared.js';

export default {
  title: 'Lesson note',
  render(params) {
    const lid = decodeURIComponent(params[0] || '');
    const d = A.getNoteLesson(lid);
    if (!d) return { html: stateBox('empty', 'Lesson not found', 'It may have been moved. Go back to Today.') + '<p class="center"><a class="btn btn--primary" href="#/today">Back to Today</a></p>' };
    const { l, learner } = d;
    const lessonNo = l.no || (l.status === 'done' ? learner.done : learner.done + 1);
    const head = `<a class="backlink" href="#/today">${ic.back} Today</a>
      <div class="card rise nhead">${av(learner.name, 'av--big')}<div><h1 class="h2 h2--0">${esc(learner.name)}</h1><p class="muted">Lesson ${lessonNo} of ${learner.total} · ${LR.relDay(l.date)} ${LR.fmtRange(l.start, l.dur)}</p><div class="chips">${learnerTags(learner, l.instr)}</div></div></div>`;
    if (l.status === 'late') return { html: head + `<div class="warnbox">${ic.warn}<span>${R.lateBadge}. The lesson was cancelled under 3 hours before, so there is no note to add.</span></div>` };
    if (l.noteDone) {
      const n = learner.notes.find((x) => x.no === lessonNo) || learner.notes[0];
      return { html: head + `<div class="card rise"><p class="eyebrow">Your note</p><p>${esc(n ? n.text : 'Note saved.')}</p>${n ? stars(n.stars) : ''}</div><p class="okbox">${ic.check}<span>Note saved. ${esc(learner.name)} can see it on the Progress screen.</span></p>` };
    }
    const skillsHtml = S.SKILLS.map((s) => `<div class="sk" data-s="${esc(s)}"><button type="button" class="chip chip--btn" aria-pressed="false">${esc(s)}</button><span class="rate rate--s" hidden>${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="rate__s" data-r="${n}" aria-label="${n} star${n > 1 ? 's' : ''} for ${esc(s)}"><svg viewBox="0 0 24 24"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.3l1.1-6.2L3 9.7l6.2-.9z"/></svg></button>`).join('')}</span></div>`).join('');
    const html = `${head}
      <form id="nf" novalidate>
        <div class="card rise"><p class="eyebrow" id="at">Attendance</p>
          <div class="seg2 seg2--3" role="radiogroup" aria-labelledby="at">${[['present', 'Present'], ['late', 'Late'], ['noshow', 'No-show']].map(([v, t], i) => `<button type="button" role="radio" aria-checked="${i === 0}" class="${i === 0 ? 'is-on' : ''}" data-a="${v}">${t}</button>`).join('')}</div>
          <p class="hint hint--warn" id="nsMsg" hidden>${ic.warn}No-show: the learner's lesson is used and it is not counted in your hours.</p></div>
        <div class="card rise" id="skillCard"><p class="eyebrow">Skills worked on</p><p class="muted small">Tap a skill, then give it 1 to 5 stars.</p><div class="sks">${skillsHtml}</div></div>
        <div class="card rise"><p class="eyebrow">Quick notes</p><div class="chips">${R.QUICK.map((q) => `<button type="button" class="chip chip--btn" data-q="${esc(q)}" aria-pressed="false">${esc(q)}</button>`).join('')}</div>
          <label class="field"><span>Short note</span><textarea id="txt" rows="3" maxlength="300" placeholder="What went well? What should they practise?"></textarea></label></div>
        <div class="card rise"><label class="switch switch--row"><input type="checkbox" id="ready"><i></i><span>Mark ready for test</span></label></div>
        <p class="inline-err" id="nerr" role="alert" hidden>${ic.warn}<span></span></p>
        <button class="btn btn--primary btn--block" id="sub" type="submit">${ic.check} Submit note</button>
      </form>
      <div class="nsuccess" id="ns" hidden><svg viewBox="0 0 52 52" aria-hidden="true"><circle class="success__c" cx="26" cy="26" r="24" fill="none" stroke="currentColor" stroke-width="3"/><path class="success__t" d="M14 27l8 8 16-17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><h2 class="h2 h2--0">Note saved</h2><p id="nsText" class="muted"></p></div>`;
    return {
      html,
      mount(el, ctx) {
        const st = { attend: 'present', ratings: {}, chips: new Set() };
        el.addEventListener('click', (e) => {
          const a = e.target.closest('[data-a]'); if (a) { st.attend = a.dataset.a; $$('[data-a]', el).forEach((b) => { const on = b === a; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); }); $('#nsMsg', el).hidden = st.attend !== 'noshow'; $('#skillCard', el).classList.toggle('dim', st.attend === 'noshow'); return; }
          const sk = e.target.closest('.sk');
          if (sk && e.target.closest('.chip--btn')) {
            const name = sk.dataset.s, b = $('.chip--btn', sk), rt = $('.rate', sk);
            if (name in st.ratings) { delete st.ratings[name]; b.setAttribute('aria-pressed', 'false'); rt.hidden = true; } else { st.ratings[name] = 3; b.setAttribute('aria-pressed', 'true'); rt.hidden = false; paintRate(rt, 3); }
            return;
          }
          const r = e.target.closest('.rate__s'); if (r) { const sk2 = r.closest('.sk'); st.ratings[sk2.dataset.s] = +r.dataset.r; paintRate($('.rate', sk2), +r.dataset.r); return; }
          const q = e.target.closest('[data-q]'); if (q) { const on = !st.chips.has(q.dataset.q); on ? st.chips.add(q.dataset.q) : st.chips.delete(q.dataset.q); q.setAttribute('aria-pressed', on); }
        });
        const paintRate = (rt, n) => $$('.rate__s', rt).forEach((b) => b.classList.toggle('on', +b.dataset.r <= n));
        $('#nf', el).addEventListener('submit', (e) => {
          e.preventDefault(); const err = $('#nerr', el);
          const txt = $('#txt', el).value;
          if (st.attend !== 'noshow' && !Object.keys(st.ratings).length && !st.chips.size && !txt.trim()) { err.hidden = false; $('span', err).textContent = 'Pick at least one skill, a quick note or write a short note.'; err.scrollIntoView({ block: 'center' }); return; }
          err.hidden = true;
          let r; try { r = A.submitNote(lid, { attend: st.attend, ratings: st.ratings, chips: [...st.chips], text: txt, ready: $('#ready', el).checked }); } catch (x) { err.hidden = false; $('span', err).textContent = 'Could not save. Check your connection and try again.'; return; }
          if (!r.ok) { err.hidden = false; $('span', err).textContent = r.msg; return; }
          $('#nf', el).hidden = true; const ns = $('#ns', el); ns.hidden = false; $('#nsText', el).textContent = r.ready ? R.readyMsg : 'It is on the learner\'s Progress screen now.';
          ns.classList.add('go'); toast(r.ready ? R.readyMsg : 'Note saved', 'ok');
          sessionStorage.setItem('fg_justdone', lid);
          setTimeout(() => { location.hash = '#/today'; }, 1300);
        });
      },
    };
  },
};
