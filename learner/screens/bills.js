import * as R from '../rules.js';
import * as api from '../api.js';
import { ic, esc, sheet, toast, $, stateBox, reduce } from '../ui.js';

function qr(seed) {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return h / 4294967296; };
  const N = 25, cells = [];
  const finder = (x, y) => x < 7 && y < 7 || x > N - 8 && y < 7 || x < 7 && y > N - 8;
  const fOn = (x, y) => { const ax = x > N - 8 ? x - (N - 7) : x, ay = y > N - 8 ? y - (N - 7) : y; return Math.min(ax, 6 - ax, ay, 6 - ay) !== 1; };   // finder squares
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (finder(x, y) ? fOn(x, y) : rnd() > 0.52) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
  return `<svg class="qr" viewBox="-1 -1 ${N + 2} ${N + 2}" role="img" aria-label="Sample UPI QR code (demo)"><rect x="-1" y="-1" width="${N + 2}" height="${N + 2}" fill="#fff"/><g fill="#111">${cells.join('')}</g></svg>`;
}

function invoiceSheet(inv, learner) {
  const paid = inv.status === 'paid';
  sheet({
    title: inv.id, cls: 'sheet--modal',
    html: `<div class="invd ${paid ? 'is-paid' : ''}">${paid ? '<span class="stamp stamp--static">PAID</span>' : ''}
      <p class="muted">${R.fmtDate(inv.date)} · ${esc(inv.desc)}</p>
      <dl class="lines"><div><dt>${inv.kind === 'extra' ? 'Extra lesson (45 min)' : 'School fee'}</dt><dd>${R.inr(inv.base)}</dd></div><div><dt>GST 18%</dt><dd>${R.inr(inv.gst)}</dd></div><div class="tot"><dt>Total ${paid ? 'paid' : 'due'}</dt><dd>${R.inr(inv.amount)}</dd></div></dl>
      ${paid ? `<p class="muted small">Paid by ${esc(inv.method || 'UPI')}</p>` : ''}
      ${inv.kind === 'course' ? `<dl class="lines lines--gov"><div><dt>Government fee <small>Paid to RTO, no GST</small></dt><dd>${R.inr(200)}</dd></div></dl><p class="muted small">The RTO fee is paid directly to the RTO and is not part of the school total.</p>` : ''}
      <div class="sheet__btns"><button class="btn btn--ghost" data-x>Close</button>${paid ? `<button class="btn btn--primary" id="rcp">${ic.download} Download receipt</button>` : ''}</div></div>`,
    mount(el) {
      const b = $('#rcp', el); if (!b) return;
      b.addEventListener('click', () => {
        const txt = `FirstGear Driving School, Pune\nReceipt for ${inv.id}\nDate: ${R.fmtDate(inv.date)}\nLearner: ${learner.name}\n${inv.desc}\nSchool fee: ${R.inr(inv.base)}\nGST 18%: ${R.inr(inv.gst)}\nTotal paid: ${R.inr(inv.amount)} by ${inv.method || 'UPI'}\n(Demo receipt)\n`;
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = `FirstGear-receipt-${inv.id}.txt`; document.body.append(a); a.click(); a.remove();
        toast('Receipt downloaded');
      });
    },
  });
}

function paySheet(amount, refresh) {
  sheet({
    title: 'Pay with UPI', cls: 'sheet--modal',
    html: `<div class="pay"><p class="pay__amt">${R.inr(amount)}</p>${qr('firstgear' + amount)}<p class="muted small center">Scan with any UPI app, or pay to <b>firstgear@upi</b>. This is a demo, no money moves.</p>
      <div class="sheet__btns"><button class="btn btn--ghost" data-x>Cancel</button><button class="btn btn--primary" id="paid" data-autofocus>I have paid</button></div></div>`,
    mount(el, close) {
      $('#paid', el).addEventListener('click', async (e) => {
        e.target.disabled = true; e.target.textContent = 'Checking payment...';
        await new Promise((r) => setTimeout(r, reduce ? 0 : 800));
        try { api.payBalance(); } catch (err) { e.target.disabled = false; e.target.textContent = 'I have paid'; toast('Payment check failed. Retry.', 'bad'); return; }
        $('.sheet__body', el).innerHTML = `<div class="success"><span class="stamp">PAID</span><h3>Payment received</h3><p>${R.inr(amount)} by UPI. Thank you.</p></div>`;
        toast('Payment received');
        setTimeout(() => { close(); refresh({ keep: true }); }, reduce ? 500 : 1500);
      });
    },
  });
}

export default {
  title: 'Bills',
  render() {
    const { st, plan, due } = api.getBills();
    const invs = [...st.invoices].reverse();
    const html = `
      <div class="head"><h1 class="h1">Bills</h1></div>
      <section class="card ${due ? 'card--due' : 'card--ok'}" aria-label="Balance">
        <p class="eyebrow">Balance</p>
        <p class="bal"><b data-count="${due}" data-fmt="inr">${R.inr(0)}</b> <span>${due ? 'due before test' : 'all paid'}</span></p>
        ${due ? `<button class="btn btn--primary" id="payBtn">Pay with UPI</button>` : `<p class="hint hint--ok">${ic.check} ${R.notEnrolled(st) ? 'No bills yet.' : 'Nothing to pay. You can book your test once it unlocks.'}</p>`}
      </section>
      <section class="card" aria-label="Payment plan"><p class="eyebrow">Payment plan</p>
        <div class="bar"><i data-w="${plan.pct}"></i></div><p class="plan">${esc(plan.text)}</p>
        <p class="muted small">${st.learner.fee ? `Course fee ${R.inr(st.learner.fee)} · Includes GST 18% ${R.inr(Math.round(st.learner.fee * 18 / 118))}` : 'No course fee yet. Your fee appears here once the office enrols you.'}</p></section>
      <section class="card" aria-label="Invoices"><p class="eyebrow">Invoices</p>
        ${invs.length ? `<ul class="invs">${invs.map((i) => `<li><button class="inv" data-id="${i.id}"><span class="inv__a"><b>${i.id}</b><small>${R.fmtDate(i.date)} · ${esc(i.desc)}</small></span><span class="inv__b"><b>${R.inr(i.amount)}</b><em class="badge badge--${i.status === 'paid' ? 'ok' : 'warn'}">${i.status === 'paid' ? ic.check + ' Paid ' + esc(i.method || 'UPI') : ic.clock + ' Due'}</em></span></button></li>`).join('')}</ul>` : stateBox('empty', 'No invoices yet', 'Your invoices will show up here.')}
      </section>`;
    return {
      html,
      mount(el, { refresh }) {
        el.addEventListener('click', (e) => {
          if (e.target.closest('#payBtn')) return paySheet(due, refresh);
          const b = e.target.closest('.inv'); if (b) invoiceSheet(st.invoices.find((i) => i.id === b.dataset.id), st.learner);
        });
      },
    };
  },
};
