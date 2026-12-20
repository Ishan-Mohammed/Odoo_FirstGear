/* Owner shell: top nav, period toggle, share report, gauge-boot login, and the staff "Access restricted" page. */
import { hardSignOut } from '../../supabase.js';
import { startAdminSync } from '../../sync.js';
import * as A from '../aapi.js';
import * as D from '../adata.js';
import { ic, esc, $, $$, sheet, toast, reduce, stateBox, startRouter, bindSeg, seg } from '../ashared.js';
import { ownerBoard } from '../office/enquiries.js';
import { dashboard, moneyScreen, cars, instructors, learners, openShare } from './screens.js';
import { period, setPeriod } from './state.js';
import { downloadReport } from './report.js';

const root = $('#root');
const sess = A.me();
let raw = null; try { raw = JSON.parse(localStorage.getItem('fg_session')); } catch (e) { /* ignore */ }
const logo = `<a class="logo" href="index.html" aria-label="FirstGear website"><span class="logo__mark" aria-hidden="true">1</span><span class="logo__name">First<b>Gear</b></span></a>`;

if (!sess) location.replace(raw && raw.role === 'learner' ? 'learner.html' : raw && raw.role === 'instructor' ? 'instructor.html' : 'index.html#login');
else if (sess.kind !== 'owner') restricted();
else boot();

function restricted() {
  document.title = 'Access restricted · FirstGear';
  root.innerHTML = `<main class="restrict"><div class="restrict__card">${logo}<span class="restrict__i">${ic.lock}</span><h1>Access restricted</h1><p>This area is for the owner only.</p><a class="btn btn--primary" href="office.html#/today">${ic.back} Back to Today</a></div></main>`;
}

function boot() {
  startAdminSync();
  const arrive = sessionStorage.getItem('fg_arrive'); sessionStorage.removeItem('fg_arrive');
  const NAV = [['dashboard', 'Dashboard', 'gauge'], ['money', 'Money', 'rupee'], ['cars', 'Cars', 'car'], ['instructors', 'Instructors', 'users'], ['learners', 'Learners', 'docs'], ['enquiries', 'Enquiries', 'chat']];
  const SCREENS = { dashboard, money: moneyScreen, cars, instructors, learners, enquiries: ownerBoard };
  root.innerHTML = `<div class="app app--own">
    <header class="otop"><div class="otop__in">${logo}<span class="rolebadge rolebadge--o">OWNER</span>
      <nav class="onav" id="onav" aria-label="Owner menu"><i class="pill" aria-hidden="true"></i>${NAV.map(([r, l, i]) => `<a class="nav-i" href="#/${r}" data-r="${r}">${ic[i] || ''}<span>${l}</span></a>`).join('')}</nav>
      <div class="otop__r"><div id="pSeg">${seg('period', [['today', 'Today'], ['week', 'Week'], ['month', 'Month']], period())}</div>
        <button class="btn btn--ghost btn--sm" id="pdfBtn" title="Download report" aria-label="Download report">${ic.download}<span>Download report</span></button>
        <button class="btn btn--primary btn--sm" id="shareBtn" title="Share report" aria-label="Share report">${ic.share}<span>Share report</span></button>
        <button class="icon-btn" id="outBtn" aria-label="Log out">${ic.logout}</button></div></div></header>
    <main class="view view--o" id="view" tabindex="-1"></main></div>`;
  const view = $('#view');
  const seen = new Set(JSON.parse(sessionStorage.getItem('fg_aseen') || '[]'));
  const movePill = () => { const c = $('#onav'), p = $('.pill', c), a = $('.nav-i.is-active', c); if (!a || !a.offsetWidth) { p.style.opacity = 0; return; } p.style.opacity = 1; p.style.width = a.offsetWidth + 'px'; p.style.height = a.offsetHeight + 'px'; p.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`; a.scrollIntoView({ inline: 'center', block: 'nearest' }); };
  addEventListener('resize', movePill);
  const router = startRouter({
    view, seen, arrive, suffix: 'FirstGear Owner',
    resolve(parts) {
      if (parts[0] === 'office') return { redirect: 'owner.html#/dashboard' };
      let key = parts[0] || 'dashboard'; let scr = SCREENS[key];
      if (!scr) { key = 'dashboard'; scr = dashboard; }
      return { scr, key, params: [], nav: key, landing: 'dashboard' };
    },
    onShow({ nav }) { $$('.nav-i').forEach((a) => { const on = a.dataset.r === nav; a.classList.toggle('is-active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); movePill(); requestAnimationFrame(movePill); },
  });
  const show = router.show;
  bindSeg(root, 'period', (v) => { setPeriod(v); show({ later: true }); });
  $('#pdfBtn').addEventListener('click', () => { try { downloadReport(period()); toast('Report saved as PDF to your downloads', 'ok'); } catch (e) { toast('Could not make the PDF. Try again.', 'bad'); } });
  $('#shareBtn').addEventListener('click', () => openShare(sheet));
  $('#outBtn').addEventListener('click', () => { hardSignOut(); sessionStorage.removeItem('fg_aseen'); location.replace('index.html'); });
  D.subscribe(() => { /* numbers are read fresh on each render */ });

  /* login: a gauge boots, the needle sweeps full and settles on "ready", then the dashboard rises in */
  async function play() {
    const o = document.createElement('div'); o.className = 'arrive arrive--g'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = `<div class="gboot"><svg viewBox="0 0 200 118"><path d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="var(--line2)" stroke-width="14" stroke-linecap="round"/><path d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" pathLength="100" stroke-dasharray="72 100"/><circle cx="100" cy="100" r="7" fill="var(--accent-2)"/><g class="gboot__n"><path d="M100 100L100 30" stroke="var(--accent-2)" stroke-width="4" stroke-linecap="round"/></g></svg></div><p class="gboot__w">Welcome, <b>Owner</b></p>`;
    document.body.append(o);
    const n = $('.gboot__n', o), w = $('.gboot__w', o), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    n.style.transformOrigin = '100px 100px';
    if (reduce) { n.style.transform = 'rotate(30deg)'; w.style.opacity = 1; await wait(300); o.remove(); return; }
    n.animate([{ transform: 'rotate(-90deg)' }, { transform: 'rotate(90deg)', offset: 0.55 }, { transform: 'rotate(30deg)' }], { duration: 1000, easing: 'ease-in-out', fill: 'forwards' });
    w.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 550, fill: 'both' });
    await wait(1150);
    await o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished; o.remove();
  }
  if (arrive) { history.replaceState(null, '', '#/dashboard'); document.body.classList.add('arriving'); const done = play(); show(); done.then(() => document.body.classList.remove('arriving')); } else show();
}
