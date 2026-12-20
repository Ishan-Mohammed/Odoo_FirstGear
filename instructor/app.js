/* Instructor area shell: guard, router, nav, arrival animation, bell, Demo controls. */
import * as A from './iapi.js';
import * as S from './data.js';
import { hardSignOut } from '../supabase.js';
import { startInstructorSync, loadInstructors, onInstructorData } from '../sync.js';
import { whenOf } from '../time.js';
import { ic, esc, $, $$, sheet, toast, animate, tilt, skeleton, stateBox, carSvg, reduce, initials } from '../learner/ui.js';
import today from './screens/today.js';
import schedule from './screens/schedule.js';
import note from './screens/note.js';
import { list as learners, view as learnerView } from './screens/learners.js';
import vehicle, { clearBanner } from './screens/vehicle.js';
import pay from './screens/pay.js';
import profile from './screens/profile.js';

const root = $('#root');
const sess = A.me();
let raw = null; try { raw = JSON.parse(localStorage.getItem('fg_session')); } catch (e) { /* ignore */ }
if (!sess) location.replace(raw && raw.role === 'learner' ? 'learner.html' : 'index.html#login');
else loadInstructors().then(boot);

function boot() {
  startInstructorSync();
  const iid = sess.id;
  if (!S.get().instrs[iid]) { hardSignOut(); location.replace('index.html#login'); return; }
  const arrive = sessionStorage.getItem('fg_arrive'); sessionStorage.removeItem('fg_arrive');
  const NAV = [['today', 'Today', 'home'], ['schedule', 'Schedule', 'book'], ['learners', 'Learners', 'profile'], ['vehicle', 'Vehicle', 'car'], ['pay', 'Pay', 'bills'], ['profile', 'Profile', 'gear']];
  const logo = `<a class="logo" href="index.html" aria-label="FirstGear website"><span class="logo__mark" aria-hidden="true">1</span><span class="logo__name">First<b>Gear</b></span></a>`;
  const item = ([r, label, icon]) => `<a class="nav-i" href="#/${r}" data-r="${r}">${ic[icon]}<span>${label}</span></a>`;
  const name = S.get().instrs[iid].name;
  root.innerHTML = `<div class="app app--i">
    <aside class="side" aria-label="Instructor menu">${logo}<nav class="side__nav" id="sideNav"><i class="pill" aria-hidden="true"></i>${NAV.map(item).join('')}</nav>
      <div class="side__foot"><button class="btn btn--ghost btn--sm" id="demoBtn">${ic.gear} Demo controls</button></div></aside>
    <header class="top">${logo}<h2 class="top__t" id="pageTitle"></h2>
      <div class="top__r"><button class="icon-btn demo-b" id="demoBtn2" aria-label="Demo controls">${ic.gear}</button><div class="bellwrap"><button class="icon-btn" id="bell" aria-label="Notifications" aria-haspopup="true">${ic.bell}<b class="dot" id="bellDot" hidden></b></button><div class="drop" id="drop" hidden></div></div><a class="avatar" href="#/profile" aria-label="Profile: ${esc(name)}">${esc(initials(name))}</a></div></header>
    <main class="view" id="view" tabindex="-1"></main>
    <nav class="tabs" id="tabs" aria-label="Main">${'<i class="pill" aria-hidden="true"></i>'}${NAV.slice(0, 5).map(item).join('')}</nav>
  </div>`;
  const view = $('#view');
  let cleanup = null, token = 0;
  const seen = new Set(JSON.parse(sessionStorage.getItem('fg_iseen') || '[]'));
  const SCREENS = { today, schedule, note, learners, 'learners/x': learnerView, vehicle, pay, profile };

  const movePill = () => $$('#sideNav, #tabs').forEach((c) => {
    const p = $('.pill', c), a = $('.nav-i.is-active', c);
    if (!a || !a.offsetWidth) { p.style.opacity = 0; return; }
    p.style.opacity = 1; p.style.width = a.offsetWidth + 'px'; p.style.height = a.offsetHeight + 'px'; p.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`;
  });
  const setActive = (key) => { $$('.nav-i').forEach((a) => { const on = a.dataset.r === key; a.classList.toggle('is-active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); movePill(); requestAnimationFrame(movePill); };
  addEventListener('resize', movePill);

  async function show(opts = {}) {
    const my = ++token;
    const parts = (location.hash.replace(/^#\/?/, '') || 'today').split('/');
    let key = parts[0], params = parts.slice(1), scr;
    if (key === 'learners' && params[0]) scr = learnerView; else scr = SCREENS[key];
    if (!scr) { key = 'today'; scr = today; params = []; }
    const navKey = key === 'note' ? 'today' : key;
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    setActive(navKey); $('#pageTitle').textContent = scr.title; document.title = `${scr.title} · FirstGear instructor`;
    const sk = key + (params.length ? '/x' : '');
    const first = !seen.has(sk) && !opts.keep && !(arrive && key === 'today' && !opts.later);
    if (first) { view.innerHTML = skeleton(3); await new Promise((r) => setTimeout(r, reduce ? 0 : 500)); }
    if (my !== token) return;
    seen.add(sk); sessionStorage.setItem('fg_iseen', JSON.stringify([...seen]));
    let out;
    try { out = await scr.render(params); }
    catch (e) { view.innerHTML = stateBox('error', 'Something went wrong', 'We could not load this screen. Check your connection and try again.', 'Retry'); $('[data-retry]', view).addEventListener('click', () => show()); return; }
    if (my !== token) return;
    const page = document.createElement('div'); page.className = 'page' + (opts.keep ? ' still' : '');
    page.innerHTML = out.html;
    $$('.rise', page).forEach((c, i) => c.style.setProperty('--i', i));
    view.replaceChildren(page);
    if (!opts.keep && !reduce) page.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: 'ease-out' });
    animate(page, !!opts.noAnim);
    tilt(page);
    const refresh = (o = {}) => show({ keep: true, ...o });
    const ret = out.mount && out.mount(page, { refresh, go: (r) => { location.hash = '#/' + r; } });
    if (typeof ret === 'function') cleanup = ret;
    if (!opts.keep) scrollTo(0, 0);
    updateBell();
    requestAnimationFrame(() => page.classList.add('in'));
  }
  addEventListener('hashchange', () => show());
  /* a lesson booked by a learner (or changed elsewhere) arrives: redraw quietly, but never while the instructor is writing a note or a panel is open */
  onInstructorData(() => { const h = location.hash || ''; if (h.startsWith('#/note') || document.querySelector('.sheet, [role=dialog]') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; show({ keep: true, noAnim: true }); });

  /* ---------- bell: dropdown on desktop, bottom sheet on mobile ---------- */
  function updateBell() { const n = A.unread(iid); const d = $('#bellDot'); d.hidden = !n; d.textContent = n > 9 ? '9+' : n; $('#bell').setAttribute('aria-label', n ? `Notifications, ${n} unread` : 'Notifications'); }
  S.subscribe(updateBell);
  const notesHtml = () => { const list = A.notifsOf(iid); return `${list.length ? `<ul class="notes">${list.map((n) => `<li class="${n.read ? '' : 'is-new'}">${ic.bell}<div><p>${esc(n.text)}</p><small>${esc(whenOf(n))}</small></div></li>`).join('')}</ul>` : stateBox('empty', 'All caught up', 'New alerts will show up here.')}<div class="sheet__btns"><button class="btn btn--ghost" id="allRead" ${A.unread(iid) ? '' : 'disabled'}>${ic.check} Mark all as read</button></div>`; };
  const desktop = () => matchMedia('(min-width: 1024px)').matches;
  const drop = $('#drop');
  const closeDrop = () => { drop.hidden = true; $('#bell').setAttribute('aria-expanded', 'false'); };
  $('#bell').addEventListener('click', (e) => {
    e.stopPropagation();
    if (desktop()) {
      if (!drop.hidden) return closeDrop();
      drop.innerHTML = `<h3 class="h3">Notifications</h3>` + notesHtml(); drop.hidden = false; $('#bell').setAttribute('aria-expanded', 'true');
      $('#allRead', drop).addEventListener('click', () => { A.markAllRead(iid); drop.innerHTML = `<h3 class="h3">Notifications</h3>` + notesHtml(); toast('All notifications marked as read', 'ok'); });
    } else {
      const s = sheet({ title: 'Notifications', html: notesHtml() });
      $('#allRead', s.el).addEventListener('click', () => { A.markAllRead(iid); s.el.querySelector('.sheet__body').innerHTML = notesHtml(); toast('All notifications marked as read', 'ok'); });
    }
  });
  document.addEventListener('click', (e) => { if (!drop.hidden && !e.target.closest('.bellwrap')) closeDrop(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drop.hidden) { closeDrop(); $('#bell').focus(); } });

  /* ---------- Demo controls ---------- */
  function openDemo() {
    const s = sheet({ title: 'Demo controls', cls: 'sheet--tall', html: `
      <p class="muted small">Demo clock: <b>Sunday 20 Dec 2026, 10:00 AM</b>. Pick a button to see a rule live as ${esc(A.firstName(name))}.</p>
      <div class="scen"><button class="btn btn--ghost" data-k="pending">Show 2 notes pending</button><button class="btn btn--ghost" data-k="breakdown">Report breakdown now</button><button class="btn btn--ghost" data-k="leave">Mark leave tomorrow</button><button class="btn btn--ghost" data-k="newlearner">New learner reassigned</button></div>
      <label class="switch switch--row"><input type="checkbox" id="dFail" ${A.failing() ? 'checked' : ''}><i></i><span>Simulate a network error</span></label>
      <div class="sheet__btns"><button class="btn btn--ghost" data-x>Close</button><button class="btn btn--danger" id="dReset">Reset demo data</button></div>` });
    s.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (b) {
        const k = b.dataset.k; s.close(); let r;
        try { r = A.demo(k, iid); } catch (x) { return toast('That did not work. Check your connection.', 'bad'); }
        if (k === 'pending') toast('Two notes are pending now', 'info');
        if (k === 'breakdown') { if (r && r.ok === false) toast(r.msg, 'warn'); else { toast(`${name.split(' ')[0]}'s car is off road`, 'info'); location.hash = '#/vehicle'; } }
        if (k === 'leave') toast(r && r.notified !== undefined ? `Leave tomorrow: ${r.notified} lesson${r.notified === 1 ? '' : 's'} moved` : 'Leave marked', 'info');
        if (k === 'newlearner') toast('Mihir Sathe was reassigned to you', 'info');
        show({ keep: true, noAnim: true });
      }
      if (e.target.closest('#dReset')) { A.resetAll(); clearBanner(); ['fg_started', 'fg_iseen', 'fg_justdone'].forEach((x) => sessionStorage.removeItem(x)); s.close(); toast('Demo data reset for all four instructors', 'info'); show({ keep: false, later: true }); }
    });
    $('#dFail', s.el).addEventListener('change', (e) => { A.setFail(e.target.checked); toast(e.target.checked ? 'Network errors on. Open a screen to see Retry' : 'Network errors off', 'info'); });
  }
  $('#demoBtn').addEventListener('click', openDemo); $('#demoBtn2').addEventListener('click', openDemo);

  /* ---------- login to Today: traffic light, then a car drives across ---------- */
  async function play() {
    const o = document.createElement('div'); o.className = 'arrive'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = `<div class="arrive__tl"><i class="l r"></i><i class="l a"></i><i class="l g"></i></div><p class="arrive__go">Go!</p><div class="arrive__car">${carSvg}</div>`;
    document.body.append(o);
    const tl = $('.arrive__tl', o), go = $('.arrive__go', o), car = $('.arrive__car', o);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    if (reduce) { await wait(250); await o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished; o.remove(); return; }
    tl.className = 'arrive__tl is-r'; await wait(270); tl.className = 'arrive__tl is-a'; await wait(270); tl.className = 'arrive__tl is-g'; go.classList.add('on'); await wait(260);
    tl.style.opacity = 0; go.style.opacity = 0;
    await Promise.all([
      car.animate([{ transform: 'translateX(-120px)' }, { transform: `translateX(${innerWidth + 40}px)` }], { duration: 600, easing: 'ease-in', fill: 'forwards' }).finished,
      o.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], { duration: 600, easing: 'ease-in', fill: 'forwards' }).finished,
    ]);
    o.remove();
  }
  if (arrive) {
    history.replaceState(null, '', '#/today');
    document.body.classList.add('arriving');
    const done = play(); show(); done.then(() => document.body.classList.remove('arriving'));
  } else show();
}
