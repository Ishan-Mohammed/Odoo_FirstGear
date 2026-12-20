/* Parent progress page. No login: the private token in the link is the key. Reads one read-only report and refreshes itself. */
import { sb } from './supabase.js';

const root = document.getElementById('root'), live = document.getElementById('live'), liveTxt = document.getElementById('liveTxt');
const token = new URLSearchParams(location.search).get('t') || '';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const day = (d) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d + 'T00:00:00'));
const t12 = (m) => { const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0'); return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? 'AM' : 'PM'}`; };
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const first = (n) => String(n || '').split(' ')[0];
const stars = (n) => `<span class="stars" aria-label="${n} out of 5">${'★'.repeat(n)}<s>${'★'.repeat(5 - n)}</s></span>`;
const isMiss = (x) => x.status === 'late' && /^No-show/i.test(x.note || '');
const STAGES = ['Documents', "Learner's licence", 'Waiting period', 'RTO test', 'Result'];
const STAGE_IX = { docs: 0, applied: 1, wait: 2, booked: 3, passed: 4, failed: 4 };

function view(r) {
  const nm = first(r.name), L = r.lessons || [];
  const done = L.filter((x) => x.status === 'done' || (x.status === 'late' && !isMiss(x)));
  const upcoming = L.filter((x) => x.status === 'upcoming');
  const taken = L.filter((x) => x.status === 'done' || x.status === 'late');          // lessons that took place or were missed
  const rated = done.filter((x) => x.stars);
  const avg = rated.length ? rated.reduce((t, x) => t + x.stars, 0) / rated.length : 0;
  const ready = rated.length ? Math.min(100, Math.round(avg * 20 * Math.min(1, rated.length / 10))) : 0;
  const total = r.course_lessons || Math.max(done.length + upcoming.length, 1);
  const pct = Math.min(100, Math.round((done.length / total) * 100));
  const readyTxt = !rated.length ? 'Not enough lessons yet' : ready < 40 ? 'Still learning the basics' : ready < 70 ? 'Improving steadily' : ready < 85 ? 'Getting close to test-ready' : 'Test-ready';
  const readyCls = !rated.length ? 'info' : ready < 40 ? 'warn' : ready < 70 ? 'info' : 'ok';
  const hist = taken.slice().reverse();                                                  // newest first
  const latest = hist.find((x) => x.note);
  const ix = STAGE_IX[r.stage] ?? 0, due = Math.max(0, (r.fee || 0) - (r.paid || 0));
  const next = r.stage === 'booked' && r.test_date ? `The RTO driving test is booked for ${day(r.test_date)}.` : r.stage === 'passed' ? 'Congratulations, the driving test is passed.' : r.stage === 'failed' ? 'The test needs another attempt. The school will help book it.' : r.stage === 'wait' ? 'The learner is in the waiting period required before the RTO test.' : r.stage === 'applied' ? "The learner's licence has been applied for." : 'The school is collecting the documents for the learner\'s licence.';
  const plain = [
    `<p><b>${esc(nm)}</b> has completed <b>${done.length} of ${total}</b> lessons in the ${esc(r.course || 'driving course')}${r.instructor ? ` with instructor ${esc(r.instructor)}` : ''}.</p>`,
    rated.length ? `<p>The instructor's average rating is <b>${avg.toFixed(1)} out of 5</b>. ${esc(nm)} is currently <b>${esc(readyTxt.toLowerCase())}</b> (test readiness ${ready}%).</p>` : `<p>The instructor has not rated any lessons yet. This page will fill in as lessons are completed.</p>`,
    upcoming.length ? `<p>The next lesson is on <b>${esc(day(upcoming[0].day))} at ${t12(upcoming[0].start)}</b>.</p>` : '<p>No lesson is booked right now.</p>',
    `<p>${esc(next)}</p>`,
  ].join('');
  return `<section class="pcard phero"><div class="eyebrow">Progress report for the parent${r.parent ? ' · ' + esc(r.parent) : ''}</div><h1>${esc(r.name)}</h1>
      <p>${esc(r.course || '')}${r.instructor ? ' · Instructor ' + esc(r.instructor) : ''} · Joined ${esc(day(r.joined))}</p>
      <div class="phero__bar"><b>${done.length}</b> <small>of ${total} lessons completed</small><div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></div></section>
    <section class="pcard"><h2>At a glance</h2><div class="tiles">
      <div class="tile"><b>${done.length}/${total}</b><small>Lessons completed</small></div>
      <div class="tile"><b>${rated.length ? avg.toFixed(1) : '—'}<span class="of"> / 5</span></b>${rated.length ? stars(Math.round(avg)) : ''}<small>Instructor rating</small></div>
      <div class="tile"><b>${ready}%</b><small>Test readiness</small><span class="badge badge--${readyCls}">${esc(readyTxt)}</span></div></div></section>
    <section class="pcard"><h2>In simple words</h2><div class="plain">${plain}</div></section>
    <section class="pcard"><h2>Latest instructor remark</h2>${latest ? `<div class="remark"><small>${esc(day(latest.day))} · ${esc(latest.instructor || r.instructor || 'Instructor')}</small><p>${esc(latest.note)}</p>${latest.stars ? stars(latest.stars) : ''}</div>` : '<p class="empty">No remarks yet. The instructor adds one after every lesson.</p>'}</section>
    <section class="pcard"><h2>Every lesson and remark</h2>${hist.length ? `<ul class="tl">${hist.map((x) => `<li><div class="tl__h"><b>${esc(day(x.day))} · ${t12(x.start)}</b>${isMiss(x) ? '<span class="miss">Missed lesson</span>' : x.stars ? stars(x.stars) : ''}</div><small>${esc(x.instructor || r.instructor || '')}</small>${x.note ? `<p class="${isMiss(x) ? 'miss' : ''}">${esc(x.note)}</p>` : ''}</li>`).join('')}</ul>` : '<p class="empty">No lessons have taken place yet.</p>'}</section>
    ${upcoming.length ? `<section class="pcard"><h2>Coming up</h2><ul class="up">${upcoming.slice(0, 6).map((x) => `<li><b>${esc(day(x.day))}</b><span>${t12(x.start)} · ${x.dur} min${x.instructor ? ' · ' + esc(x.instructor) : ''}</span></li>`).join('')}</ul></section>` : ''}
    <section class="pcard"><h2>Licence journey</h2><ol class="jr">${STAGES.map((s, i) => `<li class="${i < ix ? 'is-done' : i === ix ? 'is-now' : ''}"><i></i>${s}</li>`).join('')}</ol><p style="margin-top:14px">${esc(next)}</p></section>
    <section class="pcard"><h2>Fees</h2><div class="pfee"><div><div class="eyebrow">Paid</div><b>${inr(r.paid)}</b> <small class="empty">of ${inr(r.fee)}</small></div><div><div class="eyebrow">Balance</div><b>${due ? inr(due) : 'Paid in full'}</b></div></div></section>
    <p class="pfoot">This page updates by itself after every lesson. It is private to your family, so please do not share the link. Questions? Call or visit the FirstGear office.</p>`;
}

let last = '', first0 = true, sig = null;
const setLive = (cls, txt) => { live.className = 'plive ' + cls; liveTxt.textContent = txt; };
function signature(r) { const L = r.lessons || []; return [L.filter((x) => x.status === 'done').length, (L.filter((x) => x.note).pop() || {}).note, L.length, r.stage, r.paid].join('|'); }

async function pull() {
  if (!token) { root.innerHTML = '<p class="pmsg">This link is incomplete. Please ask the school office to send it again.</p>'; setLive('is-off', 'No link'); return false; }
  try {
    const { data, error } = await sb.rpc('parent_report', { p_token: token });
    if (error) throw error;
    if (!data) { root.innerHTML = '<p class="pmsg">This link is not valid any more. Please ask the school office for a new one.</p>'; setLive('is-off', 'Link expired'); return false; }
    const html = view(data), s = signature(data);
    if (html !== last) {
      const changed = sig !== null && s !== sig;
      root.innerHTML = (changed ? '<div class="pnew" role="status">New update: the progress report has just changed.</div>' : '') + html;
      if (changed) setTimeout(() => { const n = root.querySelector('.pnew'); n && n.remove(); }, 10000);
      last = html; sig = s; document.title = `${first(data.name)}'s progress · FirstGear`;
    }
    const t = new Date(); setLive('is-live', 'Live · updated ' + t.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' }));
    return true;
  } catch (e) {
    setLive('is-off', 'Reconnecting');
    if (first0) root.innerHTML = '<p class="pmsg">Could not load the report. Check your internet and this page will try again.</p>';
    return true;
  } finally { first0 = false; }
}
(async () => { if (await pull()) { setInterval(pull, 6000); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); }); } })();
