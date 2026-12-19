/* FirstGear instructors: team cards, filters and a profile pop-up.
 *
 * SAMPLE DATA: these ten people are placeholders so the page looks real while we build.
 * Replace the entries in TEAM with the school's real instructors (name, years, shift, vehicles,
 * languages, woman, tagline, bio, skills). Nothing else needs to change.
 */
const TEAM = [
  { id: 'rajesh', name: 'Rajesh Kulkarni', role: 'Senior instructor', years: 15, shift: 'Morning', vehicles: ['Car'], langs: ['Marathi', 'Hindi', 'English'], woman: false,
    tagline: 'Calm, step-by-step teaching for test day.',
    bio: 'Rajesh has taught cars in Pune for 15 years. He breaks every skill into small steps and repeats them until they feel natural. Learners who want to feel fully ready for the RTO test do well with him.',
    skills: ['Test preparation', 'Parking and reversing', 'Manual gears'] },
  { id: 'priya', name: 'Priya Deshmukh', role: 'Instructor', years: 9, shift: 'Morning', vehicles: ['Car', 'Scooter'], langs: ['Hindi', 'Marathi', 'English'], woman: true,
    tagline: 'A gentle start for nervous first-timers.',
    bio: 'Priya teaches both cars and scooters, and many of her learners have never held a steering wheel before. She keeps lessons relaxed and celebrates small wins. She is a good match if you would like a woman instructor.',
    skills: ['Nervous beginners', 'Women learners', 'Scooter balance'] },
  { id: 'amit', name: 'Amit Patil', role: 'Scooter specialist', years: 6, shift: 'Evening', vehicles: ['Scooter'], langs: ['Marathi', 'Hindi'], woman: false,
    tagline: 'Scooter basics, balance and safe braking.',
    bio: 'Amit focuses on two-wheelers. He starts with balance and braking in a quiet area, then moves to real Pune traffic once you are steady. His evening lessons suit college students and people who work during the day.',
    skills: ['Balance and braking', 'College students', 'Riding in traffic'] },
  { id: 'sunita', name: 'Sunita Joshi', role: 'Refresher coach', years: 11, shift: 'Evening', vehicles: ['Car'], langs: ['Marathi', 'Hindi', 'English'], woman: true,
    tagline: 'Get your confidence back after a break.',
    bio: 'Sunita works with people who hold a licence but stopped driving, and with learners who want extra practice before the test. She is patient, never rushes, and lets you set the pace.',
    skills: ['Refresher lessons', 'Confidence building', 'Women learners'] },
  { id: 'vikram', name: 'Vikram Shinde', role: 'Instructor', years: 8, shift: 'Morning', vehicles: ['Car', 'Scooter'], langs: ['Marathi', 'Hindi', 'English'], woman: false,
    tagline: 'Hill starts and busy-road handling.',
    bio: 'Vikram teaches cars and scooters and enjoys the tricky parts: hill starts, tight turns and heavy traffic. He explains the reason behind each rule so it sticks.',
    skills: ['Hill starts', 'Traffic handling', 'Tight turns'] },
  { id: 'anjali', name: 'Anjali More', role: 'Scooter instructor', years: 5, shift: 'Morning', vehicles: ['Scooter'], langs: ['Marathi', 'Hindi'], woman: true,
    tagline: 'Friendly two-wheeler lessons, one step at a time.',
    bio: 'Anjali teaches scooters to first-time riders of all ages. She begins with the controls and a slow ride in an open area, then builds up to road riding at your pace.',
    skills: ['Scooter basics', 'First-time riders', 'Women learners'] },
  { id: 'sanjay', name: 'Sanjay Bhosale', role: 'Test coach', years: 14, shift: 'Evening', vehicles: ['Car'], langs: ['Marathi', 'Hindi', 'English'], woman: false,
    tagline: 'Practise the exact routine the test expects.',
    bio: 'Sanjay prepares learners for the RTO driving test. He runs mock test sessions, points out the small mistakes that cost marks, and keeps you calm on the day.',
    skills: ['Test day coaching', 'Mock tests', 'Manual gears'] },
  { id: 'farah', name: 'Farah Sheikh', role: 'Instructor', years: 7, shift: 'Morning', vehicles: ['Car'], langs: ['Hindi', 'English', 'Marathi'], woman: true,
    tagline: 'Clear, focused coaching for busy adults.',
    bio: 'Farah teaches office workers and busy adults who want to learn the car in a short time. Her lessons are focused, and she keeps notes so each session starts where the last one stopped.',
    skills: ['Office workers', 'Nervous beginners', 'Clear lesson notes'] },
  { id: 'nikhil', name: 'Nikhil Jadhav', role: 'Instructor', years: 4, shift: 'Evening', vehicles: ['Car', 'Scooter'], langs: ['Marathi', 'Hindi', 'English'], woman: false,
    tagline: 'After-work lessons for car and scooter.',
    bio: 'Nikhil teaches both cars and scooters. His evening slots work well for people who finish work late and still want steady progress.',
    skills: ['After-work lessons', 'City driving', 'Quick starters'] },
  { id: 'deepak', name: 'Deepak Pawar', role: 'Senior instructor', years: 12, shift: 'Evening', vehicles: ['Car'], langs: ['Marathi', 'Hindi'], woman: false,
    tagline: 'Patient teaching for learners who need more time.',
    bio: 'Deepak has 12 years of teaching experience and a very patient style. He works well with older learners and anyone who needs more time, and he never makes you feel rushed.',
    skills: ['Older learners', 'Extra patience', 'Smooth gear changes'] },
];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');
const first = (n) => n.split(' ')[0];
const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const shiftChip = (t) => `<li class="ichip ichip--shift">${t.shift === 'Morning' ? SUN : MOON}${t.shift}</li>`;
const vehChips = (t) => t.vehicles.map((v) => `<li class="ichip">${v}</li>`).join('');
const womanChip = (t) => (t.woman ? '<li class="ichip ichip--woman">Woman instructor</li>' : '');

/* ---------- cards ---------- */
const CAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13l2-6h14l2 6v5H3z"/><path d="M3 13h18"/><circle cx="7.5" cy="17.5" r="1.4"/><circle cx="16.5" cy="17.5" r="1.4"/></svg>';
const SCOOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17h5l2-8h-3M16 9l2 8M11 9h3"/></svg>';
const vehIcons = (t) => t.vehicles.map((v) => (v === 'Car' ? CAR : SCOOT)).join('');
const vehLabel = (t) => (t.vehicles.length > 1 ? 'Both<i class="sr-only"> car and scooter</i>' : t.vehicles[0]);
const grid = $('igrid');
grid.innerHTML = TEAM.map((t, i) => `
  <article class="icard" data-id="${t.id}">
    <div class="icard__top">
      <span class="av av--${i % 3}" aria-hidden="true"><b>${initials(t.name)}</b></span>
      <div><p class="icard__kick">${esc(t.role)}</p><h3>${esc(t.name)}</h3></div>
    </div>
    <div class="icard__body">
      <p class="icard__tag">${esc(t.tagline)}</p>
      ${t.woman ? '<ul class="ichips"><li class="ichip ichip--woman">Woman instructor</li></ul>' : ''}
    </div>
    <div class="ifacts" role="group" aria-label="${esc(first(t.name))}: ${t.years} years, ${t.shift} shift">
      <div><b>${t.years}</b><span>Years</span></div>
      <div><b>${t.shift === 'Morning' ? SUN : MOON}</b><span>${t.shift}</span></div>
      <div><b>${vehIcons(t)}</b><span>${vehLabel(t)}</span></div>
    </div>
    <button class="icard__btn" type="button" data-id="${t.id}" aria-label="View profile of ${esc(t.name)}">View profile</button>
  </article>`).join('') + `
  <article class="icta">
    <div>
      <h3>Not sure who to pick?</h3>
      <p>Sign up and the school office will suggest an instructor who fits your vehicle and your free hours.</p>
    </div>
    <button class="icta__btn" id="ictaBtn" type="button">Start learning</button>
  </article>`;
$('ictaBtn').addEventListener('click', () => dispatchEvent(new CustomEvent('fg:signup', { detail: { veh: 'Car' } })));

/* ---------- filters ---------- */
const RULES = {
  all: () => true,
  car: (t) => t.vehicles.includes('Car'),
  scooter: (t) => t.vehicles.includes('Scooter'),
  morning: (t) => t.shift === 'Morning',
  evening: (t) => t.shift === 'Evening',
  women: (t) => t.woman,
};
const bar = document.querySelector('.ifilter');
function applyFilter(key) {
  let n = 0;
  TEAM.forEach((t) => {
    const show = RULES[key](t), el = grid.querySelector(`.icard[data-id="${t.id}"]`);
    el.hidden = !show; if (show) n += 1;
  });
  bar.querySelectorAll('.fchip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === key)));
  $('icount').textContent = n === TEAM.length ? `Showing all ${n} instructors` : `Showing ${n} of ${TEAM.length} instructors`;
}
bar.addEventListener('click', (e) => { const b = e.target.closest('.fchip'); if (b) applyFilter(b.dataset.f); });
applyFilter('all');

/* ---------- profile pop-up ---------- */
const dlg = $('instDlg'), card = $('instCard');
let isOpen = false, openId = null, trigger = null, closeTimer = 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function fill(t) {
  $('ipAv').innerHTML = `<b>${initials(t.name)}</b>`; $('ipAv').className = `av av--big av--${TEAM.indexOf(t) % 3}`;
  $('ipTag').textContent = t.tagline;
  $('ipName').textContent = t.name;
  $('ipRole').textContent = `${t.role} · ${t.years} years of teaching`;
  $('ipBadges').innerHTML = shiftChip(t) + vehChips(t) + womanChip(t);
  $('ipBio').textContent = t.bio;
  $('ipFacts').innerHTML = [
    ['Experience', `${t.years} years`], ['Shift', `${t.shift} shift`],
    ['Teaches', t.vehicles.join(' and ')], ['Speaks', t.langs.join(', ')],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('ipSkills').innerHTML = t.skills.map((s) => `<li class="ichip">${esc(s)}</li>`).join('');
  $('ipGo').textContent = `Learn with ${first(t.name)}`;
}
function focusables() { return [...card.querySelectorAll('button')].filter((el) => !el.disabled && el.offsetParent !== null); }
function openProfile(id, btn) {
  const t = TEAM.find((x) => x.id === id); if (!t || isOpen) return;
  isOpen = true; openId = id; trigger = btn; clearTimeout(closeTimer);
  fill(t); card.scrollTop = 0;
  dlg.hidden = false; dlg.classList.remove('is-closing'); void dlg.offsetWidth; dlg.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('ipGo').focus({ preventScroll: true }), 60);
}
function closeProfile(restore = true) {
  if (!isOpen) return;
  isOpen = false;
  dlg.classList.add('is-closing'); dlg.classList.remove('is-open');
  document.body.style.overflow = '';
  closeTimer = setTimeout(() => { dlg.hidden = true; dlg.classList.remove('is-closing'); if (restore && trigger) trigger.focus(); }, reduce ? 150 : 200);
}
grid.addEventListener('click', (e) => { const b = e.target.closest('.icard__btn'); if (b) openProfile(b.dataset.id, b); });
dlg.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeProfile(); });
addEventListener('keydown', (e) => {
  if (!isOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); closeProfile(); return; }
  if (e.key === 'Tab') {
    const f = focusables(); if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
});
$('ipGo').addEventListener('click', () => {
  const t = TEAM.find((x) => x.id === openId); if (!t) return;
  closeProfile(false);
  // hand over to the signup card (auth.js listens for this)
  setTimeout(() => dispatchEvent(new CustomEvent('fg:signup', { detail: { veh: t.vehicles.includes('Car') ? 'Car' : 'Scooter' } })), reduce ? 170 : 230);
});
