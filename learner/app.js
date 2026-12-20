/* Learner area shell: guard, router, nav, arrival animation, bell, More and Demo sheets. */
import { session, get, subscribe, set } from './store.js';
import * as api from './api.js';
import { startLearnerSync } from '../sync.js';
import { whenOf } from '../time.js';
import * as R from './rules.js';
import { $, $$, ic, esc, sheet, toast, animate, tilt, skeleton, stateBox, carSvg, reduce } from './ui.js';
import home from './screens/home.js';
import book from './screens/book.js';
import progress from './screens/progress.js';
import practice from './screens/practice.js';
import journey from './screens/journey.js';
import bills from './screens/bills.js';
import documents from './screens/documents.js';
import profile from './screens/profile.js';

const ROUTES = { home, book, progress, practice, journey, bills, documents, profile };
const NAV = [['home', 'Home', 'home'], ['book', 'Book', 'book'], ['progress', 'Progress', 'progress'], ['journey', 'Journey', 'journey'], ['bills', 'Bills', 'bills'], ['practice', 'Practice test', 'practice'], ['documents', 'Documents', 'docs'], ['profile', 'Profile', 'profile']];
const root = $('#root');
const sess = session.get();

/* ---------- guard: only a logged-in learner gets in ---------- */
if (!sess) { location.replace('index.html#login'); }
else if (sess.role === 'instructor') location.replace('instructor.html');
else if (sess.role === 'admin') location.replace(sess.kind === 'owner' ? 'owner.html' : 'office.html');
else if (sess.role !== 'learner') comingSoon();
else boot();

function comingSoon() {
  root.innerHTML = `<main class="soon"><a class="logo" href="index.html"><span class="logo__mark">1</span><span class="logo__name">First<b>Gear</b></span></a>
    <section class="card"><h1 class="h1">Instructor area coming soon</h1><p class="muted">Thanks for logging in as ${esc(sess.role)}. This part of FirstGear is still being built.</p>
    <div class="row"><a class="btn btn--primary" href="index.html">Back to the website</a><button class="btn btn--ghost" id="out">Log out</button></div></section></main>`;
  $('#out').addEventListener('click', () => { session.clear(); location.href = 'index.html'; });
}

function boot() {
  startLearnerSync();
  if (sess.signup && sess.name && get().learner.name !== sess.name) set((s) => { s.learner.name = sess.name; });
  const arrive = sessionStorage.getItem('fg_arrive'); sessionStorage.removeItem('fg_arrive');
  const logo = `<a class="logo" href="index.html" aria-label="FirstGear website"><span class="logo__mark" aria-hidden="true">1</span><span class="logo__name">First<b>Gear</b></span></a>`;
  const item = ([r, label, icon]) => `<a class="nav-i" href="#/${r}" data-r="${r}">${ic[icon]}<span>${label}</span></a>`;
  root.innerHTML = `<div class="app">
    <aside class="side" aria-label="Learner menu">${logo}<nav class="side__nav" id="sideNav"><i class="pill" aria-hidden="true"></i>${NAV.map(item).join('')}</nav>
      <div class="side__foot"><button class="btn btn--ghost btn--sm" id="demoBtn">${ic.gear} Demo controls</button></div></aside>
    <header class="top">${logo}<h2 class="top__t" id="pageTitle"></h2>
      <div class="top__r"><button class="icon-btn demo-b" id="demoBtn2" aria-label="Demo controls">${ic.gear}</button><button class="icon-btn" id="bell" aria-label="Notifications">${ic.bell}<b class="dot" id="bellDot" hidden></b></button><button class="icon-btn more-b" id="moreBtn" aria-label="More">${ic.more}</button></div></header>
    <main class="view" id="view" tabindex="-1"></main>
    <nav class="tabs" id="tabs" aria-label="Main"><i class="pill" aria-hidden="true"></i>${NAV.slice(0, 5).map(item).join('')}</nav>
  </div>`;
  const view = $('#view');
  let cleanup = null, token = 0;
  const seen = new Set(JSON.parse(sessionStorage.getItem('fg_seen') || '[]'));

  /* sliding yellow pill (shared by sidebar and bottom bar) */
  const movePill = () => $$('#sideNav, #tabs').forEach((c) => {
    const p = $('.pill', c), a = $('.nav-i.is-active', c);
    if (!a || !a.offsetWidth) { p.style.opacity = 0; return; }
    p.style.opacity = 1; p.style.width = a.offsetWidth + 'px'; p.style.height = a.offsetHeight + 'px'; p.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`;
  });
  const setActive = (name) => {
    $$('.nav-i').forEach((a) => { const on = a.dataset.r === name; a.classList.toggle('is-active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    movePill(); requestAnimationFrame(movePill);
  };
  addEventListener('resize', movePill);

  async function show(opts = {}) {
    const my = ++token;
    const name = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0];
    const scr = ROUTES[name] || home, key = ROUTES[name] ? name : 'home';
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    setActive(key); $('#pageTitle').textContent = scr.title;
    document.title = `${scr.title} · FirstGear`;
    const first = !seen.has(key) && !opts.keep && !(arrive && key === 'home' && !opts.later);
    if (first) { view.innerHTML = skeleton(3); await new Promise((r) => setTimeout(r, reduce ? 0 : 500)); }
    if (my !== token) return;
    seen.add(key); sessionStorage.setItem('fg_seen', JSON.stringify([...seen]));
    let out;
    try { out = await scr.render(); }
    catch (e) { view.innerHTML = stateBox('error', 'Something went wrong', 'We could not load this screen. Check your connection and try again.', 'Retry'); $('[data-retry]', view).addEventListener('click', () => show({ keep: false })); return; }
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
    if (!opts.keep) { scrollTo(0, 0); }
    updateBell();
    requestAnimationFrame(() => page.classList.add('in'));
  }
  addEventListener('hashchange', () => show());

  /* ---------- bell ---------- */
  function updateBell() { const n = get().notifications.filter((x) => !x.read).length; const d = $('#bellDot'); d.hidden = !n; d.textContent = n > 9 ? '9+' : n; $('#bell').setAttribute('aria-label', n ? `Notifications, ${n} new` : 'Notifications'); }
  subscribe(updateBell);
  const realClass = () => document.body.classList.toggle('real-acct', !!get().realFor); realClass(); subscribe(realClass);
  $('#bell').addEventListener('click', () => {
    const list = get().notifications;
    sheet({ title: 'Notifications', html: list.length ? `<ul class="notes">${list.map((n) => `<li class="${n.read ? '' : 'is-new'}">${ic.bell}<div><p>${esc(n.text)}</p><small>${esc(whenOf(n))}</small></div></li>`).join('')}</ul>` : stateBox('empty', 'All caught up', 'New reminders will show up here.') });
    api.readNotifications();
  });

  /* ---------- More (mobile) ---------- */
  $('#moreBtn').addEventListener('click', () => {
    const s = sheet({ title: 'More', html: `<ul class="more">
      <li><a href="#/practice">${ic.practice}<span>Practice test</span></a></li><li><a href="#/documents">${ic.docs}<span>Documents</span></a></li><li><a href="#/profile">${ic.profile}<span>Profile</span></a></li>
      <li><button id="mDemo">${ic.gear}<span>Demo controls</span></button></li><li><button id="mOut">${ic.logout}<span>Log out</span></button></li></ul>` });
    s.el.addEventListener('click', (e) => {
      if (e.target.closest('a')) s.close();
      if (e.target.closest('#mDemo')) { s.close(); setTimeout(openDemo, 300); }
      if (e.target.closest('#mOut')) { session.clear(); location.href = 'index.html'; }
    });
  });

  /* ---------- Demo controls ---------- */
  function openDemo() {
    const st = get();
    const s = sheet({
      title: 'Demo controls', cls: 'sheet--tall',
      html: `<p class="muted small">Demo clock: <b>Sunday 20 Dec 2026, 10:00 AM</b>. Pick a scenario to see a rule live.</p>
        <div class="scen"><button class="btn btn--ghost" data-s="complete">Course complete (0 left)</button><button class="btn btn--ghost" data-s="expiring">Licence expiring in 20 days</button><button class="btn btn--ghost" data-s="paid">Balance paid</button><button class="btn btn--ghost" data-s="pass">Test passed</button><button class="btn btn--ghost" data-s="fail">Test failed</button></div>
        <label class="switch switch--row"><input type="checkbox" id="dFail" ${st.demo.fail ? 'checked' : ''}><i></i><span>Simulate a network error</span></label>
        <div class="sheet__btns"><button class="btn btn--ghost" data-x>Close</button><button class="btn btn--danger" id="dReset">Reset demo data</button></div>`,
      mount(el, close) {
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-s]');
          if (b) {
            const k = b.dataset.s; api.demoScenario(k); close();
            const to = { complete: 'book', expiring: 'home', paid: 'bills', pass: 'journey', fail: 'journey' }[k];
            toast({ complete: 'Course complete: 0 lessons left', expiring: 'Licence now expires in 20 days', paid: 'Balance paid', pass: 'Test passed', fail: 'Test failed' }[k], 'info');
            if (location.hash === '#/' + to) show({ keep: false, later: true }); else location.hash = '#/' + to;
          }
          if (e.target.closest('#dReset')) { api.resetDemo(); sessionStorage.removeItem('fg_demoj'); close(); toast('Demo data reset', 'info'); show({ keep: false, later: true }); }
        });
        $('#dFail', el).addEventListener('change', (e) => { api.setFail(e.target.checked); toast(e.target.checked ? 'Network errors on. Open a screen to see Retry' : 'Network errors off', 'info'); });
      },
    });
  }
  $('#demoBtn').addEventListener('click', openDemo); $('#demoBtn2').addEventListener('click', openDemo);

  /* ---------- login to Home: traffic light, then a car drives across ---------- */
  async function play() {
    const o = document.createElement('div'); o.className = 'arrive'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = `<div class="arrive__tl"><i class="l r"></i><i class="l a"></i><i class="l g"></i></div><p class="arrive__go">Go!</p><div class="arrive__car">${carSvg}</div>`;
    document.body.append(o);
    const tl = $('.arrive__tl', o), go = $('.arrive__go', o), car = $('.arrive__car', o);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    if (reduce) { await wait(250); o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished.then(() => o.remove()); return; }
    tl.className = 'arrive__tl is-r'; await wait(270); tl.className = 'arrive__tl is-a'; await wait(270); tl.className = 'arrive__tl is-g'; go.classList.add('on'); await wait(260);
    $('.arrive__tl', o).style.opacity = 0; go.style.opacity = 0;
    const W = innerWidth;
    await Promise.all([
      car.animate([{ transform: 'translateX(-120px)' }, { transform: `translateX(${W + 40}px)` }], { duration: 600, easing: 'ease-in', fill: 'forwards' }).finished,
      o.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: `inset(0 0 0 100%)` }], { duration: 600, easing: 'ease-in', fill: 'forwards' }).finished,
    ]);
    o.remove();
  }
  if (arrive) {
    history.replaceState(null, '', '#/home');
    document.body.classList.add('arriving');   // cards wait (animation paused) until the car has passed
    const done = play(); show(); done.then(() => document.body.classList.remove('arriving'));
  } else show();
}
