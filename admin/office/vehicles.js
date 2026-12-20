/* Vehicles: fleet cards (Cars and Scooters), detail drawer, Mark breakdown (rule 7), fines with driver names (rule 8). */
import * as A from '../aapi.js';
import * as AR from '../arules.js';
import * as R from '../../instructor/irules.js';
import * as LR from '../../learner/rules.js';
import * as SYNC from '../../sync.js';
import { ic, esc, $, $$, toast, bdg, drawer, sheet, field, seg, bindSeg, segVal, tabs, statusBadge, stateBox, reduce, confirmBox } from '../ashared.js';

let banner = null;   // survives a refresh so the red then green banner is not lost
const dateOf = (d) => (d ? LR.fmtDate(d) : '—');
const soon = (d) => d && LR.diffDays(d, '2026-12-20') < 30;
const lastFuel = (c) => (c.fuel[0] ? `${LR.fmtDay(c.fuel[0][0])} · Rs ${c.fuel[0][1].toLocaleString('en-IN')}` : 'No entries');

const unused = (c) => c.active === false;      // removed from use by the school; its history stays
const card = (c) => `<button class="vcard rise${c.status === 'off' || unused(c) ? ' is-off' : ''}" data-car="${c.id}" aria-label="${esc(c.name)}, ${unused(c) ? 'not in use' : c.status === 'off' ? 'off road' : 'on the road'}"><div class="vcard__h"><b>${esc(c.name)}</b><span class="flip" data-s="${c.status}">${unused(c) ? bdg('Not in use', 'info', 'x') : statusBadge(c.status)}</span></div><small class="muted">${esc(c.model)} · ${esc(c.plate)}</small>
  <dl><dt>Next service</dt><dd class="${soon(c.service) && c.alert.includes('service') ? 'warnc' : ''}">${dateOf(c.service)}</dd><dt>Insurance</dt><dd class="${soon(c.insurance) ? 'warnc' : ''}">${dateOf(c.insurance)}</dd>${c.kind === 'car' ? `<dt>Pollution</dt><dd class="${soon(c.puc) ? 'warnc' : ''}">${dateOf(c.puc)}</dd>` : ''}<dt>Last fuel</dt><dd>${esc(lastFuel(c))}</dd></dl>
  ${c.alert ? bdg(c.alert, 'warn', 'warn') : ''}${c.status === 'off' && c.problem ? bdg(c.problem, 'bad', 'car') : ''}</button>`;

export default {
  title: 'Vehicles',
  async render() {
    const fl = A.fleet(); const tab = sessionStorage.getItem('fg_vtab') || 'car';
    const byUse = (a, b) => unused(a) - unused(b);        // vehicles in use first
    const cars = fl.filter((c) => c.kind === 'car').sort(byUse), sc = fl.filter((c) => c.kind === 'scooter').sort(byUse);
    const nIn = (l) => l.filter((c) => !unused(c)).length;
    return {
      html: `<div class="head rise"><div><h1 class="h1">Vehicles</h1><p class="muted">${nIn(cars)} cars and ${nIn(sc)} scooters in use${fl.some(unused) ? `, ${fl.filter(unused).length} not in use` : ''}. Tap a card for papers, logs, fines and edits.</p></div><button class="btn btn--primary" id="addV">${ic.plus || ''} Add vehicle</button></div>
      <div id="bkWrap">${banner ? bannerHtml(banner) : ''}</div>
      ${tabs([['car', 'Cars', nIn(cars)], ['scooter', 'Scooters', nIn(sc)]], tab, 'data-vtab')}<div class="vgrid" id="vgrid">${(tab === 'car' ? cars : sc).map(card).join('')}</div>`,
      mount(el, ctx) {
        let cur = tab;
        $('#addV', el).addEventListener('click', () => openVehicleForm({ done: () => setTimeout(() => ctx.refresh({ noAnim: true }), 250) }));
        $$('[data-vtab]', el).forEach((b) => b.addEventListener('click', () => { cur = b.dataset.vtab; sessionStorage.setItem('fg_vtab', cur); ctx.refresh({ noAnim: true }); }));
        const close = $('#bkX', el); close && close.addEventListener('click', () => { banner = null; ctx.refresh({ noAnim: true }); });
        $('#vgrid', el).addEventListener('click', (e) => { const c = e.target.closest('[data-car]'); if (c) openCar(c.dataset.car, ctx); });
      },
    };
  },
};
const bannerHtml = (b) => `<div class="banner banner--${b.phase === 'red' ? 'bad' : 'ok'} ${b.fresh ? 'slidein' : ''}" id="bk" role="alert">${ic[b.phase === 'red' ? 'car' : 'check']}<span id="bkT">${esc(b.phase === 'red' ? b.red : b.green)}</span>${b.phase === 'green' && b.wait ? `<span class="badge badge--warn" id="bkW">${ic.warn}${esc(b.wait)}</span>` : ''}<button class="icon-btn" id="bkX" aria-label="Dismiss">${ic.x}</button></div>`;

function openCar(id, ctx) {
  const c = A.fleet().find((x) => x.id === id), fines = c.fines;
  const s = drawer({ title: c.name, html: `<p class="muted small">${esc(c.model)} · ${esc(c.plate)} ${statusBadge(c.status)}</p>
    <h4 class="h3">Papers</h4><dl class="dl"><dt>Insurance</dt><dd>${dateOf(c.insurance)}</dd>${c.kind === 'car' ? `<dt>Pollution certificate</dt><dd>${dateOf(c.puc)}</dd>` : ''}<dt>Next service</dt><dd>${dateOf(c.service)}</dd></dl>
    ${c.kind === 'car' ? `<h4 class="h3">Today's driver</h4><p>${c.driver ? esc(R.checkinLine(c.driver.name, c.driver.time)) : 'Nobody has checked in to this car today.'}</p>` : ''}
    <h4 class="h3">Fuel log</h4><ul class="hist">${c.fuel.slice(0, 4).map((x) => `<li><b>${esc(LR.fmtDay(x[0]))}</b><span>Rs ${x[1].toLocaleString('en-IN')}</span></li>`).join('') || '<li class="muted">No entries</li>'}</ul>
    <form class="inl" id="fFuel"><input name="amt" inputmode="numeric" placeholder="Amount in Rs" aria-label="Fuel amount"><button class="btn btn--ghost btn--sm" type="submit">${ic.fuel} Add fuel</button></form>
    <h4 class="h3">Service log</h4><ul class="hist">${c.svc.slice(0, 4).map((x) => `<li><b>${esc(LR.fmtDay(x[0]))}</b><span>${esc(x[1])}</span><span>${x[2] ? 'Rs ' + x[2].toLocaleString('en-IN') : ''}</span></li>`).join('')}</ul>
    <form class="inl" id="fSvc"><input name="d" placeholder="What was done" aria-label="Service done"><input name="amt" inputmode="numeric" placeholder="Rs" aria-label="Service cost" class="short"><button class="btn btn--ghost btn--sm" type="submit">${ic.wrench} Add service</button></form>
    <h4 class="h3">Breakdown history</h4><ul class="hist">${c.breaks.length ? c.breaks.map((x) => `<li><b>${esc(LR.fmtDay(x[0]))}</b><span>${esc(x[1])}</span></li>`).join('') : '<li class="muted">No breakdowns recorded</li>'}</ul>
    ${c.kind === 'car' ? `<h4 class="h3">Fines</h4><ul class="hist">${fines.length ? fines.map((x) => `<li><b>${esc(x.date)}</b><span>${esc(x.reason)}</span><b>Rs ${x.amount.toLocaleString('en-IN')}</b><span>Driver: ${esc(x.driver)}</span></li>`).join('') : '<li class="muted">No fines</li>'}</ul><form class="inl" id="fFine"><input name="amt" inputmode="numeric" placeholder="Fine in Rs" aria-label="Fine amount"><input name="why" placeholder="Reason" aria-label="Fine reason"><button class="btn btn--ghost btn--sm" type="submit">Add fine</button></form><p class="muted small">A fine goes to the driver who checked in to this car that day.</p>` : ''}
    <p class="field__err" id="vErr" role="alert"></p>
    <div class="sheet__btns">${unused(c) ? '' : c.status === 'ok' ? `<button class="btn btn--danger" id="vBrk">${ic.warn} Mark breakdown</button>` : `<button class="btn btn--primary" id="vBack">Back on road</button>`}<button class="btn btn--ghost" id="vEdit">Edit details</button><button class="btn btn--ghost" id="vUse">${unused(c) ? 'Back in use' : 'Remove from fleet'}</button><button class="btn btn--ghost" data-x>Close</button></div>` });
  $('#vEdit', s.el).addEventListener('click', () => { s.close(); openVehicleForm({ id, done: () => ctx.refresh({ noAnim: true }) }); });
  $('#vUse', s.el).addEventListener('click', () => {
    const go = async () => {
      const r = await SYNC.setVehicleActive(id, unused(c));
      if (!r.ok) { err(r.msg); return toast(r.msg, 'warn'); }
      s.close(); toast(unused(c) ? `${c.name} is back in use` : `${c.name} removed from the fleet. Its history is kept.`, 'ok'); ctx.refresh({ noAnim: true });
    };
    if (unused(c)) return go();
    s.close(); confirmBox({ title: `Remove ${c.name} from the fleet?`, text: 'It will not be offered for new bookings. Past lessons, fuel, service and fines are kept. You can bring it back any time.', ok: 'Remove', danger: true, onOk: async () => { const r = await SYNC.setVehicleActive(id, false); if (!r.ok) return toast(r.msg, 'warn'); toast(`${c.name} removed from the fleet`, 'ok'); ctx.refresh({ noAnim: true }); } });
  });
  const err = (m) => { $('#vErr', s.el).textContent = m; };
  const guardRun = (fn) => { try { return fn(); } catch (e) { err('That did not work. Try again.'); return { ok: false }; } };
  $('#fFuel', s.el).addEventListener('submit', (e) => { e.preventDefault(); const r = guardRun(() => A.addFuel(id, e.target.amt.value)); if (!r.ok) return r.msg && err(r.msg); s.close(); toast('Fuel entry added', 'ok'); ctx.refresh({ noAnim: true }); });
  $('#fSvc', s.el).addEventListener('submit', (e) => { e.preventDefault(); const r = guardRun(() => A.addService(id, e.target.d.value, e.target.amt.value)); if (!r.ok) return r.msg && err(r.msg); s.close(); toast('Service entry added', 'ok'); ctx.refresh({ noAnim: true }); });
  const ff = $('#fFine', s.el); ff && ff.addEventListener('submit', (e) => { e.preventDefault(); const r = guardRun(() => A.addFine(id, e.target.amt.value, e.target.why.value)); if (!r.ok) return r.msg && err(r.msg); s.close(); toast(`Fine recorded against ${r.driver}`, 'ok'); ctx.refresh({ noAnim: true }); });
  const bb = $('#vBack', s.el); bb && bb.addEventListener('click', () => { guardRun(() => A.backOnRoad(id)); s.close(); toast(`${c.name} is back on the road`, 'ok'); ctx.refresh({ noAnim: true }); });
  const bk = $('#vBrk', s.el); bk && bk.addEventListener('click', () => {
    s.close();
    const m = sheet({ title: `Mark ${c.name} off road`, html: `${field('What happened?', `<select id="bkR">${R.PROBLEMS.map((p) => `<option>${esc(p)}</option>`).join('')}</select>`)}${field('Note (optional)', '<input id="bkN" autocomplete="off">')}<p class="muted small">${c.remaining ? AR.plural(c.remaining, 'remaining lesson') + ' today will move to a free car.' : 'No more lessons are booked on this vehicle today.'}</p><p class="field__err" id="bkE" role="alert"></p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn btn--danger" id="bkGo">Mark breakdown</button></div>` });
    $('#bkGo', m.el).addEventListener('click', () => {
      let r; try { r = A.markBreakdown(id, $('#bkR', m.el).value, $('#bkN', m.el).value); } catch (e) { r = { ok: false, msg: 'That did not work. Check your connection and try again.' }; }
      if (!r.ok) { $('#bkE', m.el).textContent = r.msg; return; }
      m.close();
      banner = { phase: 'red', fresh: true, red: `${c.name} marked off road. Office has been alerted. ${r.remaining ? `Moving ${AR.plural(r.remaining, 'remaining lesson')} to a free car.` : 'No more lessons today.'}`, green: r.msg || `${c.name} is off road. No lessons needed moving.`, wait: r.waitMsg };
      ctx.refresh({ noAnim: true });
      setTimeout(() => { const el = $('#bk'); if (!el) return; banner.phase = 'green'; banner.fresh = false; el.className = 'banner banner--ok'; $('#bkT').textContent = banner.green; el.querySelector('svg').outerHTML = ic.check; if (banner.wait) $('#bkT').insertAdjacentHTML('afterend', `<span class="badge badge--warn" id="bkW">${ic.warn}${esc(banner.wait)}</span>`); const f = $(`.vcard[data-car="${id}"] .flip`); if (f) { f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); f.innerHTML = statusBadge('off'); } $(`.vcard[data-car="${id}"]`) && $(`.vcard[data-car="${id}"]`).classList.add('is-off'); }, reduce ? 200 : 900);
      toast(r.msg || `${c.name} marked off road`, 'warn');
    });
  });
}

/* add or edit a car or scooter. The database checks the registration number (format and no duplicate) and who may do this (Office only). */
function openVehicleForm({ id, done } = {}) {
  const c = id ? A.fleet().find((x) => x.id === id) : null, isNew = !c;
  const s = drawer({
    title: isNew ? 'Add vehicle' : `Edit ${c.name}`,
    html: `<form id="vf" novalidate>
      <div class="field"><span>Type</span>${seg('vk', [['car', 'Car'], ['scooter', 'Scooter']], c ? c.kind : 'car')}</div>
      ${field('Name', `<input id="vfN" class="in" autocomplete="off" value="${esc(c ? c.name : '')}" placeholder="${isNew ? 'Leave empty for the next number, e.g. Car 13' : ''}" maxlength="30" />`)}
      ${field('Model', `<input id="vfM" class="in" autocomplete="off" value="${esc(c && c.model !== 'Scooter' ? c.model : '')}" placeholder="e.g. Swift" maxlength="30" />`)}
      ${field('Registration number', `<input id="vfP" class="in" autocomplete="off" value="${esc(c ? c.plate : '')}" placeholder="MH12 AB 1234" maxlength="14" />`)}
      ${field('Next service due', `<input id="vfS" class="in" type="date" value="${esc(c && c.service ? c.service : '')}" />`)}
      ${field('Insurance valid till', `<input id="vfI" class="in" type="date" value="${esc(c && c.insurance ? c.insurance : '')}" />`)}
      <div id="vfPucBox">${field('Pollution certificate valid till', `<input id="vfU" class="in" type="date" value="${esc(c && c.puc ? c.puc : '')}" />`)}</div>
      ${c ? '<p class="muted small">The type can only change for a vehicle that has no lessons and no instructor yet.</p>' : ''}
      <p class="field__err" id="vfErr" role="alert" style="color:#ff8a94"></p>
      <button class="btn btn--primary" id="vfGo" type="submit">${ic.check} ${isNew ? 'Add vehicle' : 'Save changes'}</button></form>`,
  });
  const box = $('#vfPucBox', s.el), sync = () => { box.hidden = segVal(s.el, 'vk') === 'scooter'; };
  bindSeg(s.el, 'vk', sync); sync();
  $('#vf', s.el).addEventListener('submit', async (e) => {
    e.preventDefault(); const err = $('#vfErr', s.el), go = $('#vfGo', s.el); err.textContent = '';
    const v = { id, kind: segVal(s.el, 'vk') || 'car', name: $('#vfN', s.el).value.trim(), model: $('#vfM', s.el).value.trim(), plate: $('#vfP', s.el).value.trim().toUpperCase(),
      service: $('#vfS', s.el).value, insurance: $('#vfI', s.el).value, puc: segVal(s.el, 'vk') === 'scooter' ? '' : $('#vfU', s.el).value };
    if (!/^[A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{4}$/.test(v.plate)) { err.textContent = 'Enter the registration number like MH12 AB 1234.'; return $('#vfP', s.el).focus(); }
    if (v.kind === 'car' && v.model.length < 2) { err.textContent = 'Enter the car model, for example Swift.'; return $('#vfM', s.el).focus(); }
    if (!isNew && v.name.length < 2) { err.textContent = 'Enter a name for the vehicle.'; return $('#vfN', s.el).focus(); }
    go.disabled = true;
    const r = await (isNew ? SYNC.addVehicle(v) : SYNC.updateVehicle(v));
    go.disabled = false;
    if (!r.ok) { err.textContent = r.msg; return; }
    s.close(); toast(isNew ? 'Vehicle added' : 'Vehicle updated', 'ok'); done && done(r.data || id);
  });
}
