/* Enquiries kanban, "New enquiry" drawer, and the 5-step Enrol flow. */
import * as A from '../aapi.js';
import * as D from '../adata.js';
import * as AR from '../arules.js';
import * as LR from '../../learner/rules.js';
import { openParentLink } from './parentlink.js';
import { confetti } from '../../learner/ui.js';
import { ic, esc, $, $$, toast, bdg, drawer, sheet, field, seg, bindSeg, segVal, SRC_ICON, SRC_LABEL, stateBox, inr, av, reduce } from '../ashared.js';

const COLS = [['new', 'New'], ['contacted', 'Contacted'], ['trialbooked', 'Trial booked'], ['trialdone', 'Trial done'], ['enrolled', 'Enrolled'], ['lost', 'Lost']];
const TIMES = Array.from({ length: 28 }, (_, i) => 360 + i * 30).filter((m) => m <= 1170);
const timeOpts = (sel) => TIMES.map((m) => `<option value="${m}" ${m === sel ? 'selected' : ''}>${AR.t12(m)}</option>`).join('');
const areaOpts = (sel) => D.AREAS.map((a) => `<option ${a === sel ? 'selected' : ''}>${a}</option>`).join('');
const nextDays = (n = 7) => Array.from({ length: n }, (_, i) => LR.addDays('2026-12-20', i + 1));

/* Reply buttons: WhatsApp and mail open on the staff member's own device with the message already written. */
const contactOf = (q) => {
  const digits = String(q.phone || '').replace(/\D/g, '').replace(/^0+/, '');
  const phone = digits.length === 10 ? '91' + digits : digits.length === 12 && digits.startsWith('91') ? digits : '';
  const m = /Email:\s*([^\s,;]+@[^\s,;]+)/i.exec(q.notes || '') || (String(q.phone || '').includes('@') ? [0, String(q.phone).trim()] : null);
  return { phone, email: m ? m[1].replace(/[.]+$/, '') : '' };
};
const replyText = (q) => `Hello ${String(q.name || '').split(' ')[0]}, this is FirstGear Driving School, Pune. Thank you for your message. `;
const replyBtns = (q) => {
  if (q.col === 'enrolled' || q.col === 'lost') return '';
  const c = contactOf(q), out = [];
  if (c.phone) out.push(`<a class="btn btn--ghost btn--sm" data-reply="${esc(q.id)}" target="_blank" rel="noopener" href="https://wa.me/${c.phone}?text=${encodeURIComponent(replyText(q))}" aria-label="Reply to ${esc(q.name)} on WhatsApp">${ic.wa}WhatsApp</a>`);
  if (c.email) out.push(`<a class="btn btn--ghost btn--sm" data-reply="${esc(q.id)}" href="mailto:${esc(c.email)}?subject=${encodeURIComponent('FirstGear Driving School: your message')}&body=${encodeURIComponent(replyText(q))}" aria-label="Reply to ${esc(q.name)} by email">${ic.chat}Email</a>`);
  return out.join('');
};
const card = (q, ro) => `<article class="qcard rise" draggable="${ro ? 'false' : 'true'}" data-id="${esc(q.id)}" tabindex="0" aria-label="${esc(q.name)}, ${esc(q.col)}">
  <div class="qcard__h"><b>${esc(q.name)}</b><span class="src" title="${SRC_LABEL[q.source] || ''}">${ic[SRC_ICON[q.source] || 'call']}<i>${SRC_LABEL[q.source] || 'Call'}</i></span></div>
  <small class="muted">${esc(q.area)} · ${ic[q.vehicle === 'scooter' ? 'scooter' : 'car']}${q.vehicle === 'scooter' ? 'Scooter' : 'Car'}</small>
  <div class="qcard__t">${q.col === 'enrolled' && q.learner ? bdg('Enrolled', 'ok', 'check') : `<span class="badge badge--${q.ll ? 'ok' : 'warn'}">${ic[q.ll ? 'check' : 'info']}Has learner's licence? ${q.ll ? 'Yes' : 'No'}</span>`}${q.women ? bdg('Wants a woman instructor', 'info', 'woman') : ''}${q.trial ? bdg(`Trial ${LR.fmtDay(q.trial.date)} ${AR.t12(q.trial.start)}`, 'info', 'calendar') : ''}</div>
  ${q.notes ? `<p class="qcard__n">${esc(q.notes)}</p>` : ''}
  <div class="qcard__f">${ro ? replyBtns(q) : `${q.pendingEnrol ? `<a class="btn btn--primary btn--sm" href="#/enrol/${esc(q.id)}">Finish enrolment</a>` : q.learner ? `<a class="btn btn--ghost btn--sm" href="#/learners/${esc(q.learner)}">Open profile</a>` : q.col !== 'lost' ? `<button class="btn btn--ghost btn--sm" data-trial="${esc(q.id)}">${ic.calendar}${q.trial ? 'Change trial' : 'Book trial'}</button>` : ''}${replyBtns(q)}<button class="btn btn--ghost btn--sm" data-move="${esc(q.id)}" aria-label="Move ${esc(q.name)} to another stage">Move to…</button>`}</div></article>`;

let tabOn = { office: 'new', owner: 'new' };
const matches = (q, t) => !t || [q.name, q.phone, q.area, q.notes].join(' ').toLowerCase().includes(t);
const makeBoard = (mode) => {
  const ro = mode === 'owner';
  return {
    title: 'Enquiries',
    async render() {
      const qs = A.enquiries(), on = COLS.some((c) => c[0] === tabOn[mode]) ? tabOn[mode] : 'new';
      const count = (k) => qs.filter((q) => q.col === k).length;
      const tabs = COLS.map(([k, l]) => `<button class="tabsx__b${k === on ? ' is-on' : ''}" data-tab="${k}" role="tab" aria-selected="${k === on}">${l}<i>${count(k)}</i></button>`).join('');
      return {
        html: `<div class="head rise"><div><h1 class="h1">Enquiries</h1><p class="muted">24 enrolled this month · conversion 41%.${ro ? ' View only. Reply on WhatsApp or email from any card.' : ' Pick a stage. Drag a card onto a stage tab, or use "Move to…".'}</p></div>${ro ? '' : `<button class="btn btn--primary" id="newEnq">${ic.plus} New enquiry</button>`}</div>
        <div class="enqbar rise"><div class="tabsx" id="enqTabs" role="tablist" aria-label="Enquiry stage">${tabs}</div><label class="enqsearch">${ic.search || ''}<input id="enqQ" type="search" placeholder="Search name, phone or note" autocomplete="off" aria-label="Search enquiries"></label></div>
        <div class="enqgrid" id="board"></div>`,
        mount(el, ctx) {
          const bd = $('#board', el), tabsEl = $('#enqTabs', el), qIn = $('#enqQ', el);
          const stage = () => tabsEl.querySelector('.is-on').dataset.tab;
          const empty = (k, searching) => searching ? 'No enquiries match your search.' : k === 'trialbooked' ? 'No trials booked yet. Book one from a New card.' : k === 'new' ? 'No new enquiries. New website messages and calls will appear here.' : 'Nothing in this stage yet.';
          const draw = () => {
            const k = stage(), t = qIn.value.trim().toLowerCase(), list = qs.filter((q) => q.col === k && matches(q, t));
            bd.innerHTML = list.length ? list.map((q) => card(q, ro)).join('') + (k === 'enrolled' && !t ? '<p class="enqgrid__more">+20 more enrolled this month</p>' : '') : `<p class="enqgrid__e">${empty(k, !!t)}</p>`;
          };
          tabsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; tabOn[mode] = b.dataset.tab; $$('.tabsx__b', tabsEl).forEach((x) => { const o = x === b; x.classList.toggle('is-on', o); x.setAttribute('aria-selected', String(o)); }); draw(); });
          qIn.addEventListener('input', draw);
          draw();
          if (ro) { bd.addEventListener('click', () => {}); return; }
          $('#newEnq', el).addEventListener('click', () => openNewEnquiry({ done: () => { toast('Enquiry added to New', 'ok'); ctx.refresh(); } }));
          const move = (id, colKey) => {
            let r; try { r = A.moveEnquiry(id, colKey); } catch (e) { return toast('That did not work. Try again.', 'bad'); }
            if (!r.ok) { toast(r.msg, 'warn'); if (r.needTrial) openTrial(id, ctx); return ctx.refresh({ noAnim: true }); }
            if (r.enrol) { confetti(bd); toast('Moved to Enrolled. Opening the enrol form', 'ok'); setTimeout(() => { location.hash = '#/enrol/' + id; }, reduce ? 0 : 900); return; }
            toast(`Moved to ${COLS.find((c) => c[0] === colKey)[1]}`, 'ok'); ctx.refresh({ noAnim: true });
          };
          let drag = null;
          bd.addEventListener('dragstart', (e) => { const c = e.target.closest('.qcard'); if (!c) return; drag = c.dataset.id; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); });
          bd.addEventListener('dragend', (e) => { const c = e.target.closest('.qcard'); c && c.classList.remove('dragging'); $$('.over', tabsEl).forEach((x) => x.classList.remove('over')); });
          tabsEl.addEventListener('dragover', (e) => { const b = e.target.closest('[data-tab]'); if (b) { e.preventDefault(); $$('.over', tabsEl).forEach((x) => x !== b && x.classList.remove('over')); b.classList.add('over'); } });
          tabsEl.addEventListener('dragleave', (e) => { const b = e.target.closest('[data-tab]'); b && b.classList.remove('over'); });
          tabsEl.addEventListener('drop', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; e.preventDefault(); b.classList.remove('over'); const id = e.dataTransfer.getData('text/plain') || drag; if (id) move(id, b.dataset.tab); });
          bd.addEventListener('click', (e) => {
            const m = e.target.closest('[data-move]'), t = e.target.closest('[data-trial]'), rp = e.target.closest('[data-reply]');
            if (rp) { const q0 = qs.find((x) => x.id === rp.dataset.reply); if (q0 && q0.col === 'new') setTimeout(() => move(q0.id, 'contacted'), 300); return; }   // the link itself opens WhatsApp or mail
            if (t) return openTrial(t.dataset.trial, ctx);
            if (m) { const id = m.dataset.move, q = qs.find((x) => x.id === id); { const s = sheet({ title: `Move ${q.name} to…`, html: `<div class="scen">${COLS.map(([k, l]) => `<button class="btn ${k === q.col ? 'btn--primary' : 'btn--ghost'}" data-to="${k}" ${k === q.col ? 'aria-current="true"' : ''}>${l}</button>`).join('')}</div>` }); s.el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-to]'); if (b) { s.close(); move(id, b.dataset.to); } }); } }
          });
        },
      };
    },
  };
};
export const board = makeBoard('office');
export const ownerBoard = makeBoard('owner');

function openTrial(id, ctx) {
  const q = A.enquiries().find((x) => x.id === id);
  const s = drawer({ title: `Book a trial for ${q.name}`, html: `<p class="muted small">${q.vehicle === 'scooter' ? 'Scooter lesson, 30 minutes.' : 'Car lesson, 45 minutes.'} Lessons run 6:00 AM to 8:00 PM.</p>
    ${field('Day', `<select id="tDay">${nextDays().map((d) => `<option value="${d}">${LR.fmtDay(d)}</option>`).join('')}</select>`)}${field('Time', `<select id="tTime">${timeOpts(480)}</select>`)}
    <p class="field__err" id="tErr" role="alert"></p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn btn--primary" id="tGo">Book trial</button></div>` });
  $('#tGo', s.el).addEventListener('click', () => {
    let r; try { r = A.bookTrial(id, $('#tDay', s.el).value, +$('#tTime', s.el).value); } catch (e) { r = { ok: false, msg: 'That did not work. Try again.' }; }
    if (!r.ok) { $('#tErr', s.el).textContent = r.msg; return; }
    s.close(); toast(`Trial booked ${LR.fmtDay($('#tDay', s.el).value)} ${AR.t12(r.start)} with ${A.me() && AR.first(({ ramesh: 'Ramesh Jadhav', sunita: 'Sunita Pawar', meera: 'Meera Kulkarni' })[r.instr])}`, 'ok'); ctx.refresh({ noAnim: true });
  });
}

export function openNewEnquiry({ done }) {
  const s = drawer({ title: 'New enquiry', html: `<form id="nq" novalidate>
    ${field('Name', '<input name="name" autocomplete="off" data-autofocus>')}${field('Phone', '<input name="phone" inputmode="numeric" placeholder="98765 43210">')}
    <div class="field"><span>Source</span>${seg('source', [['call', 'Call'], ['walk-in', 'Walk-in'], ['whatsapp', 'WhatsApp']], 'call')}</div>
    <div class="field"><span>Vehicle</span>${seg('vehicle', [['car', 'Car'], ['scooter', 'Scooter']], 'car')}</div>
    <div class="field"><span>Has learner's licence?</span>${seg('ll', [['no', 'No'], ['yes', 'Yes']], 'no')}</div>
    <div class="row2">${field('Pick-up area', `<select name="area">${areaOpts('Kothrud')}</select>`)}${field('Pick-up time', `<select name="pickup">${timeOpts(480)}</select>`)}</div>
    ${field('Notes', '<textarea name="notes" rows="2" placeholder="Anything the team should know"></textarea>')}
    <div class="row2">${field('Trial day (optional)', `<select name="tday"><option value="">No trial yet</option>${nextDays().map((d) => `<option value="${d}">${LR.fmtDay(d)}</option>`).join('')}</select>`)}${field('Trial time', `<select name="ttime">${timeOpts(480)}</select>`)}</div>
    <p class="field__err" id="nqErr" role="alert"></p><div class="sheet__btns"><button class="btn btn--ghost" type="button" data-x>Cancel</button><button class="btn btn--primary" type="submit">Add enquiry</button></div></form>` });
  ['source', 'vehicle', 'll'].forEach((n) => bindSeg(s.el, n, () => {}));
  $('#nq', s.el).addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target.elements;
    let r; try { r = A.addEnquiry({ name: f.name.value, phone: f.phone.value, source: segVal(s.el, 'source'), vehicle: segVal(s.el, 'vehicle'), ll: segVal(s.el, 'll') === 'yes', area: f.area.value, pickup: AR.t12(+f.pickup.value), notes: f.notes.value, trialDate: f.tday.value, trialTime: +f.ttime.value }); } catch (x) { r = { ok: false, msg: 'That did not work. Try again.' }; }
    if (!r.ok) { $('#nqErr', s.el).textContent = r.msg; return; }
    s.close(); if (r.trialMsg) toast(r.trialMsg, 'warn'); done(r);
  });
}

/* ---------- Enrol learner: 5 steps ---------- */
const STEPS = ['Details', 'Course', 'Documents', 'Sign', 'Payment'];
const DOCS = [['ID proof', 'Aadhaar or PAN card'], ['Address proof', 'Aadhaar, light bill or rent agreement'], ['Passport photos', 'Two recent photos']];
function qr() { let seed = 7, r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; let out = ''; for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { const f = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); const ring = (a, b) => { const dx = Math.min(Math.abs(a), Math.abs(a - 6)), dy = Math.min(Math.abs(b), Math.abs(b - 6)); return Math.max(dx, dy) !== 1 || (a > 1 && a < 5 && b > 1 && b < 5); }; const on = f ? ring(x % 14 > 6 ? x - 14 : x, y % 14 > 6 ? y - 14 : y) : r() > 0.5; if (on) out += `<rect x="${x}" y="${y}" width="1" height="1"/>`; } return `<svg class="qr" viewBox="0 0 21 21" role="img" aria-label="QR code placeholder">${out}</svg>`; }

export const enrolScreen = {
  title: 'Enrol learner',
  async render(params) {
    const q = params[0] ? A.enquiries().find((x) => x.id === params[0]) : null;
    const st = { step: 0, name: q ? q.name : '', phone: q ? q.phone : '', area: q ? q.area : 'Kothrud', vehicle: q ? q.vehicle : 'car', parent: q && q.parent ? q.parent : '', ll: q ? !!q.ll : false, women: !!(q && q.women), course: q && q.course ? q.course : (q && q.vehicle === 'scooter' ? 'two' : null), docs: ['pend', 'pend', 'pend'], prog: [0, 0, 0], signed: false, phoneSign: false, plan: 'half', method: 'UPI', err: '' };
    return {
      html: `<div class="head rise"><div><h1 class="h1">Enrol learner</h1>${q ? `<p class="muted">From the enquiry by ${esc(q.name)}. Everything is already filled in.</p>` : ''}</div><a class="btn btn--ghost" href="#/enquiries">Cancel</a></div>
      <ol class="stepper rise" id="stepper">${STEPS.map((s, i) => `<li data-i="${i}"><i>${i + 1}</i><span>${s}</span></li>`).join('')}</ol><div class="card enrol" id="stepBody"></div>`,
      mount(el, ctx) {
        const body = $('#stepBody', el);
        const course = () => D.COURSES.find((c) => c.id === st.course);
        const paySplit = () => { const c = course(); const now = st.plan === 'full' ? c.price : Math.ceil(c.price / 2 / 50) * 50; return { c, now, bal: c.price - now, govt: c.id === 'carlic' ? D.GOV_FEE : 0 }; };
        const mark = () => $$('#stepper li', el).forEach((li, i) => { li.classList.toggle('is-on', i === st.step); li.classList.toggle('is-done', i < st.step); });
        const nav = (last) => `<div class="enrol__nav">${st.step ? '<button class="btn btn--ghost" id="eBack">Back</button>' : '<span></span>'}<span class="field__err" id="eErr" role="alert">${esc(st.err)}</span><button class="btn btn--primary" id="eNext">${last ? 'Confirm enrolment' : 'Next'}</button></div>`;
        function draw() {
          mark(); st.err = ''; const s = st.step;
          if (s === 0) body.innerHTML = `<h2 class="h2 h2--0">Details</h2><div class="row2">${field('Full name', `<input id="fName" value="${esc(st.name)}" autocomplete="off">`)}${field('Phone', `<input id="fPhone" inputmode="numeric" value="${esc(st.phone)}" placeholder="98765 43210">`)}</div>
            <div class="row2">${field('Pick-up area', `<select id="fArea">${areaOpts(st.area)}</select>`)}${field('Parent or guardian (optional)', `<input id="fParent" value="${esc(st.parent)}" placeholder="For learners under 18 or on request">`)}</div>
            <div class="row2"><div class="field"><span>Vehicle</span>${seg('veh', [['car', 'Car'], ['scooter', 'Scooter']], st.vehicle)}</div><div class="field"><span>Has learner's licence?</span>${seg('llq', [['no', 'No'], ['yes', 'Yes']], st.ll ? 'yes' : 'no')}</div></div>
            <label class="switch switch--row"><input type="checkbox" id="fW" ${st.women ? 'checked' : ''}><i></i><span>${ic.woman} Prefers a woman instructor</span></label>${nav()}`;
          if (s === 1) body.innerHTML = `<h2 class="h2 h2--0">Course</h2><div class="courses">${D.COURSES.map((c) => `<button class="course${st.course === c.id ? ' is-on' : ''}" data-c="${c.id}" aria-pressed="${st.course === c.id}"><b>${esc(c.name)}</b><strong>${inr(c.price)}</strong><small>${AR.GST_NOTE}</small><span>${c.lessons} lessons · ${c.veh === 'scooter' ? '30 min' : '45 min'} each</span><em>${esc(c.blurb)}</em>${c.id === 'carlic' ? `<i class="gov">+ ${inr(D.GOV_FEE)} government fee · paid to RTO · no GST</i>` : ''}</button>`).join('')}</div>${nav()}`;
          if (s === 2) { body.innerHTML = `<h2 class="h2 h2--0">Documents</h2><p class="muted small">Each document is collected once. Verified documents are never asked for again.</p><ul class="docs">${DOCS.map(([n, h], i) => `<li data-d="${i}"><div><b>${n}</b><small class="muted">${h}</small></div><div class="docs__s">${st.docs[i] === 'ok' ? bdg('Verified', 'ok', 'check') : st.docs[i] === 'up' ? bdg('Uploaded', 'info', 'upload') : st.prog[i] > 0 ? `<span class="prog"><i style="width:${st.prog[i]}%"></i></span><small>${st.prog[i]}%</small>` : bdg('Not collected', 'warn', 'info')}</div><div>${st.docs[i] === 'pend' && !st.prog[i] ? `<button class="btn btn--ghost btn--sm" data-up="${i}">${ic.upload} Upload</button>` : st.docs[i] === 'up' ? `<button class="btn btn--primary btn--sm" data-ver="${i}">Mark verified</button>` : ''}</div></li>`).join('')}</ul>${nav()}`; }
          if (s === 3) { const c = course(); body.innerHTML = `<h2 class="h2 h2--0">Sign</h2><div class="signgrid"><div class="formprev"><h3 class="h3">FirstGear Driving School · Enrolment form</h3><dl><dt>Name</dt><dd>${esc(st.name)}</dd><dt>Phone</dt><dd>${esc(st.phone)}</dd><dt>Area</dt><dd>${esc(st.area)}, Pune</dd><dt>Course</dt><dd>${esc(c.name)} · ${c.lessons} lessons</dd><dt>Fee</dt><dd>${inr(c.price)} · ${AR.GST_NOTE}</dd></dl><p class="small muted">I agree to the school's lesson, cancellation and payment terms. Cancel under 3 hours before a lesson and the lesson is used.</p></div>
            <div><span class="eyebrow">Learner signature</span><canvas id="pad" width="420" height="160" aria-label="Signature pad. Draw with a finger or mouse."></canvas><div class="row2"><button class="btn btn--ghost btn--sm" id="padClr">Clear</button><button class="btn btn--ghost btn--sm" id="padQr">Sign on phone</button></div><div id="qrBox"></div>${st.phoneSign ? `<p>${bdg('Signed on phone', 'ok', 'check')}</p>` : ''}</div></div>${nav()}`; padInit(); }
          if (s === 4) { const { c, now, bal, govt } = paySplit(); const sp = AR.split(c.price); body.innerHTML = `<h2 class="h2 h2--0">Payment</h2><div class="row2"><div class="field"><span>Plan</span>${seg('plan', [['half', 'Half now'], ['full', 'Pay in full']], st.plan)}</div><div class="field"><span>Method</span>${seg('method', D.METHODS.map((m) => [m, m]), st.method)}</div></div>
            <dl class="sum"><dt>${esc(c.name)} fee</dt><dd>${inr(c.price)}</dd><dt class="muted">${AR.GST_NOTE}</dt><dd class="muted">${inr(sp.gst)}</dd>${govt ? `<dt>Government fee · paid to RTO · no GST</dt><dd>${inr(govt)}</dd>` : ''}<dt><b>Paying now</b></dt><dd><b>${inr(now)}${govt ? ` + ${inr(govt)}` : ''}</b></dd><dt>Balance after this</dt><dd class="${bal ? 'warn' : 'okc'}">${inr(bal)}</dd></dl>${bal ? `<p class="plan">${AR.planLine(now, bal)}</p>` : '<p class="plan plan--ok">Paid in full</p>'}${nav(true)}`; }
          if (s === 0) { bindSeg(body, 'veh', (v) => { st.vehicle = v; if (v === 'scooter' && !st.course) st.course = 'two'; }); bindSeg(body, 'llq', (v) => { st.ll = v === 'yes'; }); }
          if (s === 4) { bindSeg(body, 'plan', (v) => { st.plan = v; draw(); }); bindSeg(body, 'method', (v) => { st.method = v; }); }
          $('#eBack', body) && $('#eBack', body).addEventListener('click', () => { grab(); st.step--; draw(); });
          $('#eNext', body).addEventListener('click', next);
          const f = $('input, select', body); f && st.step === 0 && !st.name && f.focus();
        }
        function grab() { if (st.step === 0) { st.name = $('#fName', body).value; st.phone = $('#fPhone', body).value; st.area = $('#fArea', body).value; st.parent = $('#fParent', body).value; st.women = $('#fW', body).checked; } }
        function fail(m) { st.err = m; const e = $('#eErr', body); e.textContent = m; }
        function next() {
          grab();
          if (st.step === 0) { if (!st.name.trim()) return fail('Enter the learner\'s name.'); if (!/^\d[\d\s]{8,}$/.test(st.phone.trim())) return fail('Enter a 10 digit phone number.'); }
          if (st.step === 1 && !st.course) return fail('Pick a course to continue.');
          if (st.step === 3 && !st.signed && !st.phoneSign) return fail('Sign the form to continue.');
          if (st.step === 4) return confirm();
          st.step++; draw();
        }
        body.addEventListener('click', (e) => {
          const c = e.target.closest('[data-c]'); if (c) { st.course = c.dataset.c; $$('.course', body).forEach((x) => { const on = x === c; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); }); }
          const up = e.target.closest('[data-up]'); if (up) { const i = +up.dataset.up; st.prog[i] = 1; const t = setInterval(() => { st.prog[i] = Math.min(100, st.prog[i] + (reduce ? 100 : 20)); if (st.prog[i] >= 100) { clearInterval(t); st.docs[i] = 'up'; } if (st.step === 2) draw(); }, reduce ? 10 : 160); draw(); }
          const ver = e.target.closest('[data-ver]'); if (ver) { st.docs[+ver.dataset.ver] = 'ok'; draw(); }
          if (e.target.closest('#padClr')) { padClear(); }
          if (e.target.closest('#padQr')) { $('#qrBox', body).innerHTML = `<div class="qrbox">${qr()}<p class="small muted">Scan on the learner's phone to sign. This is a placeholder.</p><button class="btn btn--primary btn--sm" id="qrDone">Learner signed on phone</button></div>`; $('#qrDone', body).addEventListener('click', () => { st.phoneSign = true; draw(); }); }
        });
        let pad, g, dirty = false;
        function padInit() { pad = $('#pad', body); g = pad.getContext('2d'); g.lineWidth = 2.5; g.lineCap = 'round'; g.strokeStyle = '#f4f4f6'; dirty = st.signed; let on = false; const pos = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
          pad.addEventListener('pointerdown', (e) => { on = true; pad.setPointerCapture(e.pointerId); const [x, y] = pos(e); g.beginPath(); g.moveTo(x, y); });
          pad.addEventListener('pointermove', (e) => { if (!on) return; const [x, y] = pos(e); g.lineTo(x, y); g.stroke(); dirty = true; st.signed = true; });
          pad.addEventListener('pointerup', () => { on = false; }); }
        function padClear() { g.clearRect(0, 0, pad.width, pad.height); dirty = false; st.signed = false; }
        function confirm() {
          let r; try { r = A.enrol({ name: st.name, phone: st.phone, area: st.area, vehicle: st.vehicle, parent: st.parent, ll: st.ll, women: st.women, course: st.course, docs: st.docs, plan: st.plan, method: st.method, enquiry: q && q.id }); } catch (x) { return fail('That did not work. Check your connection and try again.'); }
          if (!r.ok) return fail(r.msg);
          $('#stepper', el).hidden = true;
          body.innerHTML = `<div class="done"><svg viewBox="0 0 52 52" class="tick" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg><h2 class="h1">Enrolled</h2><p><b>${esc(st.name)}</b> · ${esc(course().name)}</p><p class="muted">${inr(r.paid)} paid by ${esc(st.method)}${r.balance ? ` · ${AR.planLine(r.paid, r.balance)}` : ' · paid in full'}.<br>Instructor: ${esc(({ ramesh: 'Ramesh Jadhav', sunita: 'Sunita Pawar', meera: 'Meera Kulkarni' })[r.instr])}${r.govt ? ` · ${inr(r.govt)} government fee passed on to the RTO` : ''}</p><div class="row2c"><a class="btn btn--primary" href="#/learners/${esc(r.id)}">Open learner profile</a><button class="btn btn--ghost" id="eParent">Parent link</button><a class="btn btn--ghost" href="#/enquiries">Back to enquiries</a></div></div>`;
          confetti(body); toast(`${st.name} enrolled`, 'ok');
          const pb = $('#eParent', body); pb && pb.addEventListener('click', () => { const lr = A.learnerById(r.id); lr ? openParentLink(lr) : toast('Open the learner profile to make the parent link.', 'warn'); });
        }
        draw();
      },
    };
  },
};
