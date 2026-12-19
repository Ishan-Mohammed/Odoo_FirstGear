import * as A from '../iapi.js';
import * as R from '../irules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, toast, sheet, $, $$ } from '../../learner/ui.js';

const V = { banner: null };

export default {
  title: 'Vehicle',
  render() {
    const me = A.me(); const d = A.getVehicle(me.id); const car = d.car; const off = car.status !== 'ok';
    const mine = d.ins.checkin;
    const html = `<div class="head"><h1 class="h1">Vehicle</h1></div>
      <div id="bn">${V.banner ? bannerHtml(V.banner) : ''}</div>
      <div class="card rise vcard ${off ? 'card--due vcard--off' : ''}"><div class="vcard__top"><span class="vcard__i">${ic.car}</span><div><h2 class="h2 h2--0">${esc(car.name)} · ${esc(car.model)}</h2><p class="muted">${esc(car.plate)}</p></div>
        <span class="badge badge--${off ? 'bad' : 'ok'}" id="cst">${off ? ic.warn : ic.check}${off ? 'Off road' : 'On the road'}</span></div>
        ${off && car.problem && car.problem !== 'Off road' ? `<p class="hint hint--warn">${ic.warn}${esc(car.problem)}</p>` : ''}
        <dl class="kv"><div><dt>Next service due</dt><dd>${esc(car.service)}</dd></div><div><dt>Insurance valid till</dt><dd>${esc(car.insurance)}</dd></div></dl></div>
      <div class="card rise ${mine ? 'card--ok' : ''}"><p class="eyebrow">Check-in</p>
        ${d.driver ? `<p class="hint hint--ok">${ic.check}${esc(R.checkinLine(d.driver.name, d.driver.time))}</p>` : `<p class="muted">No driver checked in to ${esc(car.name)} today.</p>`}
        ${mine ? '' : `<button class="btn btn--primary" id="ci" ${off || d.ins.leave.length && A.getToday(me.id).onLeave ? 'disabled' : ''}>${ic.car} Check in to ${esc(car.name)}</button>`}</div>
      ${d.waiting.length ? `<div class="alert alert--warn rise">${ic.clock}<span><b>${esc(R.waitMessage)}</b>: ${d.waiting.map((l) => `${esc(A.learnerName(l.learner))} ${LR.fmtMin(l.start)}`).join(', ')}</span></div>` : ''}
      <div class="row rise"><button class="btn btn--redline" id="rp" ${off ? 'disabled' : ''}>${ic.warn} Report problem</button></div>
      <section class="card rise"><p class="eyebrow">Fines</p>
        ${d.fines.length ? `<ul class="fines">${d.fines.map((f) => `<li><span class="light" aria-hidden="true"></span><div><b>${R.money(f.amount)} · ${esc(f.reason)}</b><small>${esc(LR.carOf(f.car).name)} · ${esc(f.date)} · Driver ${esc(f.driver)}</small></div><span class="badge badge--bad">${ic.warn}Unpaid</span></li>`).join('')}</ul>` : `<p class="hint hint--ok">${ic.check}No fines linked to you</p>`}</section>
      <section class="card rise"><p class="eyebrow">Fuel log</p><ul class="fuel">${d.fuel.map(([dt, amt]) => `<li>${ic.fuel}<span>${esc(dt)}</span><b>${R.money(amt)}</b></li>`).join('')}</ul></section>`;
    return {
      html,
      mount(el, ctx) {
        const ci = $('#ci', el); ci && ci.addEventListener('click', () => { const r = A.checkIn(me.id); if (!r.ok) return toast(r.msg, 'warn'); toast('Checked in to ' + LR.carOf(r.car).name, 'ok'); ctx.refresh({ noAnim: true }); });
        const rp = $('#rp', el); rp && rp.addEventListener('click', () => problemSheet(me.id, d, ctx, el));
      },
    };
  },
};

const bannerHtml = (b) => `<div class="banner2 ${b.state === 'ok' ? 'is-ok' : ''}" role="status">${b.state === 'ok' ? ic.check : ic.warn}<div><b>${esc(b.text)}</b>${(b.extra || []).map((x) => `<p class="amber">${ic.clock}${esc(x)}</p>`).join('')}</div></div>`;

function problemSheet(iid, d, ctx, page) {
  let kind = null;
  sheet({ title: 'Report a problem', html: `<p class="muted">Pick what is wrong with ${esc(d.car.name)}. The office is told right away.</p>
    <div class="chips" role="radiogroup" aria-label="Problem">${R.PROBLEMS.map((p) => `<button type="button" class="chip chip--btn" role="radio" aria-checked="false" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>
    <label class="field"><span>Note (optional)</span><textarea id="pn" rows="3" maxlength="200" placeholder="Tell the office what you see or hear"></textarea></label>
    <p class="inline-err" id="pe" role="alert" hidden>${ic.warn}<span>Pick one problem first.</span></p>
    <div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn btn--danger" id="pgo">${ic.warn} Send to office</button></div>`,
  mount(el, close) {
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; kind = b.dataset.p; $$('[data-p]', el).forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); }); $('#pe', el).hidden = true; });
    $('#pgo', el).addEventListener('click', () => {
      if (!kind) { $('#pe', el).hidden = false; return; }
      let r; try { r = A.reportProblem(iid, kind, $('#pn', el).value.trim()); } catch (x) { return toast('Could not reach the office. Try again.', 'bad'); }
      if (!r.ok) { toast(r.msg, 'warn'); return close(); }
      close();
      V.banner = { state: 'red', text: R.problemBanner(r.remaining) };
      ctx.refresh({ noAnim: true });
      setTimeout(() => {
        const extra = r.waiting ? [`${R.plural(r.waiting, 'lesson')}: ${R.waitMessage}`] : [];
        V.banner = { state: 'ok', text: r.moved ? R.movedMessage(r.carNames, r.moved) : 'Office will assign a car', extra };
        const bn = document.querySelector('#bn'); if (bn) bn.innerHTML = bannerHtml(V.banner);
        toast(r.moved ? R.movedMessage(r.carNames, r.moved) : R.waitMessage, r.moved ? 'ok' : 'warn');
        const cs = document.querySelector('#cst'); if (cs) { cs.className = 'badge badge--bad'; cs.innerHTML = ic.warn + 'Off road'; }
        ctx.refresh({ noAnim: true });
      }, 1300);
    });
  } });
}
export const clearBanner = () => { V.banner = null; };
