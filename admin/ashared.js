/* Shared pieces for the office and owner screens: icons, badges, tables, drawer, charts, router. */
import { ic, esc, sheet, toast, initials, stateBox, skeleton, animate, tilt, reduce, $, $$, carSvg, stars } from '../learner/ui.js';
import * as AR from './arules.js';
export { ic, esc, sheet, toast, initials, stateBox, skeleton, animate, tilt, reduce, $, $$, carSvg, stars };

const P = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
Object.assign(ic, {
  search: P('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'), plus: P('<path d="M12 5v14M5 12h14"/>'),
  rupee: P('<path d="M7 5h10M7 9h10M7 5c6 0 6 8 0 8H7l7 7"/>'), receipt: P('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
  chat: P('<path d="M4 5h16v11H9l-5 4z"/>'), wa: P('<path d="M4 20l1.4-4.2A8 8 0 1 1 8.3 19z"/><path d="M9 9c0 3 3 6 6 6l1-2-2-1-1 .8c-.8-.4-1.6-1.2-2-2l.8-1-1-2z"/>'),
  walk: P('<circle cx="13" cy="4.5" r="1.8"/><path d="M12 8l-2 5 3 2 1 5M10 13l-3 2M13 10l3 2 2-1"/>'), call: P('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  phone: P('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'), calendar: P('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>'),
  share: P('<circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.2 11l6.6-4M8.2 13l6.6 4"/>'), link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  copy: P('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'), pdf: P('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 14h6M9 17h4"/>'),
  users: P('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.5-4 3-6 6-6s5.5 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .6 3.4 2.5 3.8 6"/>'),
  wrench: P('<path d="M14 6a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9a4 4 0 0 0-2-2z"/>'), bolt: P('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'),
  trend: P('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'), mail: P('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
  grid: P('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
  fuel: P('<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M15 9h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3"/><path d="M7 8h6"/>'),
  back: P('<path d="M15 5l-7 7 7 7"/>'), next: P('<path d="M9 5l7 7-7 7"/>'), note: P('<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>'),
  swap: P('<path d="M7 7h12l-3-3M17 17H5l3 3"/>'), eye: P('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'), card: P('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>'),
  scooter: P('<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h5l3-9h3M14 8h-3"/>'), dots: P('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'),
  office: P('<path d="M4 21V6l8-3 8 3v15M9 21v-5h6v5M8 9h2M14 9h2M8 13h2M14 13h2"/>'), gauge: P('<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-6"/>'), shield: P('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'),
});
export const SRC_ICON = { call: 'call', 'walk-in': 'walk', whatsapp: 'wa', website: 'chat' };
export const SRC_LABEL = { call: 'Call', 'walk-in': 'Walk-in', whatsapp: 'WhatsApp', website: 'Website' };

export const bdg = (text, kind = 'info', icon = 'info') => `<span class="badge badge--${kind}">${ic[icon] || ''}${esc(text)}</span>`;
export const av = (name, cls = '') => `<span class="av ${cls}" aria-hidden="true">${esc(initials(name))}</span>`;
export const inr = AR.inr;
export const statusBadge = (k) => ({ ok: bdg('OK', 'ok', 'check'), off: bdg('Off road', 'bad', 'car'), service: bdg('In service', 'warn', 'wrench') }[k] || bdg(k, 'info'));
export const readyBadge = (r) => { const [k, t] = AR.readyChip(r); return bdg(t, k, k === 'ok' ? 'check' : k === 'warn' ? 'info' : 'x'); };
export const licBadge = (issue) => { const b = AR.licenceBadge(issue); return b ? bdg(b.text, b.kind, 'warn') : ''; };

/* generic table. cols: [{h, f(row) -> html, c: class}] */
export const table = (cols, rows, { cls = '', empty = 'Nothing here yet.', attr = (r) => '' } = {}) => rows.length
  ? `<div class="tbl-wrap"><table class="tbl ${cls}"><thead><tr>${cols.map((c) => `<th class="${c.c || ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr class="rise" ${attr(r)}>${cols.map((c) => `<td class="${c.c || ''}" data-l="${esc(c.h)}">${c.f(r, i)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : stateBox('empty', 'Nothing here', empty);

export const kpi = ({ label, value, count, fmt, sub = '', kind = '', icon = '' }) => `<div class="kpi tilt rise ${kind ? 'kpi--' + kind : ''}"><span class="kpi__l">${icon ? ic[icon] : ''}${esc(label)}</span>
  <b class="kpi__v" ${count != null ? `data-count="${count}" ${fmt ? `data-fmt="${fmt}"` : ''}` : ''}>${count != null ? (fmt === 'inr' ? inr(count) : count) : value}</b>${sub ? `<small class="kpi__s">${sub}</small>` : ''}</div>`;

export const tabs = (items, cur, attr = 'data-tab') => `<div class="tabsx" role="tablist">${items.map(([k, l, n]) => `<button class="tabsx__b${k === cur ? ' is-on' : ''}" role="tab" aria-selected="${k === cur}" ${attr}="${k}">${esc(l)}${n != null ? `<i>${n}</i>` : ''}</button>`).join('')}</div>`;
export const field = (label, input, hint = '') => `<label class="field"><span>${esc(label)}</span>${input}${hint ? `<small class="muted">${esc(hint)}</small>` : ''}</label>`;
export const seg = (name, opts, cur) => `<div class="segx" role="radiogroup" data-seg="${name}">${opts.map(([k, l]) => `<button type="button" role="radio" aria-checked="${k === cur}" class="${k === cur ? 'is-on' : ''}" data-v="${k}">${esc(l)}</button>`).join('')}</div>`;
export const bindSeg = (root, name, on) => $$(`[data-seg="${name}"]`, root).forEach((g) => g.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', g).forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', String(x === b)); }); on(b.dataset.v); }));
export const segVal = (root, name) => { const b = $(`[data-seg="${name}"] .is-on`, root); return b ? b.dataset.v : null; };

/* right drawer on tablet and desktop, bottom sheet on a phone */
export const drawer = (o) => sheet({ ...o, cls: 'sheet--drawer ' + (o.cls || '') });
export const confirmBox = ({ title, text, ok = 'Confirm', danger = false, onOk }) => { const s = sheet({ title, html: `<p>${esc(text)}</p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" id="cfOk">${esc(ok)}</button></div>` }); $('#cfOk', s.el).addEventListener('click', () => { s.close(); onOk(); }); return s; };

/* ---------- charts (SVG, drawn with CSS animation, text always readable) ---------- */
export const PAL = ['#ff5a1f', '#ffb020', '#5ab0ff', '#3ddc84', '#c792ea', '#ff8fab'];
export const hbars = (items, { fmt = (v) => v, max, unit = '' } = {}) => { const m = max || Math.max(1, ...items.map((i) => i[1])); return `<ul class="hbars">${items.map(([n, v], i) => `<li><span class="hbars__n">${esc(n)}</span><span class="hbars__t"><i class="draw" style="--w:${(v / m) * 100}%;--d:${i * 40}ms;background:${PAL[i % PAL.length]}"></i></span><b>${fmt(v)}${unit}</b></li>`).join('')}</ul>`; };
export function donut(items, { center = '', sub = '', fmt = inr } = {}) {
  const total = items.reduce((s, i) => s + i[1], 0) || 1, r = 52, c = 2 * Math.PI * r; let off = 0;
  const seg = items.map(([n, v], i) => { const len = (v / total) * c; const el = `<circle class="donut__s draw-d" cx="70" cy="70" r="${r}" fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="20" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)" style="--len:${len};--c:${c}"/>`; off += len; return el; }).join('');
  return `<div class="donut"><svg viewBox="0 0 140 140" role="img" aria-label="${esc(items.map(([n, v]) => `${n} ${fmt(v)}`).join(', '))}"><circle cx="70" cy="70" r="${r}" fill="none" stroke="var(--s2)" stroke-width="20"/>${seg}</svg><div class="donut__c"><b>${center}</b><small>${esc(sub)}</small></div></div>
  <ul class="legend">${items.map(([n, v], i) => `<li><i style="background:${PAL[i % PAL.length]}"></i>${esc(n)}<b>${fmt(v)}</b><small>${Math.round((v / total) * 100)}%</small></li>`).join('')}</ul>`;
}
export function lineChart(pts, { suffix = '%', min = 55, max = 80 } = {}) {
  const W = 420, H = 190, px = 34, py = 26, x = (i) => px + (i * (W - px - 14)) / (pts.length - 1), y = (v) => H - py - ((v - min) / (max - min)) * (H - py - 22);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[1]).toFixed(1)}`).join(' ');
  const grid = [min, (min + max) / 2, max].map((g) => `<line x1="${px}" x2="${W - 8}" y1="${y(g)}" y2="${y(g)}" stroke="var(--line)"/><text x="${px - 6}" y="${y(g) + 4}" text-anchor="end">${Math.round(g)}${suffix}</text>`).join('');
  return `<svg class="line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(pts.map((p) => `${p[0]} ${p[1]}${suffix}`).join(', '))}">${grid}<path class="draw-l" d="${d}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
  ${pts.map((p, i) => `<circle class="dot-p" style="--d:${i * 40}ms" cx="${x(i)}" cy="${y(p[1])}" r="4.5" fill="var(--bg)" stroke="var(--accent)" stroke-width="2.5"/><text x="${x(i)}" y="${y(p[1]) - 11}" text-anchor="middle" class="lv">${p[1]}${suffix}</text><text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(p[0])}</text>`).join('')}</svg>`;
}
export const funnel = (items) => { const m = items[0][1]; return `<ul class="funnel">${items.map(([n, v], i) => `<li><span>${esc(n)}</span><i class="draw" style="--w:${Math.max(6, (v / m) * 100)}%;--d:${i * 90}ms;background:${PAL[i % PAL.length]}"><b>${v}</b></i><small>${i ? Math.round((v / items[i - 1][1]) * 100) + '% of ' + items[i - 1][0].toLowerCase() : 'start'}</small></li>`).join('')}</ul>`; };
export const vbars = (items, { fmt = (v) => v, hl } = {}) => { const m = Math.max(1, ...items.map((i) => i[1])); return `<div class="vbars">${items.map(([n, v], i) => `<div class="vbars__c"><span class="vbars__v">${fmt(v)}</span><div class="vbars__b"><i class="draw-v" style="--h:${(v / m) * 100}%;--d:${i * 40}ms;${hl === n ? 'background:var(--danger)' : ''}"></i></div><span class="vbars__n">${esc(n)}</span></div>`).join('')}</div>`; };
export const gauge = (pct, label = 'First-time pass rate') => { const a = -90 + (Math.min(100, pct) / 100) * 180; return `<div class="gauge"><svg viewBox="0 0 200 118" role="img" aria-label="${esc(label)} ${pct}%"><path d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="var(--s2)" stroke-width="16" stroke-linecap="round"/><path class="gauge__arc" d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="var(--accent)" stroke-width="16" stroke-linecap="round" pathLength="100" stroke-dasharray="${pct} 100"/><g class="gauge__needle" style="--a:${a}deg"><path d="M100 100L100 38" stroke="var(--fg)" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="100" r="7" fill="var(--fg)"/></g></svg><div class="gauge__t"><b>${pct}%</b><small>${esc(label)}</small></div></div>`; };

/* ---------- hash router shared by both apps ---------- */
export function startRouter({ view, resolve, onShow, suffix, seen, arrive, onFirst }) {
  let cleanup = null, token = 0;
  async function show(opts = {}) {
    const my = ++token;
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
    const r = resolve(parts); if (!r) return;
    if (r.redirect) { location.replace(r.redirect); return; }
    const { scr, key, params, nav } = r;
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    onShow({ key, nav, title: scr.title }); document.title = `${scr.title} · ${suffix}`;
    const sk = key + (params.length ? '/x' : '');
    const first = !seen.has(sk) && !opts.keep && !(arrive && !opts.later && key === r.landing);
    if (first) { view.innerHTML = skeleton(3); await new Promise((res) => setTimeout(res, reduce ? 0 : 500)); }
    if (my !== token) return;
    seen.add(sk); sessionStorage.setItem('fg_aseen', JSON.stringify([...seen]));
    let out;
    try { out = await scr.render(params); }
    catch (e) { view.innerHTML = stateBox('error', 'Something went wrong', 'We could not load this screen. Check your connection and try again.', 'Retry'); $('[data-retry]', view).addEventListener('click', () => show()); return; }
    if (my !== token) return;
    const page = document.createElement('div'); page.className = 'page' + (opts.keep ? ' still' : '');
    page.innerHTML = out.html;
    $$('.rise', page).forEach((c, i) => c.style.setProperty('--i', Math.min(i, 14)));
    view.replaceChildren(page);
    if (!opts.keep && !reduce) page.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: 'ease-out' });
    animate(page, !!opts.noAnim); tilt(page);
    const refresh = (o = {}) => show({ keep: true, ...o });
    const ret = out.mount && out.mount(page, { refresh, go: (h) => { location.hash = '#/' + h; } });
    if (typeof ret === 'function') cleanup = ret;
    if (!opts.keep) scrollTo(0, 0);
    onFirst && onFirst();
    requestAnimationFrame(() => page.classList.add('in'));
  }
  addEventListener('hashchange', () => show());
  return { show };
}
export const lessonStatusBadge = (l) => (l.status === 'late' ? bdg(AR.lateBadge, 'bad', 'warn') : l.status === 'refunded' ? bdg('Refunded · override', 'info', 'check') : l.status === 'done' ? bdg('Done', 'ok', 'check') : l.carWait || l.coverWait ? bdg('Waiting', 'warn', 'clock') : bdg('Upcoming', 'info', 'clock'));
export const iname = (id) => ({ ramesh: 'Ramesh Jadhav', sunita: 'Sunita Pawar', anil: 'Anil Gaikwad', meera: 'Meera Kulkarni' }[id] || id);
export const csv = (name, rows) => { const text = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; document.body.append(a); a.click(); a.remove(); };
