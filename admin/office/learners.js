/* Learners: filterable table and the learner profile (Overview, Documents, Lessons, Payments, Licence, Notes). */
import * as A from '../aapi.js';
import * as SYNC from '../../sync.js';
import * as D from '../adata.js';
import * as AR from '../arules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, $, $$, toast, bdg, drawer, sheet, field, table, licBadge, readyBadge, av, inr, iname, stateBox, tabs, carSvg, stars as starsHtml } from '../ashared.js';
import { openBookTest, miniStepper, dayLabel, balLabel } from './licence.js';
import { openRecordPayment } from './payments.js';
import { openParentLink } from './parentlink.js';

const carName = (id) => (LR.carOf(id) || { name: id || '—' }).name;
export const list = {
  title: 'Learners',
  async render() {
    const all = A.roster();
    const f = { q: '', course: '', instr: '', stage: '', due: false };
    const rowsHtml = () => {
      const rs = all.filter((l) => (!f.q || l.name.toLowerCase().includes(f.q) || l.phone.replace(/\s/g, '').includes(f.q.replace(/\s/g, ''))) && (!f.course || l.course === f.course) && (!f.instr || l.instr === f.instr) && (!f.stage || l.stage === f.stage) && (!f.due || l.due > 0));
      $('#lcount').textContent = `${rs.length} of ${all.length} learners`;
      return table([
        { h: 'Learner', f: (l) => `<a class="who" href="#/learners/${esc(l.id)}">${av(l.name)}<span><b>${esc(l.name)}</b><small>${esc(l.phone)} · ${esc(l.area)}</small></span></a>` }, { h: 'Course', f: (l) => esc(l.courseName) },
        { h: 'Instructor', f: (l) => esc(iname(l.instr)) }, { h: 'Lessons', f: (l) => `<span class="lbar"><i style="width:${Math.min(100, (l.done / l.total) * 100)}%"></i></span><small>${l.done} of ${l.total}</small>` },
        { h: 'Status', f: miniStepper }, { h: 'Balance', f: balLabel }, { h: '', c: 'act', f: (l) => `<a class="btn btn--ghost btn--sm" href="#/learners/${esc(l.id)}">Open</a>` },
      ], rs, { cls: 'tbl--dense', empty: 'No learner matches these filters. Clear a filter to see more.' });
    };
    return {
      html: `<div class="head rise"><div><h1 class="h1">Learners</h1><p class="muted" id="lcount"></p></div><a class="btn btn--primary" href="#/enrol">${ic.plus} Enrol learner</a></div>
      <div class="filters rise"><label class="fsearch">${ic.search}<input id="fq" type="search" placeholder="Name or phone" aria-label="Search learners"></label>
        <select id="fc" aria-label="Course"><option value="">All courses</option>${D.COURSES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}</select>
        <select id="fi" aria-label="Instructor"><option value="">All instructors</option>${Object.entries(D.INSTR_NAMES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
        <select id="fs" aria-label="Status"><option value="">All statuses</option>${D.STAGES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
        <label class="switch"><input type="checkbox" id="fd"><i></i><span>Balance due</span></label></div>
      <div class="card" id="ltable"></div>`,
      mount(el) {
        const draw = () => { $('#ltable', el).innerHTML = rowsHtml(); };
        $('#fq', el).addEventListener('input', (e) => { f.q = e.target.value.trim().toLowerCase(); draw(); });
        $('#fc', el).addEventListener('change', (e) => { f.course = e.target.value; draw(); }); $('#fi', el).addEventListener('change', (e) => { f.instr = e.target.value; draw(); });
        $('#fs', el).addEventListener('change', (e) => { f.stage = e.target.value; draw(); }); $('#fd', el).addEventListener('change', (e) => { f.due = e.target.checked; draw(); });
        draw();
      },
    };
  },
};

export const view = {
  title: 'Learner',
  async render(params) {
    const l = A.learnerById(params[0]);
    if (!l) return { html: `<a class="btn btn--ghost btn--sm" href="#/learners">${ic.back} Learners</a>${stateBox('empty', 'Learner not found', 'This learner is not on the list.')}` };
    const st = { tab: sessionStorage.getItem('fg_ltab') || 'overview' };
    const wrap = (inner) => inner;
    const TABS = [['overview', 'Overview'], ['documents', 'Documents'], ['lessons', 'Lessons'], ['payments', 'Payments'], ['licence', 'Licence'], ['notes', 'Notes']];
    const panels = {
      overview: () => `<div class="grid3"><div class="card rise"><span class="eyebrow">Lessons</span><b class="big">${l.done} <small>of ${l.total}</small></b><div class="lbar lbar--l"><i style="width:${Math.min(100, (l.done / l.total) * 100)}%"></i></div><small class="plan">${l.lessonsLeft != null ? `${l.lessonsLeft} left` : ''}${l.late ? `${l.lessonsLeft != null ? ' · ' : ''}${l.late} late cancel${l.late > 1 ? 's' : ''} counted as used` : ''}</small></div>
        <div class="card rise"><span class="eyebrow">Test readiness</span><b class="big">${l.ready}%</b>${readyBadge(AR.readyOf(l.ready))}</div>
        <div class="card rise ${l.due ? 'card--due' : ''}"><span class="eyebrow">Balance</span><b class="big">${inr(l.due)}</b>${l.due ? `<small class="plan">${AR.planLine(l.paid, l.due)}</small>` : bdg('Paid in full', 'ok', 'check')}</div></div>
        ${l.skills && l.skills.length ? `<div class="card rise"><span class="eyebrow">Skills</span><ul class="skbars">${l.skills.map(([n, v]) => `<li><span>${esc(n)}</span><span class="lbar"><i style="width:${v}%"></i></span><b>${v}%</b></li>`).join('')}</ul></div>` : ''}
        <div class="card rise"><span class="eyebrow">Profile</span><dl class="dl"><dt>Phone</dt><dd>${esc(l.phone)}</dd><dt>Area</dt><dd>${esc(l.area)}, Pune</dd><dt>Instructor</dt><dd>${esc(iname(l.instr))}${l.women ? ' · ' + bdg('Prefers a woman instructor', 'info', 'woman') : ''}</dd>${l.parent ? `<dt>Parent</dt><dd>${esc(l.parent)}</dd>` : ''}<dt>Joined</dt><dd>${esc(LR.fmtDate(l.joined))}</dd></dl></div>`,
      documents: () => `<div class="card rise"><ul class="docs">${['ID proof', 'Address proof', 'Passport photos'].map((n, i) => `<li><div><b>${n}</b></div><div class="docs__s">${l.docs[i] === 'ok' ? bdg('Verified', 'ok', 'check') : l.docs[i] === 'up' ? bdg('Uploaded', 'info', 'upload') : bdg('Not collected', 'warn', 'info')}</div><div class="docs__b">${l.docFiles && l.docFiles[['aadhaar', 'address', 'photos'][i]] ? `<button class="btn btn--ghost btn--sm" data-view="${['aadhaar', 'address', 'photos'][i]}" title="${esc(l.docFiles[['aadhaar', 'address', 'photos'][i]].name)}">View file</button>` : ''}${l.docs[i] === 'up' ? `<button class="btn btn--primary btn--sm" data-ver="${i}">Mark verified</button>` : ''}</div></li>`).join('')}</ul><p class="muted small">Each document is collected once. Verified documents are never asked for again.</p></div>`,
      lessons: () => { const h = A.lessonHistory(l.id); return `<div class="card rise">${h.length ? `<ul class="hist">${h.map((x) => `<li><b>${esc(LR.fmtDay(x.date))}</b><span>${x.start ? AR.t12(x.start) : ''}</span><span>${esc(iname(x.instr))}${x.car ? ' · ' + esc(carName(x.car)) : ''}</span>${x.status === 'late' ? bdg(AR.lateBadge, 'bad', 'warn') : x.status === 'refunded' ? bdg('Refunded · override', 'info', 'check') : x.status === 'done' ? bdg(x.no ? `Lesson ${x.no} done` : 'Done', 'ok', 'check') : bdg('Upcoming', 'info', 'clock')}</li>`).join('')}</ul>` : stateBox('empty', 'No lessons yet', 'Book the first lesson from the timetable.')}</div>`; },
      payments: () => { const ps = A.paymentsOf(l.id); return `<div class="card rise"><div class="head"><div><b>${inr(l.paid)} paid of ${inr(l.fee)}</b>${l.due ? `<p class="plan">${AR.planLine(l.paid, l.due)}</p>` : ''}</div>${l.due ? `<button class="btn btn--primary btn--sm" id="recPay">Record payment</button>` : ''}</div>${ps.length ? `<ul class="hist">${ps.map((p) => `<li><b>${esc(LR.fmtDay(p.date))}</b><span>${esc(p.desc)}</span><span>${esc(p.method)}</span><b>${inr(p.amount)}</b><a href="#/payments" data-inv="${esc(p.id)}">${esc(p.inv)}</a></li>`).join('')}</ul>` : '<p class="muted">No payments on file.</p>'}</div>`; },
      licence: () => { const ix = { docs: 0, applied: 1, wait: 2, booked: 3, passed: 4, failed: 4 }[l.stage]; const g = AR.testGate(l);
        return `<div class="card rise"><div class="jr"><div class="jr__track"><i class="jr__fill" style="width:${(ix / 4) * 100}%"></i><span class="jr__car" style="left:${(ix / 4) * 100}%">${carSvg}</span></div><ol class="jr__stops">${['Documents', "Learner's licence", '30-day wait', 'Test', 'Result'].map((s, i) => `<li class="${i < ix ? 'd' : i === ix ? 'c' : ''}"><i></i><span>${s}</span></li>`).join('')}</ol></div>
        <dl class="dl"><dt>Learner's licence</dt><dd>${l.ll ? `Issued ${esc(LR.fmtDate(l.ll))} · ${esc(dayLabel(l))}` : 'Not issued yet'}</dd>${l.ll ? `<dt>Expires</dt><dd>${esc(LR.fmtDate(AR.llExpiry(l.ll)))} ${['passed', 'failed'].includes(l.stage) ? '' : licBadge(l.ll)}</dd>` : ''}<dt>RTO test</dt><dd>${l.test ? `${esc(LR.fmtDate(l.test.date))} · ${AR.t12(l.test.time)} ${readyBadge(l.test.ready)}` : g.ok ? 'Ready to book' : esc(g.reason)}</dd><dt>Test car</dt><dd>The car the learner practised in (${esc(carName(A.practiceCar(l)))})</dd></dl></div>`; },
      notes: () => { const ns = A.notesOf(l.id); return `<div class="card rise">${ns.length ? `<ul class="hist hist--n">${ns.map((n) => `<li><b>${esc(LR.fmtDay(n.date))}</b><span>${esc(iname(n.instr))}${n.no ? ` · Lesson ${n.no}` : ''}</span><p>${esc(n.text)}</p>${starsHtml(n.stars || 3)}</li>`).join('')}</ul>` : stateBox('empty', 'No notes yet', 'Notes appear after the instructor finishes a lesson.')}</div>`; },
    };
    return {
      html: `<a class="btn btn--ghost btn--sm rise" href="#/learners">${ic.back} Learners</a>
      <div class="phead rise">${av(l.name, 'av--big')}<div><h1 class="h1">${esc(l.name)}</h1><p class="muted">${esc(l.courseName)} · ${esc(l.phone)} · ${esc(l.area)}${l.parent ? ` · Parent: ${esc(l.parent)}` : ''}</p><div class="chips">${miniStepper(l)}${l.women ? bdg('Prefers a woman instructor', 'info', 'woman') : ''}${l.due ? bdg(`${inr(l.due)} due`, 'warn', 'rupee') : ''}</div></div>
        <div class="phead__a"><button class="btn btn--ghost btn--sm" id="aRe">${ic.swap} Reassign instructor</button><button class="btn btn--ghost btn--sm" id="aMsg">${ic.chat} Message</button><button class="btn btn--ghost btn--sm" id="aParent">${ic.share} Parent link</button><button class="btn btn--primary btn--sm" id="aTest">${ic.flag} Book test</button></div></div>
      ${tabs(TABS, st.tab, 'data-ltab')}<div id="panel">${panels[st.tab]()}</div>`,
      mount(el, ctx) {
        const draw = () => { $('#panel', el).innerHTML = panels[st.tab](); sessionStorage.setItem('fg_ltab', st.tab); $$('[data-ltab]', el).forEach((b) => { const on = b.dataset.ltab === st.tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); }); };
        $$('[data-ltab]', el).forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.ltab; draw(); })); draw();
        el.addEventListener('click', (e) => {
          const v = e.target.closest('[data-ver]'); if (v) { A.markDoc(l.id, +v.dataset.ver, 'ok'); toast('Document verified', 'ok'); ctx.refresh({ noAnim: true }); }
          const vw = e.target.closest('[data-view]'); if (vw) {
            const f = l.docFiles && l.docFiles[vw.dataset.view]; if (!f) return;
            const win = window.open('', '_blank'); vw.disabled = true;
            SYNC.docUrl(f.path).then((u) => { vw.disabled = false; if (u && win) win.location.href = u; else { if (win) win.close(); toast('Could not open the file. Try again.', 'bad'); } });
          }
          if (e.target.closest('#recPay')) openRecordPayment({ learner: l.id, done: () => ctx.refresh({ noAnim: true }) });
        });
        $('#aParent', el).addEventListener('click', () => openParentLink(l));
        $('#aTest', el).addEventListener('click', () => { const g = AR.testGate(l); if (!g.ok) toast(g.reason, 'warn'); openBookTest(l, () => ctx.refresh({ noAnim: true })); });
        $('#aMsg', el).addEventListener('click', () => { const s = sheet({ title: `Message ${l.name}`, html: `${field('Message', `<textarea id="mTxt" rows="3">Hi ${esc(l.name.split(' ')[0])}, this is FirstGear Driving School. </textarea>`)}<p class="muted small">Demo only. No message is really sent.</p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn btn--primary" id="mGo">Send</button></div>` }); $('#mGo', s.el).addEventListener('click', () => { s.close(); toast(`Message sent to ${l.name} (demo)`, 'ok'); }); });
        $('#aRe', el).addEventListener('click', () => {
          const s = drawer({ title: `Reassign ${l.name}`, html: `<p class="muted small">Now with ${esc(iname(l.instr))}. Future lessons move too when the new instructor is free.</p>${l.women ? '<p class="callout callout--info">' + ic.woman + 'This learner prefers a woman instructor. Showing Sunita Pawar and Meera Kulkarni.</p>' : ''}
            <ul class="pick">${Object.keys(D.INSTR_NAMES).filter((id) => !D.INACTIVE.has(id) && (!l.women || D.WOMEN.includes(id))).map((id) => `<li><button class="btn ${id === l.instr ? 'btn--primary' : 'btn--ghost'}" data-i="${id}" ${id === l.instr ? 'disabled' : ''}>${esc(iname(id))}${id === 'anil' ? ' · on leave' : ''}</button></li>`).join('')}</ul><p class="field__err" id="rErr" role="alert"></p>` });
          s.el.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; let r; try { r = A.reassignLearner(l.id, b.dataset.i); } catch (x) { r = { ok: false, msg: 'That did not work. Try again.' }; } if (!r.ok) { $('#rErr', s.el).textContent = r.msg; return; } s.close(); toast(`Now with ${r.name}${r.moved ? ` · ${AR.plural(r.moved, 'lesson')} moved` : ''}${r.kept ? ` · ${r.kept} stayed (instructor busy)` : ''}`, 'ok'); ctx.refresh({ noAnim: true }); });
        });
      },
    };
  },
};
