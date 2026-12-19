/* FirstGear header + login / signup / forgot-password card (UI only: no backend yet).
 *  - Header button smooth-scrolls to #courses
 *  - Login button opens the card; Esc / X / click outside closes; focus is trapped and returns to Login
 *  - Login (Learner | Instructor), Forgot password, and a full Learner signup with inline validation
 */
const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const nav = $('nav'), auth = $('auth'), card = $('authCard'), loginBtn = $('loginBtn');
const faces = { login: $('faceLogin'), forgot: $('faceForgot'), signup: $('faceSignup'), ok: $('faceOk') };
let role = 'learner', isOpen = false, busy = false, closeTimer = 0, okTimer = 0;

/* ---------- header links: smooth scroll, active link while scrolling, phone menu ---------- */
const navLinks = $('navLinks'), menuBtn = $('menuBtn');
const spy = [...navLinks.querySelectorAll('a')].map((a) => ({ a, el: $(a.getAttribute('href').slice(1)) })).filter((x) => x.el);

function setMenu(on) {
  navLinks.classList.toggle('is-open', on);
  menuBtn.setAttribute('aria-expanded', String(on));
  menuBtn.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', (e) => { if (!e.target.closest('#navLinks, #menuBtn')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && navLinks.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });
matchMedia('(min-width: 1080px)').addEventListener('change', () => setMenu(false));

navLinks.addEventListener('click', (e) => {
  const a = e.target.closest('a'); if (!a) return;
  e.preventDefault(); setMenu(false);
  const id = a.getAttribute('href').slice(1), behavior = reduce ? 'auto' : 'smooth';
  if (id === 'top') scrollTo({ top: 0, behavior }); else $(id).scrollIntoView({ behavior, block: 'start' });
});

function setActive() {
  const line = innerHeight * 0.35;
  let cur = spy[0];
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = spy[spy.length - 1];   // bottom of the page = Contact
  else {
    let best = -Infinity;
    spy.forEach((x) => { const t = x.el.getBoundingClientRect().top; if (t <= line && t > best) { best = t; cur = x; } });
  }
  spy.forEach((x) => {
    const on = x === cur; x.a.classList.toggle('is-active', on);
    on ? x.a.setAttribute('aria-current', 'location') : x.a.removeAttribute('aria-current');
  });
}

/* header gets a border + blur once the page scrolls */
const onScroll = () => { nav.classList.toggle('is-scrolled', scrollY > 8); setActive(); };
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', setActive); onScroll();

/* ---------- open / close ---------- */
function show(name) {
  Object.entries(faces).forEach(([k, el]) => { el.hidden = k !== name; });
  card.classList.toggle('is-wide', name === 'signup');
}
function focusables() {
  return [...card.querySelectorAll('button, input, select, [href], [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null && !el.closest('[hidden]'));
}
function resetForms() {
  ['loginForm', 'signupForm', 'forgotForm'].forEach((id) => $(id).reset());
  card.querySelectorAll('.field').forEach((f) => { f.classList.remove('is-bad'); const e = f.querySelector('.field__err'); if (e) e.textContent = ''; });
  card.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
  card.querySelectorAll('[data-eye]').forEach((b) => setEye(b, false));
  syncSignup();
}
function open() {
  if (isOpen) return;
  setMenu(false);
  isOpen = true; clearTimeout(closeTimer); clearTimeout(okTimer);
  resetForms(); setRole('learner'); show('login');
  auth.hidden = false; auth.classList.remove('is-closing');
  void auth.offsetWidth;
  auth.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => card.querySelector('.seg__btn.is-on').focus(), 60);
}
function close() {
  if (!isOpen) return;
  isOpen = false; clearTimeout(okTimer);
  auth.classList.add('is-closing'); auth.classList.remove('is-open');
  document.body.style.overflow = '';
  closeTimer = setTimeout(() => { auth.hidden = true; auth.classList.remove('is-closing'); loginBtn.focus(); }, reduce ? 150 : 200);
}
loginBtn.addEventListener('click', open);
if (location.hash === '#login') {   // sent here by the learner page because nobody is logged in
  const wait = () => (document.body.classList.contains('is-revealed') ? open() : setTimeout(wait, 300));
  wait();
}
auth.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
addEventListener('keydown', (e) => {
  if (!isOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  if (e.key === 'Tab') {
    const f = focusables(); if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- role toggle ---------- */
const seg = card.querySelector('.seg');
function setRole(r) {
  role = r; seg.dataset.role = r;
  seg.querySelectorAll('.seg__btn').forEach((b) => {
    const on = b.dataset.role === r; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on));
  });
  const learner = r === 'learner', admin = r === 'admin';
  $('signupBlock').hidden = !learner;       // instructors and admins cannot self-register
  $('instrNote').hidden = r !== 'instructor';
  $('adminNote').hidden = !admin;
  $('toForgot').hidden = admin;
  $('qfill').hidden = r !== 'instructor';
  $('qfillA').hidden = !admin;
  document.querySelector('label[for="li-id"]').textContent = admin ? 'Username' : 'Phone number or email';
  $('li-id').inputMode = admin ? 'text' : 'email';
  $('li-id').placeholder = learner ? '98765 43210 or you@email.com' : admin ? 'Officepep or Owner' : 'ramesh@firstgear.demo or just ramesh';
}
seg.addEventListener('click', (e) => { const b = e.target.closest('.seg__btn'); if (b) setRole(b.dataset.role); });

/* ---------- flip between faces (0.4s total) ---------- */
function flipTo(name) {
  if (busy) return; busy = true;
  const swap = () => {
    show(name);
    const f = focusables().find((el) => el.matches('input:not([type=checkbox]):not([type=radio]), select')) || focusables()[0];
    f && f.focus(); card.scrollTop = 0;
  };
  if (reduce || !card.animate) { swap(); busy = false; return; }
  card.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' })
    .finished.then(() => {
      swap();
      return card.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(0)' }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).finished;
    })
    .then(() => { card.getAnimations().filter((a) => !(window.CSSAnimation && a instanceof CSSAnimation)).forEach((a) => a.cancel()); busy = false; })
    .catch(() => { busy = false; });
}
$('toSignup').addEventListener('click', () => flipTo('signup'));
$('toForgot').addEventListener('click', () => flipTo('forgot'));
card.addEventListener('click', (e) => { const t = e.target.closest('[data-to]'); if (t) flipTo(t.dataset.to); });

/* ---------- show / hide password ---------- */
function setEye(btn, on) {
  const inp = $(btn.dataset.eye); inp.type = on ? 'text' : 'password';
  btn.setAttribute('aria-pressed', String(on)); btn.setAttribute('aria-label', on ? 'Hide password' : 'Show password');
}
card.addEventListener('click', (e) => { const b = e.target.closest('[data-eye]'); if (b) setEye(b, b.getAttribute('aria-pressed') !== 'true'); });

/* ---------- validation helpers ---------- */
const V = {
  idOrPhone: (v) => { v = v.trim(); if (!v) return 'Enter your phone number or email.'; const ph = v.replace(/[\s-]/g, '').replace(/^\+?91/, ''); return /^[6-9]\d{9}$/.test(ph) || /^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter a valid 10-digit phone or an email.'; },
  phone: (v) => { const p = v.replace(/[\s-]/g, '').replace(/^\+?91/, ''); return !p ? 'Enter your mobile number.' : /^[6-9]\d{9}$/.test(p) ? '' : 'Enter a valid 10-digit mobile number.'; },
  email: (v) => (!v.trim() ? 'Enter your email.' : /^\S+@\S+\.\S+$/.test(v.trim()) ? '' : 'That email does not look right.'),
};
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const ageOf = (iso) => { const b = new Date(iso), t = today(); let a = t.getFullYear() - b.getFullYear(); if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) a -= 1; return a; };
const val = (form, n) => (form.elements[n].value || '').trim();

function setErr(form, name, msg) {
  const wrap = form.querySelector(`.field[data-f="${name}"]`); if (!wrap) return !msg;
  const input = wrap.querySelector('input:not([type=checkbox]), select, input[type=checkbox]');
  wrap.classList.toggle('is-bad', !!msg);
  const e = wrap.querySelector('.field__err'); if (e) e.textContent = msg || '';
  if (input) msg ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
  return !msg;
}
function runRules(form, rules, only) {
  let firstBad = null;
  Object.entries(rules).forEach(([name, fn]) => {
    if (only && only !== name) return;
    const msg = fn(form);
    if (msg) firstBad = firstBad || name;
    setErr(form, name, msg);
  });
  return firstBad;
}
function liveValidate(form, rules) {
  form.addEventListener('focusout', (e) => { const w = e.target.closest('.field'); if (w && w.dataset.f in rules && e.target.value !== undefined && (e.target.value || w.classList.contains('is-bad'))) runRules(form, rules, w.dataset.f); });
  form.addEventListener('input', (e) => { const w = e.target.closest('.field'); if (w && w.classList.contains('is-bad') && w.dataset.f in rules) runRules(form, rules, w.dataset.f); });
}
function focusField(form, name) { const w = form.querySelector(`.field[data-f="${name}"]`); const i = w && w.querySelector('input, select'); i && i.focus(); }

/* ---------- success face ---------- */
function done(title, text, after) {
  $('okTitle').textContent = title; $('okText').textContent = text;
  show('ok'); card.scrollTop = 0;
  const svg = faces.ok.querySelector('.tick'); svg.replaceWith(svg.cloneNode(true));   // replay the tick
  okTimer = setTimeout(after || close, after ? 1100 : 1800);
}

/* ---------- after login or signup: remember who is in, then open the learner area ---------- */
function enterApp(sess, title, text, page = 'learner.html') {
  try { localStorage.setItem('fg_session', JSON.stringify(sess)); sessionStorage.setItem('fg_arrive', '1'); } catch (e) { /* private mode: the learner page will send them back here */ }
  done(title, text, () => { location.href = page; });
}

/* ---------- instructor quick-fill chips: fill the ID and the password ---------- */
$('qfill').addEventListener('click', (e) => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  loginForm.elements.id.value = b.dataset.q; loginForm.elements.pw.value = DEMO_PW;
  setErr(loginForm, 'id', ''); setErr(loginForm, 'pw', ''); loginForm.elements.pw.focus();
});

/* ---------- admin quick-fill chips: username and password 1234 ---------- */
$('qfillA').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  loginForm.elements.id.value = b.dataset.a; loginForm.elements.pw.value = ADMIN_PW;
  setErr(loginForm, 'id', ''); setErr(loginForm, 'pw', ''); loginForm.elements.pw.focus();
});

/* ---------- login ---------- */
const loginForm = $('loginForm');
const INSTRUCTORS = [   // demo only. The real backend checks the school's records.
  { id: 'ramesh', email: 'ramesh@firstgear.demo', name: 'Ramesh Jadhav' }, { id: 'sunita', email: 'sunita@firstgear.demo', name: 'Sunita Pawar' },
  { id: 'anil', email: 'anil@firstgear.demo', name: 'Anil Gaikwad' }, { id: 'meera', email: 'meera@firstgear.demo', name: 'Meera Kulkarni' },
];
const DEMO_PW = '12345';
const ADMINS = [{ id: 'officepep', name: 'Office team', kind: 'office', page: 'office.html' }, { id: 'owner', name: 'Owner', kind: 'owner', page: 'owner.html' }];   // demo only
const ADMIN_PW = '1234';
const findInstructor = (v) => { const k = v.trim().toLowerCase(); return INSTRUCTORS.find((i) => i.id === k || i.email === k); };
const loginRules = {
  id: (f) => (role === 'admin' ? (f.elements.id.value.trim() ? '' : 'Enter your username.') : role === 'instructor' ? (f.elements.id.value.trim() ? '' : 'Enter your instructor ID.') : V.idOrPhone(f.elements.id.value)),
  pw: (f) => (f.elements.pw.value ? '' : 'Enter your password.'),
};
liveValidate(loginForm, loginRules);
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = runRules(loginForm, loginRules); if (bad) return focusField(loginForm, bad);
  if (role === 'admin') {
    const who = ADMINS.find((x) => x.id === loginForm.elements.id.value.trim().toLowerCase());
    if (!who) { setErr(loginForm, 'id', 'No admin account found.'); return focusField(loginForm, 'id'); }
    if (loginForm.elements.pw.value !== ADMIN_PW) { setErr(loginForm, 'pw', 'Wrong password. Try again.'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); return focusField(loginForm, 'pw'); }
    return enterApp({ role: 'admin', kind: who.kind, id: who.id, name: who.name }, 'Logged in', who.kind === 'owner' ? 'Welcome, Owner!' : 'Welcome to the Front Office!', who.page);
  }
  if (role === 'instructor') {
    const who = findInstructor(loginForm.elements.id.value);
    if (!who) { setErr(loginForm, 'id', 'No instructor account found. Instructor accounts are created by the school office.'); return focusField(loginForm, 'id'); }
    if (loginForm.elements.pw.value !== DEMO_PW) { setErr(loginForm, 'pw', 'Wrong password. Try again.'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); return focusField(loginForm, 'pw'); }
    return enterApp({ role: 'instructor', id: who.id, name: who.name }, 'Logged in', `Welcome back, ${who.name.split(' ')[0]}!`, 'instructor.html');
  }
  // TODO: call the real login API with { role, id, pw, remember }
  enterApp({ role, name: 'Aarav Deshmukh', signup: false }, 'Logged in', `Welcome back! Signed in as ${role}.`);
});

/* ---------- forgot password ---------- */
const forgotForm = $('forgotForm');
const forgotRules = { id: (f) => V.idOrPhone(f.elements.id.value) };
liveValidate(forgotForm, forgotRules);
forgotForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = runRules(forgotForm, forgotRules); if (bad) return focusField(forgotForm, bad);
  // TODO: call the real "send reset link" API
  done('Check your inbox', 'If an account exists, a reset link is on its way.');
});

/* ---------- signup ---------- */
const su = $('signupForm');
const COURSES = {
  Scooter: ['Two-Wheeler (₹3,500)', 'Refresher (₹700 per lesson)'],
  Car: ['Car Learner (₹7,500)', 'Car + Licence (₹10,500)', 'Refresher (₹700 per lesson)'],
};
const minAge = () => (su.elements.veh.value === 'Car' ? 18 : 16);
const isMinor = () => { const d = su.elements.dob.value; return !!d && !isNaN(new Date(d)) && ageOf(d) < 18; };

function syncSignup() {
  const veh = su.elements.veh.value, sel = su.elements.course, prev = sel.value;
  sel.innerHTML = '<option value="">Choose a course</option>' + COURSES[veh].map((c) => `<option>${c}</option>`).join('');
  if (COURSES[veh].includes(prev)) sel.value = prev;
  $('llBox').hidden = su.elements.ll.value !== 'Yes';
  $('guardianBox').hidden = !isMinor();
  su.elements.dob.max = today().toISOString().slice(0, 10);
  su.elements.lldate.max = today().toISOString().slice(0, 10);
}
su.addEventListener('change', (e) => {
  if (['veh', 'dob', 'll'].includes(e.target.name)) {
    syncSignup();
    if (e.target.name !== 'll' && su.elements.dob.value) runRules(su, signupRules, 'dob');
  }
});

const signupRules = {
  name: (f) => (/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(val(f, 'name')) ? '' : 'Enter your full name (letters only).'),
  dob: (f) => {
    const d = f.elements.dob.value; if (!d || isNaN(new Date(d))) return 'Enter your date of birth.';
    const a = ageOf(d); if (a < 0 || a > 100) return 'Enter a valid date of birth.';
    return a < minAge() ? `Minimum age is ${minAge()} to learn a ${f.elements.veh.value.toLowerCase()}.` : '';
  },
  phone: (f) => V.phone(f.elements.phone.value),
  email: (f) => V.email(f.elements.email.value),
  gname: (f) => (!isMinor() || /^[A-Za-z][A-Za-z .'-]{1,59}$/.test(val(f, 'gname')) ? '' : 'Enter your guardian\'s name.'),
  gphone: (f) => (!isMinor() ? '' : V.phone(f.elements.gphone.value)),
  addr: (f) => (val(f, 'addr').length >= 5 ? '' : 'Enter your address.'),
  city: (f) => (val(f, 'city').length >= 2 ? '' : 'Enter your city.'),
  pin: (f) => (/^\d{6}$/.test(val(f, 'pin')) ? '' : 'Enter a 6-digit PIN code.'),
  course: (f) => (f.elements.course.value ? '' : 'Choose a course.'),
  llno: (f) => (f.elements.ll.value !== 'Yes' || /^[A-Za-z0-9\/\- ]{6,25}$/.test(val(f, 'llno')) ? '' : 'Enter your learner\'s licence number.'),
  lldate: (f) => {
    if (f.elements.ll.value !== 'Yes') return '';
    const v = f.elements.lldate.value; if (!v) return 'Enter the issue date.';
    const d = new Date(v), t = today(); if (d > t) return 'Issue date cannot be in the future.';
    const exp = new Date(d); exp.setMonth(exp.getMonth() + 6);
    return exp < t ? 'This learner\'s licence expired (valid for 6 months).' : '';
  },
  pw: (f) => { const p = f.elements.pw.value; return p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p) ? '' : 'Use 8+ characters with a letter and a number.'; },
  pw2: (f) => (f.elements.pw2.value && f.elements.pw2.value === f.elements.pw.value ? '' : 'Passwords do not match.'),
  terms: (f) => (f.elements.terms.checked ? '' : 'Please accept to continue.'),
};
liveValidate(su, signupRules);
su.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = runRules(su, signupRules); if (bad) return focusField(su, bad);
  // TODO: POST to the signup API. Role is always "learner". Payload = Object.fromEntries(new FormData(su))
  enterApp({ role: 'learner', name: val(su, 'name'), signup: true }, 'Account created', 'Welcome to FirstGear! You are in as a learner.');
});
syncSignup();

/* ---------- open the signup with a vehicle (and course) picked: course cards and instructor profiles ---------- */
function startSignup(veh, course) {
  open(); show('signup'); setRole('learner');
  su.elements.veh.value = veh; syncSignup(); su.elements.course.value = course || COURSES[veh][0];
  setTimeout(() => su.elements.name.focus(), 80);
}
document.querySelectorAll('.course__cta').forEach((b) => b.addEventListener('click', () => startSignup(b.dataset.veh, b.dataset.course)));
addEventListener('fg:signup', (e) => startSignup(e.detail.veh, e.detail.course));

/* ---------- contact form ---------- */
const cf = $('contactForm');
const contactRules = {
  name: (f) => (val(f, 'name').length >= 2 ? '' : 'Enter your name.'),
  id: (f) => V.idOrPhone(f.elements.id.value),
  msg: (f) => (val(f, 'msg').length >= 10 ? '' : 'Write at least a short sentence (10+ characters).'),
};
liveValidate(cf, contactRules);
cf.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = runRules(cf, contactRules); if (bad) return focusField(cf, bad);
  // TODO: POST { name, id, msg } to the contact API
  cf.reset(); $('contactOk').hidden = false; setTimeout(() => { $('contactOk').hidden = true; }, 6000);
});

/* ---------- slide-in on scroll: sections glide in as they enter the screen ---------- */
if (!reduce && 'IntersectionObserver' in window) {
  const items = [];
  const add = (sel, dir, step) => document.querySelectorAll(sel).forEach((el, i) => {
    el.classList.add('sr'); if (dir) el.classList.add(dir); el.style.setProperty('--sd', `${i * step}s`); items.push(el);
  });
  add('.courses h2, .courses .sec__sub', 'sr--l', 0.08);
  add('.course', '', 0.12);
  add('.contact__wrap > div', 'sr--l', 0);
  add('.contact__form', 'sr--r', 0);
  add('.foot', '', 0);
  document.querySelectorAll('.panel').forEach((sec) => sec.querySelectorAll('h2, .sec__sub, .about__text').forEach((el, i) => {
    el.classList.add('sr', 'sr--l'); el.style.setProperty('--sd', `${i * 0.08}s`); items.push(el);
  }));
  add('.about__list', 'sr--r', 0);
  add('.jr__step', '', 0.09);
  add('.bfeat', '', 0);
  document.querySelectorAll('.pgrid, .igrid, .bgrid').forEach((g) => [...g.children].forEach((el, i) => {
    el.classList.add('sr'); el.style.setProperty('--sd', `${i * 0.1}s`); items.push(el);
  }));
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target; io.unobserve(el); el.classList.add('in');
    setTimeout(() => el.classList.remove('sr', 'sr--l', 'sr--r', 'in'), 1100);   // hand back to normal hover styles
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  items.forEach((el) => io.observe(el));
}

/* ---------- scroll-linked slide: hero drifts back + fades while the Courses panel slides up over it ---------- */
if (!reduce) {
  const root = document.documentElement;
  let ticking = false;
  const upd = () => {
    ticking = false;
    const p = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.85)));
    root.style.setProperty('--p', p.toFixed(3));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
}
