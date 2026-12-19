/* Payments and invoices: Dues, Payments, Invoices. Record payment modal with the PAID stamp. Invoice on a letterhead. */
import * as A from '../aapi.js';
import * as D from '../adata.js';
import * as AR from '../arules.js';
import * as LR from '../../learner/rules.js';
import { ic, esc, $, $$, toast, bdg, sheet, drawer, field, seg, bindSeg, segVal, table, tabs, av, inr, stateBox, reduce, kpi } from '../ashared.js';

const logo = '<span class="logo"><span class="logo__mark" aria-hidden="true">1</span><span class="logo__name">First<b>Gear</b></span></span>';
export function openInvoice(pid) {
  const inv = A.invoiceOf(pid); if (!inv) return toast('Invoice not found', 'bad');
  const { p, learner: l, lines, total } = inv, others = A.paymentsOf(l.id);
  const s = sheet({ title: '', cls: 'sheet--wide', label: `Invoice ${p.inv}`, html: `<div class="inv"><header class="inv__h">${logo}<div><b>FirstGear Driving School</b><small>Kothrud, Pune 411038 · GSTIN 27ABCDE1234F1Z5 (demo)</small></div><div class="inv__n"><b>${esc(p.inv)}</b><small>${esc(LR.fmtDate(p.date))}</small></div></header>
    <p class="muted small">Billed to</p><p><b>${esc(l.name)}</b> · ${esc(l.phone)} · ${esc(l.area)}, Pune</p>
    <ul class="inv__l">${lines.map(([n, v, k], i) => `<li class="inv__r inv__r--${k}" style="--d:${i * 50}ms"><span>${esc(n)}</span><b>${inr(v)}</b></li>`).join('')}<li class="inv__r inv__r--t" style="--d:${lines.length * 50}ms"><span>Total</span><b>${inr(total)}</b></li></ul>
    <p class="muted small">${AR.GST_NOTE}. ${p.govt ? 'The Rs 200 government fee is paid to the RTO and has no GST.' : ''}</p>
    <h3 class="h3">Payments</h3><ul class="hist">${others.map((q) => `<li><b>${esc(LR.fmtDay(q.date))}</b><span>${esc(q.desc)}</span><span>${esc(q.method)}</span><b>${inr(q.amount)}</b></li>`).join('')}</ul>
    <div class="sheet__btns"><button class="btn btn--ghost" id="ivPdf">${ic.pdf} Download PDF</button><button class="btn btn--ghost" id="ivWa">${ic.wa} Send on WhatsApp</button><button class="btn btn--primary" data-x>Close</button></div></div>` });
  $('#ivPdf', s.el).addEventListener('click', () => toast(`${p.inv}.pdf downloaded (demo)`, 'ok'));
  $('#ivWa', s.el).addEventListener('click', () => toast(`Invoice sent to ${l.name} on WhatsApp (demo)`, 'ok'));
}

export function openRecordPayment({ learner, done } = {}) {
  const dues = A.dues().rows; const cur = learner || (dues[0] && dues[0].id);
  if (!dues.length) return toast('Nobody has a balance due. Nothing to record.', 'info');
  const s = sheet({ title: 'Record payment', html: `<div id="rpBody">${field('Learner', `<select id="rpL">${dues.map((l) => `<option value="${l.id}" ${l.id === cur ? 'selected' : ''}>${esc(l.name)} · ${inr(l.due)} due</option>`).join('')}</select>`)}
    <div class="field"><span>Method</span>${seg('pm', D.METHODS.map((m) => [m, m]), 'UPI')}</div>${field('Amount (Rs)', '<input id="rpA" inputmode="numeric" data-autofocus>')}
    <p class="muted small" id="rpHint"></p><p class="field__err" id="rpErr" role="alert"></p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn btn--primary" id="rpGo">Record payment</button></div></div>` });
  const sync = () => { const l = dues.find((x) => x.id === $('#rpL', s.el).value); $('#rpA', s.el).value = l.due; $('#rpHint', s.el).textContent = `Balance ${inr(l.due)}. ${AR.planLine(l.paid, l.due)}.`; };
  bindSeg(s.el, 'pm', () => {}); $('#rpL', s.el).addEventListener('change', sync); sync();
  $('#rpGo', s.el).addEventListener('click', () => {
    const id = $('#rpL', s.el).value, before = dues.find((x) => x.id === id).due; let r;
    try { r = A.recordPayment({ learner: id, amount: $('#rpA', s.el).value.replace(/[^\d]/g, ''), method: segVal(s.el, 'pm') }); } catch (e) { r = { ok: false, msg: 'That did not work. Check your connection and try again.' }; }
    if (!r.ok) { $('#rpErr', s.el).textContent = r.msg; return; }
    $('#rpBody', s.el).innerHTML = `<div class="paid"><div class="stamp">PAID</div><p><b>${esc(r.learner.name)}</b> · ${inr(r.amount)} by ${esc(r.method)}</p><p class="muted">Balance <b id="bal">${inr(before)}</b></p><div class="sheet__btns"><button class="btn btn--ghost" id="rpInv">${ic.receipt} View invoice</button><button class="btn btn--primary" data-x>Done</button></div></div>`;
    const bal = $('#bal', s.el), t0 = performance.now(), to = r.left;
    if (reduce) bal.textContent = inr(to); else requestAnimationFrame(function f(t) { const k = Math.min(1, (t - t0) / 600); bal.textContent = inr(Math.round(before + (to - before) * k)); if (k < 1) requestAnimationFrame(f); });
    $('#rpInv', s.el).addEventListener('click', () => { s.close(); openInvoice(r.id); });
    toast(`${inr(r.amount)} recorded for ${r.learner.name}`, 'ok'); done && done();
  });
}

export const payments = {
  title: 'Payments',
  async render() {
    const st = { tab: sessionStorage.getItem('fg_ptab') || 'dues' };
    const d = A.dues(), coll = A.collectedToday();
    const panels = {
      dues: () => `<div class="card rise"><div class="head"><div><b>${inr(d.total)} due across ${d.count} learners</b><p class="muted small">Showing the 10 biggest balances.</p></div></div>${table([
        { h: 'Learner', f: (l) => `<a class="who" href="#/learners/${esc(l.id)}">${av(l.name)}<span><b>${esc(l.name)}</b><small>${esc(l.courseName)}</small></span></a>` }, { h: 'Amount due', f: (l) => `<b>${inr(l.due)}</b>` },
        { h: 'Due by', f: (l) => l.test ? `Test day ${esc(LR.fmtDay(l.test.date))}` : 'Before test booking' }, { h: '', c: 'act', f: (l) => `<button class="btn btn--primary btn--sm" data-rec="${l.id}">Record payment</button><button class="btn btn--ghost btn--sm" data-rem="${l.id}">Send reminder</button>` },
      ], d.shown, { cls: 'tbl--dense', empty: 'Nobody owes anything. Nice.' })}<p class="more">+ ${d.othersCount} more learners · ${inr(d.othersAmount)}</p></div>`,
      payments: () => { const ps = A.allPayments(); return `<div class="card rise">${table([{ h: 'Date', f: (p) => esc(AR.ago(p.date)) }, { h: 'Learner', f: (p) => esc(A.nameOfLearner(p.learner)) }, { h: 'For', f: (p) => esc(p.desc) }, { h: 'Method', f: (p) => esc(p.method) }, { h: 'Amount', c: 'num', f: (p) => `<b>${inr(p.amount)}</b>` }, { h: 'Invoice', f: (p) => `<button class="link" data-inv="${p.id}">${esc(p.inv)}</button>` }], ps, { cls: 'tbl--dense', empty: 'No payments yet.' })}</div>`; },
      invoices: () => { const ps = A.allPayments(); return `<div class="card rise">${table([{ h: 'Invoice', f: (p) => `<b>${esc(p.inv)}</b>` }, { h: 'Learner', f: (p) => esc(A.nameOfLearner(p.learner)) }, { h: 'Date', f: (p) => esc(LR.fmtDate(p.date)) }, { h: 'Total', c: 'num', f: (p) => inr(AR.invoiceLines(p).total) }, { h: 'Status', f: () => bdg('Paid', 'ok', 'check') }, { h: '', c: 'act', f: (p) => `<button class="btn btn--ghost btn--sm" data-inv="${p.id}">${ic.eye} View invoice</button>` }], ps, { cls: 'tbl--dense', empty: 'No invoices yet.' })}</div>`; },
    };
    return {
      html: `<div class="head rise"><div><h1 class="h1">Payments and invoices</h1></div><button class="btn btn--primary" id="recBtn">${ic.rupee} Record payment</button></div>
      <div class="kpis kpis--2">${kpi({ label: 'Collected today', count: coll.amount, fmt: 'inr', icon: 'rupee', kind: 'ok', sub: `${AR.plural(coll.count, 'payment')}${coll.govt ? ` · plus ${inr(coll.govt)} RTO fees passed on` : ''}` })}${kpi({ label: 'Dues', count: d.total, fmt: 'inr', icon: 'warn', kind: 'warn', sub: `${d.count} learners` })}</div>
      ${tabs([['dues', 'Dues', d.count], ['payments', 'Payments'], ['invoices', 'Invoices']], st.tab, 'data-ptab')}<div id="ppanel"></div>`,
      mount(el, ctx) {
        const draw = () => { $('#ppanel', el).innerHTML = panels[st.tab](); sessionStorage.setItem('fg_ptab', st.tab); $$('[data-ptab]', el).forEach((b) => { const on = b.dataset.ptab === st.tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); }); $$('.rise', $('#ppanel', el)).forEach((c, i) => c.style.setProperty('--i', i)); };
        $$('[data-ptab]', el).forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.ptab; draw(); })); draw();
        $('#recBtn', el).addEventListener('click', () => openRecordPayment({ done: () => ctx.refresh({ noAnim: true }) }));
        el.addEventListener('click', (e) => {
          const r = e.target.closest('[data-rec]'), m = e.target.closest('[data-rem]'), i = e.target.closest('[data-inv]');
          if (r) openRecordPayment({ learner: r.dataset.rec, done: () => ctx.refresh({ noAnim: true }) });
          if (m) { A.sendReminder(m.dataset.rem); toast(`Reminder sent to ${A.nameOfLearner(m.dataset.rem)} (demo)`, 'ok'); }
          if (i) openInvoice(i.dataset.inv);
        });
      },
    };
  },
};
