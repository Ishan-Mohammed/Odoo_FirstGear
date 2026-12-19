/* Small shared UI helpers: icons, toast, sheet, count-up, ring, confetti, tilt. */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const P = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
export const ic = {
  home: P('<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>'),
  book: P('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  progress: P('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'),
  journey: P('<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h7a3 3 0 000-6H9a3 3 0 010-6h7"/>'),
  bills: P('<path d="M6 4h12M6 9h12M9 4c5 0 6 5 0 5l7 11"/>'),
  practice: P('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h9"/>'),
  docs: P('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  profile: P('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'),
  more: P('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
  bell: P('<path d="M6 9a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 004 0"/>'),
  lock: P('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
  check: P('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  x: P('<path d="M6 6l12 12M18 6L6 18"/>'),
  car: P('<path d="M3 13l2-6h14l2 6v5H3z"/><path d="M3 13h18"/><circle cx="7.5" cy="17.5" r="1.4"/><circle cx="16.5" cy="17.5" r="1.4"/>'),
  clock: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  pin: P('<path d="M12 21s7-6 7-11a7 7 0 00-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
  star: P('<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>'),
  upload: P('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'),
  warn: P('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'),
  info: P('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  flag: P('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  trophy: P('<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 13v4M8 20h8M10 17h4"/>'),
  logout: P('<path d="M9 4H5a1 1 0 00-1 1v14a1 1 0 001 1h4M16 8l4 4-4 4M20 12H9"/>'),
  gear: P('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
  retry: P('<path d="M4 4v6h6M20 20v-6h-6"/><path d="M20 10A8 8 0 006 6.3L4 10M4 14a8 8 0 0014 3.7l2-3.7"/>'),
  woman: P('<circle cx="12" cy="7" r="4"/><path d="M12 11v10M8 17h8"/>'),
  download: P('<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>'),
};
export const carSvg = '<svg viewBox="0 0 40 24" aria-hidden="true"><path d="M3 17l3-8c.5-1.3 1.7-2 3-2h14c1.2 0 2.3.6 3 1.6L30 12h4c1.7 0 3 1.3 3 3v2H3z" fill="currentColor"/><circle cx="12" cy="18" r="3.2" fill="#07070a" stroke="currentColor" stroke-width="1.6"/><circle cx="29" cy="18" r="3.2" fill="#07070a" stroke="currentColor" stroke-width="1.6"/></svg>';

/* ---------- toast ---------- */
let toastBox;
export function toast(msg, kind = 'ok') {
  if (!toastBox) { toastBox = document.createElement('div'); toastBox.className = 'toasts'; toastBox.setAttribute('role', 'status'); toastBox.setAttribute('aria-live', 'polite'); document.body.append(toastBox); }
  const t = document.createElement('div'); t.className = `toast toast--${kind}`;
  t.innerHTML = `${kind === 'ok' ? ic.check : kind === 'warn' ? ic.warn : kind === 'bad' ? ic.x : ic.info}<span>${esc(msg)}</span>`;
  toastBox.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, 3200);
}

/* ---------- bottom sheet (centred modal on desktop) ---------- */
export function sheet({ title, html, mount, cls = '', label }) {
  const wrap = document.createElement('div'); wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(label || title || 'Dialog')}" tabindex="-1">
    <div class="sheet__grab" aria-hidden="true"></div>
    ${title ? `<div class="sheet__head"><h2>${esc(title)}</h2><button class="icon-btn" data-x aria-label="Close">${ic.x}</button></div>` : ''}
    <div class="sheet__body">${html}</div></div>`;
  const prev = document.activeElement;
  document.body.append(wrap); document.body.classList.add('no-scroll');
  const el = wrap.firstElementChild;
  requestAnimationFrame(() => wrap.classList.add('is-in'));
  let closed = false;
  const close = () => {
    if (closed) return; closed = true; wrap.classList.remove('is-in'); document.body.classList.remove('no-scroll');
    removeEventListener('keydown', key); setTimeout(() => wrap.remove(), reduce ? 0 : 280); prev && prev.focus && prev.focus();
  };
  const key = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    if (e.key === 'Tab') {
      const f = $$('button, input, select, textarea, [href], [tabindex]:not([tabindex="-1"])', el).filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  };
  addEventListener('keydown', key);
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-x]')) close(); });
  setTimeout(() => { (el.querySelector('[data-autofocus]') || el.querySelector('.sheet__head .icon-btn') || el).focus({ preventScroll: true }); }, 60);
  mount && mount(el, close);
  return { el, close };
}

/* ---------- numbers, rings, bars ---------- */
export function countUp(el, to, { ms = 450, fmt = (n) => String(n) } = {}) {
  if (reduce) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
export const ring = ({ pct, size = 120, stroke = 10, center = '', sub = '', color = 'var(--accent)', id = '' }) => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<div class="ring" style="width:${size}px;height:${size}px" ${id ? `id="${id}"` : ''}>
    <svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${stroke}"/>
    <circle class="ring__v" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-c="${c}" data-pct="${pct}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>
    <div class="ring__t">${center}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
};
/* run after a screen is in the DOM: fills rings and bars, counts up numbers */
export function animate(root, instant = false) {
  if (instant) {
    $$('.ring__v', root).forEach((c) => { c.style.strokeDashoffset = +c.dataset.c * (1 - +c.dataset.pct / 100); });
    $$('[data-w]', root).forEach((b) => { b.style.width = b.dataset.w + '%'; });
    $$('[data-count]', root).forEach((n) => { const v = +n.dataset.count; n.textContent = n.dataset.fmt === 'inr' ? 'Rs ' + v.toLocaleString('en-IN') : String(v); });
    return;
  }
  $$('.ring__v', root).forEach((c) => { const off = +c.dataset.c * (1 - +c.dataset.pct / 100); if (reduce) c.style.strokeDashoffset = off; else requestAnimationFrame(() => { c.style.transition = 'stroke-dashoffset .45s ease-out'; c.style.strokeDashoffset = off; }); });
  $$('[data-w]', root).forEach((b, i) => { b.style.width = '0'; setTimeout(() => { b.style.transition = reduce ? 'none' : 'width .4s ease-out'; b.style.width = b.dataset.w + '%'; }, reduce ? 0 : 60 * i + 40); });
  $$('[data-count]', root).forEach((n) => countUp(n, +n.dataset.count, { fmt: n.dataset.fmt === 'inr' ? (v) => 'Rs ' + v.toLocaleString('en-IN') : undefined }));
}

/* ---------- confetti (1.5s) ---------- */
export function confetti(host) {
  if (reduce) return;
  const cols = ['#ff5a1f', '#ffb020', '#3ddc84', '#5ab0ff', '#ff5c5c', '#f5f5f0'];
  const box = document.createElement('div'); box.className = 'confetti'; host.append(box);
  for (let i = 0; i < 46; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};--dx:${(Math.random() - 0.5) * 160}px;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.25}s;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px`;
    box.append(p);
  }
  setTimeout(() => box.remove(), 1900);
}

/* ---------- desktop card tilt (max 5deg) ---------- */
export function tilt(root) {
  if (reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches || innerWidth < 1024) return;
  $$('.tilt', root).forEach((c) => {
    c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = `perspective(800px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg)`; });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });
}

export const skeleton = (n = 3) => `<div class="skel-wrap" aria-hidden="true">${'<div class="skel"></div>'.repeat(n)}</div>`;
export const stateBox = (kind, title, text, btn) => `<div class="statebox statebox--${kind}">${kind === 'error' ? ic.warn : ic.info}<h3>${esc(title)}</h3><p>${esc(text)}</p>${btn ? `<button class="btn btn--ghost" data-retry>${ic.retry} ${esc(btn)}</button>` : ''}</div>`;
export const stars = (n, max = 5) => `<span class="stars" aria-label="${n} out of ${max} stars">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}">${ic.star}</i>`).join('')}</span>`;
export const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
