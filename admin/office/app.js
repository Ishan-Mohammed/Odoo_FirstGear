/* Front Office shell: guard, sidebar, quick actions, search, bell, demo controls, login arrival. */
import { hardSignOut } from '../../supabase.js';
import { startAdminSync } from '../../sync.js';
import { whenOf } from '../../time.js';
import * as A from '../aapi.js';
import * as D from '../adata.js';
import * as AR from '../arules.js';
import { ic, esc, $, $$, sheet, toast, carSvg, reduce, stateBox, startRouter, av } from '../ashared.js';
import today from './today.js';
import { board, enrolScreen, openNewEnquiry } from './enquiries.js';
import { list as learnerList, view as learnerView } from './learners.js';
import timetable from './timetable.js';
import { payments, openRecordPayment } from './payments.js';
import licence from './licence.js';
import vehicles from './vehicles.js';
import instructorsList from './instructors.js';

const root = $('#root');
const sess = A.me();
let raw = null; try { raw = JSON.parse(localStorage.getItem('fg_session')); } catch (e) { /* ignore */ }
if (!sess) location.replace(raw && raw.role === 'learner' ? 'learner.html' : raw && raw.role === 'instructor' ? 'instructor.html' : 'index.html#login');
else if (sess.kind === 'owner') location.replace('owner.html#/dashboard');
else boot();

function boot() {
  startAdminSync();
  const arrive = sessionStorage.getItem('fg_arrive'); sessionStorage.removeItem('fg_arrive');
  const NAV = [['today', 'Today', 'home'], ['enquiries', 'Enquiries', 'chat'], ['learners', 'Learners', 'users'], ['timetable', 'Timetable', 'calendar'], ['payments', 'Payments', 'receipt'], ['licence', 'Licence tracker', 'docs'], ['vehicles', 'Vehicles', 'car'], ['instructors', 'Instructors', 'profile']];
  const logo = `<a class="logo" href="index.html" aria-label="FirstGear website"><span class="logo__mark" aria-hidden="true">1</span><span class="logo__name">First<b>Gear</b></span></a>`;
  const item = ([r, label, icon]) => `<a class="nav-i" href="#/${r}" data-r="${r}">${ic[icon]}<span>${label}</span></a>`;
  root.innerHTML = `<div class="app app--o">
    <aside class="side side--o" aria-label="Office menu">${logo}<span class="rolebadge">FRONT OFFICE</span><nav class="side__nav" id="sideNav"><i class="pill" aria-hidden="true"></i>${NAV.map(item).join('')}</nav>
      <div class="side__foot"><button class="btn btn--ghost btn--sm" id="demoBtn">${ic.gear} Demo controls</button><button class="btn btn--ghost btn--sm" id="outBtn">${ic.logout} Log out</button></div></aside>
    <header class="top top--o">${logo}<div class="qa"><button class="btn btn--primary btn--sm" id="qaEnq">${ic.plus}<span>New enquiry</span></button><button class="btn btn--ghost btn--sm" id="qaEnrol">${ic.users}<span>Enrol learner</span></button><button class="btn btn--ghost btn--sm" id="qaPay">${ic.rupee}<span>Record payment</span></button></div>
      <div class="gsearch"><span aria-hidden="true">${ic.search}</span><input id="gs" type="search" placeholder="Search learners by name or phone" aria-label="Search learners" autocomplete="off"><div class="gs__r" id="gsr" hidden></div></div>
      <div class="top__r"><button class="icon-btn demo-b" id="demoBtn2" aria-label="Demo controls">${ic.gear}</button><div class="bellwrap"><button class="icon-btn" id="bell" aria-label="Notifications" aria-haspopup="true">${ic.bell}<b class="dot" id="bellDot" hidden></b></button><div class="drop" id="drop" hidden></div></div><span class="avatar" title="Office team">OT</span></div></header>
    <nav class="strip" id="strip" aria-label="Office menu"><i class="pill" aria-hidden="true"></i>${NAV.map(item).join('')}</nav>
    <main class="view" id="view" tabindex="-1"></main></div>`;
  const view = $('#view');
  const seen = new Set(JSON.parse(sessionStorage.getItem('fg_aseen') || '[]'));
  const SCREENS = { today, enquiries: board, enrol: enrolScreen, learners: learnerList, 'learners/x': learnerView, timetable, payments, licence, vehicles, instructors: instructorsList };

  const movePill = () => $$('#sideNav, #strip').forEach((c) => {
    const p = $('.pill', c), a = $('.nav-i.is-active', c);
    if (!a || !a.offsetWidth) { p.style.opacity = 0; return; }
    p.style.opacity = 1; p.style.width = a.offsetWidth + 'px'; p.style.height = a.offsetHeight + 'px'; p.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`;
    if (c.id === 'strip') a.scrollIntoView({ inline: 'center', block: 'nearest' });
  });
  addEventListener('resize', movePill);
  const router = startRouter({
    view, seen, arrive, suffix: 'FirstGear Front Office',
    resolve(parts) {
      let key = parts[0] || 'today', params = parts.slice(1);
      if (key === 'owner') key = 'today';
      let scr = key === 'learners' && params[0] ? learnerView : SCREENS[key];
      if (!scr) { key = 'today'; scr = today; params = []; }
      return { scr, key, params, nav: key === 'enrol' ? 'enquiries' : key, landing: 'today' };
    },
    onShow({ nav }) { $$('.nav-i').forEach((a) => { const on = a.dataset.r === nav; a.classList.toggle('is-active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); movePill(); requestAnimationFrame(movePill); updateBell(); },
  });
  const show = router.show;
  const again = () => show({ keep: true, noAnim: true });

  /* quick actions */
  $('#qaEnq').addEventListener('click', () => openNewEnquiry({ done: () => { toast('Enquiry added to New', 'ok'); location.hash.startsWith('#/enquiries') ? again() : (location.hash = '#/enquiries'); } }));
  $('#qaEnrol').addEventListener('click', () => { location.hash = '#/enrol'; });
  $('#qaPay').addEventListener('click', () => openRecordPayment({ done: again }));

  /* global search */
  const gs = $('#gs'), gsr = $('#gsr');
  gs.addEventListener('input', () => {
    const q = gs.value.trim(); if (!q) { gsr.hidden = true; return; }
    let rs = []; try { rs = A.search(q); } catch (e) { rs = []; }
    gsr.innerHTML = rs.length ? rs.map((l) => `<a href="#/learners/${esc(l.id)}" class="gs__i">${av(l.name)}<span><b>${esc(l.name)}</b><small>${esc(l.courseName)} · ${l.done} of ${l.total} lessons · ${esc(l.phone)}</small></span></a>`).join('') : `<p class="gs__e">No learner matches "${esc(q)}".</p>`;
    gsr.hidden = false;
  });
  gsr.addEventListener('click', () => { gsr.hidden = true; gs.value = ''; });
  document.addEventListener('click', (e) => { if (!e.target.closest('.gsearch')) gsr.hidden = true; });
  gs.addEventListener('keydown', (e) => { if (e.key === 'Escape') { gsr.hidden = true; gs.blur(); } });

  /* bell */
  const updateBell = () => { const n = A.unread(); const d = $('#bellDot'); d.hidden = !n; d.textContent = n > 9 ? '9+' : n; $('#bell').setAttribute('aria-label', n ? `Notifications, ${n} unread` : 'Notifications'); };
  D.subscribe(updateBell);
  const KIND = { breakdown: 'car', late: 'warn', doc: 'docs', licence: 'warn' };
  const notesHtml = () => { const l = A.notifs(); return `${l.length ? `<ul class="notes">${l.map((n) => `<li class="${n.read ? '' : 'is-new'}">${ic[KIND[n.kind] || 'bell']}<div><p>${esc(n.text)}</p><small>${esc(whenOf(n))}</small></div></li>`).join('')}</ul>` : stateBox('empty', 'All caught up', 'New alerts show up here.')}<button class="btn btn--ghost btn--sm" id="allRead">Mark all as read</button>`; };
  const drop = $('#drop'), desktop = () => matchMedia('(min-width: 1024px)').matches;
  const closeDrop = () => { drop.hidden = true; $('#bell').setAttribute('aria-expanded', 'false'); };
  $('#bell').addEventListener('click', (e) => {
    e.stopPropagation();
    if (desktop()) {
      if (!drop.hidden) return closeDrop();
      drop.innerHTML = `<h3 class="h3">Notifications</h3>` + notesHtml(); drop.hidden = false; $('#bell').setAttribute('aria-expanded', 'true');
      $('#allRead', drop).addEventListener('click', () => { A.markAllRead(); drop.innerHTML = `<h3 class="h3">Notifications</h3>` + notesHtml(); toast('All notifications marked as read', 'ok'); });
    } else {
      const s = sheet({ title: 'Notifications', html: notesHtml() });
      $('#allRead', s.el).addEventListener('click', () => { A.markAllRead(); $('.sheet__body', s.el).innerHTML = notesHtml(); toast('All notifications marked as read', 'ok'); });
    }
  });
  document.addEventListener('click', (e) => { if (!drop.hidden && !e.target.closest('.bellwrap')) closeDrop(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drop.hidden) { closeDrop(); $('#bell').focus(); } });

  /* demo controls */
  function openDemo() {
    const s = sheet({ title: 'Demo controls', cls: 'sheet--tall', html: `
      <p class="muted small">Demo clock: <b>Sunday 20 Dec 2026, 10:00 AM</b>. Roles in this demo: Learner, Instructor, Office staff and Owner.</p>
      <div class="scen"><button class="btn btn--ghost" data-k="late">Late cancel today</button><button class="btn btn--ghost" data-k="car7">Car 7 breakdown</button><button class="btn btn--ghost" data-k="licence">Licence expiring</button><button class="btn btn--ghost" data-k="walkin">New walk-in enquiry</button></div>
      <label class="switch switch--row"><input type="checkbox" id="dFail" ${A.failing() ? 'checked' : ''}><i></i><span>Simulate a network error</span></label>
      <div class="sheet__btns"><button class="btn btn--ghost" data-x>Close</button><button class="btn btn--danger" id="dReset">Reset demo data</button></div>` });
    s.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (b) { let r; try { r = A.demo(b.dataset.k); } catch (x) { return toast('That did not work. Check your connection.', 'bad'); } s.close(); toast(r.msg || 'Done', r.ok ? 'info' : 'warn'); if (b.dataset.k === 'walkin') location.hash = '#/enquiries'; again(); }
      if (e.target.closest('#dReset')) { A.resetAll(); s.close(); toast('Demo data reset for all four roles', 'info'); seen.clear(); show({ later: true }); }
    });
    $('#dFail', s.el).addEventListener('change', (e) => { A.setFail(e.target.checked); toast(e.target.checked ? 'Network errors on. Open a screen to see Retry' : 'Network errors off', 'info'); });
  }
  $('#demoBtn').addEventListener('click', openDemo); $('#demoBtn2').addEventListener('click', openDemo);
  $('#outBtn').addEventListener('click', () => { hardSignOut(); sessionStorage.removeItem('fg_aseen'); location.replace('index.html'); });

  /* login: traffic light red, amber, green "Go!", then a car drives across and reveals the dashboard */
  async function play() {
    const o = document.createElement('div'); o.className = 'arrive'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = `<div class="arrive__tl"><i class="l r"></i><i class="l a"></i><i class="l g"></i></div><p class="arrive__go">Go!</p><div class="arrive__car">${carSvg}</div>`;
    document.body.append(o);
    const tl = $('.arrive__tl', o), go = $('.arrive__go', o), car = $('.arrive__car', o), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    if (reduce) { await wait(250); await o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished; o.remove(); return; }
    tl.className = 'arrive__tl is-r'; await wait(270); tl.className = 'arrive__tl is-a'; await wait(270); tl.className = 'arrive__tl is-g'; go.classList.add('on'); await wait(260);
    tl.style.opacity = 0; go.style.opacity = 0;
    await Promise.all([car.animate([{ transform: 'translateX(-120px)' }, { transform: `translateX(${innerWidth + 40}px)` }], { duration: 600, easing: 'ease-in', fill: 'forwards' }).finished, o.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], { duration: 600, easing: 'ease-in', fill: 'forwards' }).finished]);
    o.remove();
  }
  if (arrive) { history.replaceState(null, '', '#/today'); document.body.classList.add('arriving'); const done = play(); show(); done.then(() => document.body.classList.remove('arriving')); } else show();
}
