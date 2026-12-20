import { sb } from './supabase.js';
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
  resetForms(); setRole('learner'); show('login'); fillRemembered();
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

/* Remembered and still signed in: the Login button becomes "My account" and opens the right area straight away */
(async () => {
  try {
    const me = JSON.parse(localStorage.getItem('fg_session') || 'null'); if (!me || !me.role) return;
    const { data } = await sb.auth.getSession(); if (!data || !data.session) return;
    const page = me.role === 'instructor' ? 'instructor.html' : me.role === 'admin' ? (me.kind === 'owner' ? 'owner.html' : 'office.html') : 'learner.html';
    loginBtn.textContent = 'My account'; loginBtn.setAttribute('aria-haspopup', 'false');
    loginBtn.removeEventListener('click', open);
    loginBtn.addEventListener('click', () => { location.href = page; });
  } catch (e) { /* leave the normal Login button */ }
})();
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
  role = r; seg.dataset.role = r; if ($('loginAlert')) $('loginAlert').hidden = true;
  seg.querySelectorAll('.seg__btn').forEach((b) => {
    const on = b.dataset.role === r; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on));
  });
  const learner = r === 'learner', admin = r === 'admin';
  $('signupBlock').hidden = !learner;       // instructors and admins cannot self-register
  $('instrNote').hidden = r !== 'instructor';
  $('adminNote').hidden = !admin;
  $('toForgot').hidden = false;
  $('qfill').hidden = true;
  $('qfillA').hidden = true;
  document.querySelector('label[for="li-id"]').textContent = 'Email';
  $('li-id').inputMode = 'email';
  $('li-id').placeholder = learner ? 'you@email.com' : admin ? 'Your staff email' : 'Your instructor email';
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

/* ---------- login ---------- */
const loginForm = $('loginForm');
const loginRules = {
  id: (f) => V.email(f.elements.id.value),
  pw: (f) => (f.elements.pw.value ? '' : 'Enter your password.'),
};
liveValidate(loginForm, loginRules);

/* turn "something went wrong" into a sentence a person understands */
const friendly = (err) => {
  const m = (err && err.message || '').toLowerCase();
  if (m.includes('banned') || m.includes('deactivated')) return 'This account has been deactivated. Please contact the school office.';
  if (m.includes('not confirmed')) return 'This email is not confirmed yet. Check your inbox.';
  if (m.includes('invalid login')) return 'Wrong email or password. Try again.';
  if (m.includes('already') && m.includes('registered')) return 'This email already has an account. Log in instead.';
  if (m.includes('database error')) return 'The server could not create your profile. Please tell the school office.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries. Please wait a minute and try again.';
  if (m.includes('password') && m.includes('characters')) return 'Use a longer password (8+ characters).';
  if (m.includes('failed to fetch') || m.includes('network')) return 'No internet connection. Check it and try again.';
  console.error('[FirstGear auth]', err);
  return err && err.message ? `Could not complete this: ${err.message}` : 'Something went wrong. Please try again.';
};
/* red banner on the login card, with an optional action button */
let alertAct = null;
function loginAlert(title, text, act) {
  $('loginAlertTitle').textContent = title; $('loginAlertText').textContent = text || '';
  const b = $('loginAlertAct'); alertAct = act || null; b.hidden = !act; if (act) b.textContent = act.label;
  $('loginAlert').hidden = false;
}
const clearAlert = () => { $('loginAlert').hidden = true; alertAct = null; };
$('loginAlertAct').addEventListener('click', () => { if (alertAct) alertAct.run(); });
loginForm.addEventListener('input', clearAlert);
/* shake with the Web Animations API: a CSS class would replace the card's open animation and leave it invisible */
const shake = () => {
  if (reduce || !card.animate) return;
  card.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 280, easing: 'ease-in-out' });
};
function setBusy(form, on) { const b = form.querySelector('button[type=submit]'); if (b) { b.disabled = on; b.classList.toggle('is-busy', on); } }

/* ---------- Remember me ----------
 * Ticked: Supabase keeps the login session on this device (it refreshes the token itself), so a refresh or a later visit
 * stays signed in. We also keep the email and the tab (Learner / Instructor / Admin) to pre-fill the form after a log out.
 * Not ticked: the session ends once the browser has been closed for a while (see supabase.js).
 * Passwords and tokens are never saved by our code: the browser's own autofill handles the password. */
const REM = 'fg_remember_v1';
function rememberLogin(email) {
  try {
    if ($('loginForm').elements.remember.checked) localStorage.setItem(REM, JSON.stringify({ email, role }));
    else localStorage.removeItem(REM);
  } catch (e) { /* private mode: logging in still works */ }
}
function fillRemembered() {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(REM)); } catch (e) { /* ignore */ }
  if (!saved || !saved.email) return;
  setRole(saved.role || 'learner');
  $('loginForm').elements.id.value = saved.email; $('loginForm').elements.remember.checked = true;
  focusField(loginForm, 'pw');
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = runRules(loginForm, loginRules); if (bad) return focusField(loginForm, bad);
  setBusy(loginForm, true);
  try {
    const { data, error } = await sb.auth.signInWithPassword({ email: val(loginForm, 'id').toLowerCase(), password: loginForm.elements.pw.value });
    if (error && /not confirmed/i.test(error.message || '')) {
      setErr(loginForm, 'id', 'This email is not confirmed yet.');
      loginAlert('Email not confirmed', 'Open the confirmation email we sent you and click the link, then log in again.');
      shake(); return focusField(loginForm, 'id');
    }
    if (error) {
      const em = val(loginForm, 'id').toLowerCase();
      const { data: exists, error: re } = await sb.rpc('email_exists', { p_email: em });
      if (!re && exists === false) {
        setErr(loginForm, 'id', 'No account found with this email.');
        if (role === 'learner') loginAlert('No account found', 'There is no learner account for this email. New here? Create one in a minute.', { label: 'Create account', run: () => { su.elements.email.value = em; flipTo('signup'); } });
        else loginAlert('No account found', role === 'admin' ? 'Admin accounts are created by the school. Check your email address.' : 'Instructor accounts are created by the school office. Check your email address.');
        shake(); return focusField(loginForm, 'id');
      }
      loginAlert('Wrong password', 'The email is right but the password is not. Try again or reset it.', { label: 'Reset password', run: () => { forgotForm.elements.id.value = em; flipTo('forgot'); } });
      setErr(loginForm, 'pw', friendly(error)); shake(); return focusField(loginForm, 'pw');
    }
    const { data: prof, error: pe } = await sb.from('profiles').select('role,name,ref_id').eq('id', data.user.id).maybeSingle();
    if (pe || !prof) {
      console.error('[FirstGear auth] profile lookup', pe, prof);
      await sb.auth.signOut({ scope: 'local' });
      setErr(loginForm, 'id', pe ? `Could not read your profile: ${pe.message}` : 'This account has no profile yet. Please contact the school.');
      return focusField(loginForm, 'id');
    }
    const tab = role === 'admin' ? ['office', 'owner'] : [role];
    if (!tab.includes(prof.role)) {
      await sb.auth.signOut({ scope: 'local' });
      const label = { learner: 'Learner', instructor: 'Instructor', office: 'Admin', owner: 'Admin' }[prof.role];
      setErr(loginForm, 'id', `This is a ${label} account. Use the ${label} tab.`); shake(); return focusField(loginForm, 'id');
    }
    try { localStorage.setItem('fg_keep', loginForm.elements.remember.checked ? '1' : '0'); localStorage.setItem('fg_alive', String(Date.now())); } catch (e) { /* private mode */ }
    rememberLogin(val(loginForm, 'id').toLowerCase());
    const first = (prof.name || '').split(' ')[0] || 'there';
    if (prof.role === 'office' || prof.role === 'owner') {
      return enterApp({ role: 'admin', kind: prof.role, id: prof.ref_id || prof.role, name: prof.name }, 'Logged in', prof.role === 'owner' ? 'Welcome, Owner!' : 'Welcome to the Front Office!', prof.role === 'owner' ? 'owner.html' : 'office.html');
    }
    if (prof.role === 'instructor') return enterApp({ role: 'instructor', id: prof.ref_id, name: prof.name }, 'Logged in', `Welcome back, ${first}!`, 'instructor.html');
    return enterApp({ role: 'learner', id: prof.ref_id, name: prof.name, signup: false }, 'Logged in', `Welcome back, ${first}!`);
  } catch (err) { setErr(loginForm, 'pw', friendly(err)); shake(); } finally { setBusy(loginForm, false); }
});

/* ---------- forgot password ---------- */
const forgotForm = $('forgotForm');
const forgotRules = { id: (f) => V.email(f.elements.id.value) };
liveValidate(forgotForm, forgotRules);
forgotForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = runRules(forgotForm, forgotRules); if (bad) return focusField(forgotForm, bad);
  setBusy(forgotForm, true);
  try { await sb.auth.resetPasswordForEmail(val(forgotForm, 'id').toLowerCase(), { redirectTo: location.origin + '/index.html' }); } catch (err) { /* same message either way, so nobody can probe which emails exist */ }
  setBusy(forgotForm, false);
  done('Check your inbox', 'If an account exists, a reset link is on its way.');
});

/* ---------- signup ---------- */
const su = $('signupForm');
/* the option VALUE is the course id in the database (courses table); the fee and the number of lessons are read from there at signup, never from the browser */
const COURSES = {
  Scooter: [['two', 'Two-Wheeler (₹4,500)'], ['refresh', 'Refresher (₹3,000 for 6 lessons)']],
  Car: [['carlearn', 'Car Learner (₹7,500)'], ['carlic', 'Car + Licence (₹10,500)'], ['refresh', 'Refresher (₹3,000 for 6 lessons)']],
};
const minAge = () => (su.elements.veh.value === 'Car' ? 18 : 16);
const isMinor = () => { const d = su.elements.dob.value; return !!d && !isNaN(new Date(d)) && ageOf(d) < 18; };

function syncSignup() {
  const veh = su.elements.veh.value, sel = su.elements.course, prev = sel.value;
  sel.innerHTML = '<option value="">Choose a course</option>' + COURSES[veh].map(([id, label]) => `<option value="${id}">${label}</option>`).join('');
  if (COURSES[veh].some(([id]) => id === prev)) sel.value = prev;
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
su.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = runRules(su, signupRules); if (bad) return focusField(su, bad);
  setBusy(su, true);
  try {
    const f = (n) => (su.elements[n] ? val(su, n) : '');
    const { data, error } = await sb.auth.signUp({
      email: f('email').toLowerCase(), password: su.elements.pw.value,
      options: { data: { name: f('name'), phone: f('phone'), dob: f('dob'), vehicle: f('veh'), course: f('course'), address: `${f('addr')}, ${f('city')} ${f('pin')}`, ll_no: f('llno'), guardian: f('gname'), guardian_phone: f('gphone') } },
    });
    if (error) { setErr(su, 'email', friendly(error)); shake(); return focusField(su, 'email'); }
    if (data.user && data.user.identities && data.user.identities.length === 0) { setErr(su, 'email', 'This email already has an account. Log in instead.'); shake(); return focusField(su, 'email'); }
    if (!data.session) return done('Check your email', 'We sent a confirmation link. Open it, then log in.');
    const { data: prof } = await sb.from('profiles').select('name,ref_id').eq('id', data.user.id).maybeSingle();
    enterApp({ role: 'learner', id: prof && prof.ref_id, name: (prof && prof.name) || f('name'), signup: true }, 'Account created', 'Welcome to FirstGear! You are in as a learner.');
  } catch (err) { setErr(su, 'email', friendly(err)); shake(); } finally { setBusy(su, false); }
});
syncSignup();

/* ---------- open the signup with a vehicle (and course) picked: course cards and instructor profiles ---------- */
function startSignup(veh, course) {
  open(); show('signup'); setRole('learner');
  su.elements.veh.value = veh; syncSignup(); su.elements.course.value = course || COURSES[veh][0][0];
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
cf.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = runRules(cf, contactRules); if (bad) return focusField(cf, bad);
  const contact = val(cf, 'id'), isMail = contact.includes('@');
  setBusy(cf, true);
  const { error } = await sb.from('enquiries').insert({
    name: val(cf, 'name'), phone: isMail ? '' : contact,
    notes: (isMail ? `Email: ${contact}. ` : '') + val(cf, 'msg'), source: 'website', col: 'new',
  });
  setBusy(cf, false);
  if (error) { console.warn('contact insert', error); setErr(cf, 'msg', 'Could not send right now. Please try again.'); return; }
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

/* an instructor the school deactivated is signed out by the instructor screen: tell them why */
try {
  if (localStorage.getItem('fg_deactivated')) {
    localStorage.removeItem('fg_deactivated');
    const n = document.createElement('div'); n.setAttribute('role', 'alert');
    n.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:99999;max-width:min(92vw,460px);padding:12px 16px;border-radius:12px;background:#2a1216;border:1px solid #ff6b7a;color:#ffd3d8;font:500 14px/1.4 system-ui,sans-serif;cursor:pointer';
    n.textContent = 'Your instructor account has been deactivated. Please contact the school office.';
    n.addEventListener('click', () => n.remove()); document.body.append(n); setTimeout(() => n.remove(), 12000);
  }
} catch (e) { /* private mode */ }
