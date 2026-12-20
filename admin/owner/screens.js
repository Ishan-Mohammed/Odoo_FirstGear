/* Owner screens. Everything here is read only and comes from the same data the office edits. */
import * as A from '../aapi.js';
import * as AR from '../arules.js';
import { OWNER } from '../adata.js';
import { ic, esc, $, $$, toast, bdg, av, inr, kpi, table, tabs, hbars, donut, lineChart, funnel, vbars, gauge, csv, stateBox, readyBadge, licBadge, iname } from '../ashared.js';
import { period, LABEL, SHORT } from './state.js';
import { downloadReport } from './report.js';
import { openAddInstructor } from '../office/instructors.js';

const hero = (o, title, sub, num = true) => `<section class="ohero rise"><div><p class="ohero__k">${esc(LABEL[o.period])} · Sun 20 Dec 2026</p><h1>${title}</h1><p class="ohero__s">${sub}</p></div>
  ${num ? `<div class="ohero__n"><small>Income ${esc(SHORT[o.period])}</small><b data-count="${o.income}" data-fmt="inr">${inr(o.income)}</b></div>` : ''}</section>`;
const card = (title, body, extra = '') => `<section class="card rise ${extra}"><h2 class="h3">${esc(title)}</h2>${body}</section>`;
const money = (v) => inr(v);

/* ---------------- Dashboard ---------------- */
export const dashboard = {
  title: 'Dashboard',
  render() {
    const o = A.owner(period()), d = o.dues;
    const top5 = d.shown.slice(0, 5);
    const al = A.alerts();
    const html = `${hero(o, 'Good morning, <span class="hl">Owner</span>', 'Everything the school earned, owed and spent, in one place.')}
    <div class="kpis kpis--o">
      ${kpi({ label: 'Income', count: o.income, fmt: 'inr', sub: `${esc(LABEL[o.period])}, all courses`, icon: 'rupee' })}
      ${kpi({ label: 'New learners', count: o.learners, sub: `Enrolled ${esc(SHORT[o.period])}`, icon: 'users' })}
      ${kpi({ label: 'First-time pass rate', value: o.passRate + '%', sub: 'Learners who passed the RTO test first time', icon: 'check', kind: 'ok' })}
      ${kpi({ label: 'Enquiry conversion', value: o.conversion + '%', sub: 'Enquiries that became learners', icon: 'chat' })}
      ${kpi({ label: 'Outstanding', count: d.total, fmt: 'inr', sub: `Across ${d.count} learners`, icon: 'warn', kind: 'warn' })}
      ${kpi({ label: 'Cars off road', count: o.offRoad, sub: o.offRoad ? '<a href="#/cars">See which</a>' : 'All cars running', icon: 'car', kind: o.offRoad ? 'bad' : 'ok' })}
    </div>
    <div class="cols2">
      ${card('Income by course', hbars(o.course, { fmt: money }))}
      ${card('Income by method', donut(o.method, { center: inr(o.income), sub: esc(SHORT[o.period]) }))}
      ${card('Enquiry funnel', funnel(o.funnel))}
      ${card('First-time pass rate, last 6 months', lineChart(o.trend))}
    </div>
    <div class="cols2 cols2--w">
      ${card('Who still owes us', `<ul class="owe">${top5.map((l) => `<li>${av(l.name)}<div><b>${esc(l.name)}</b><small>${esc(l.courseName)}</small></div><span class="owe__a">${inr(l.due)}</span><button class="btn btn--ghost btn--sm" data-rem="${esc(l.name)}">${ic.mail} Send reminder</button></li>`).join('')}</ul>
        <p class="more">${d.othersCount} more learners owe ${inr(d.othersAmount)}</p>`)}
      ${card('Needs your attention', al.length ? `<ul class="rail">${al.map((a) => `<li class="rail--${a.kind}">${ic[a.icon] || ic.warn}<span>${esc(a.text)}</span></li>`).join('')}</ul>` : stateBox('empty', 'All clear', 'Nothing needs attention.'))}
    </div>`;
    return { html, mount: (el) => { el.addEventListener('click', (e) => { const b = e.target.closest('[data-rem]'); if (b) toast(`Reminder sent to ${b.dataset.rem}`, 'ok'); }); } };
  },
};

/* ---------------- Money ---------------- */
export const moneyScreen = {
  title: 'Money',
  render() {
    const o = A.owner(period()), d = o.dues;
    const ag = [['0 to 30 days', o.ageing[0]], ['31 to 60 days', o.ageing[1]], ['Over 60 days', o.ageing[2]]];
    const pays = o.recent;
    const html = `${hero(o, 'Money', 'What came in, how it was paid, and what is still pending.')}
    <div class="kpis kpis--o">
      ${kpi({ label: 'Income', count: o.income, fmt: 'inr', sub: esc(LABEL[o.period]), icon: 'rupee' })}
      ${kpi({ label: 'GST included', count: o.gst, fmt: 'inr', sub: 'GST 18% inside the course fees', icon: 'receipt' })}
      ${kpi({ label: 'Income after GST', count: o.net, fmt: 'inr', sub: 'What the school keeps', icon: 'trend', kind: 'ok' })}
      ${kpi({ label: 'RTO fees passed on', count: o.govt, fmt: 'inr', sub: 'Government fee · paid to RTO · no GST', icon: 'docs' })}
    </div>
    <div class="cols2">
      ${card('Income by course', hbars(o.course, { fmt: money }))}
      ${card('Income by payment method', donut(o.method, { center: inr(o.income), sub: esc(SHORT[o.period]) }))}
      ${card('Money we are waiting for', hbars(ag, { fmt: money }) + `<p class="muted small">${inr(d.total)} across ${d.count} learners</p>`)}
      ${card('Latest payments', table([{ h: 'Learner', f: (p) => esc(A.nameOfLearner ? A.nameOfLearner(p.learner) : p.learner) }, { h: 'For', f: (p) => esc(p.desc || p.note || 'Fees') }, { h: 'Method', f: (p) => esc(p.method) }, { h: 'Amount', c: 'num', f: (p) => inr(p.amount) }], pays, { cls: 'tbl--dense', empty: 'No payments yet.' }))}
    </div>
    ${card('Who owes the most', table([{ h: 'Learner', f: (l) => `<span class="who">${av(l.name)}<b>${esc(l.name)}</b></span>` }, { h: 'Course', f: (l) => esc(l.courseName) }, { h: 'Paid', c: 'num', f: (l) => inr(l.paid || 0) }, { h: 'Due', c: 'num', f: (l) => `<b>${inr(l.due)}</b>` }], d.shown, { cls: 'tbl--dense' }) + `<p class="more">${d.othersCount} more learners · ${inr(d.othersAmount)}</p>
      <div class="row2c"><button class="btn btn--ghost" id="xcsv">${ic.download} Export CSV</button></div>`)}`;
    return { html, mount: (el) => { $('#xcsv', el).addEventListener('click', () => { csv('firstgear-money-' + o.period + '.csv', [['Course', 'Income'], ...o.course, [], ['Method', 'Income'], ...o.method, [], ['Learner', 'Due'], ...d.shown.map((l) => [l.name, l.due]), ['Other learners', d.othersAmount]]); toast('Money report downloaded as CSV', 'ok'); }); } };
  },
};

/* ---------------- Cars ---------------- */
export const cars = {
  title: 'Cars',
  render() {
    const o = A.owner(period()), fl = o.fleet, live = fl.filter((c) => c.active !== false);
    const bm = Object.fromEntries(o.breaks), cost = Object.fromEntries(o.cost);
    const fines = o.fines;
    const rows = fl.map((c) => ({ ...c, bk: c.breaks.length, run: cost[c.name] || 0, fn: fines.filter((f) => f.car === c.id).reduce((s, f) => s + f.amount, 0) }));
    const html = `${hero(o, 'Cars', 'Running cost, breakdowns and fines for every vehicle.', false)}
    <div class="kpis kpis--o">
      ${kpi({ label: 'Vehicles', count: live.length, sub: `${live.filter((c) => c.kind === 'car').length} cars and ${live.filter((c) => c.kind === 'scooter').length} scooters${fl.length > live.length ? `, ${fl.length - live.length} not in use` : ''}`, icon: 'car' })}
      ${kpi({ label: 'Off road', count: o.offRoad, sub: o.offRoad ? fl.filter((c) => c.status === 'off').map((c) => esc(c.name)).join(', ') : 'None', icon: 'wrench', kind: o.offRoad ? 'bad' : 'ok' })}
      ${kpi({ label: 'Running cost, month', count: o.cost.reduce((s, x) => s + x[1], 0), fmt: 'inr', sub: 'Fuel and service, top 6 cars', icon: 'fuel' })}
      ${kpi({ label: 'Fines', count: fines.reduce((s, f) => s + f.amount, 0), fmt: 'inr', sub: `${fines.length} fine${fines.length === 1 ? '' : 's'} this month`, icon: 'warn', kind: fines.length ? 'warn' : 'ok' })}
    </div>
    <div class="cols2">
      ${card('Running cost by car', vbars(o.cost, { fmt: (v) => inr(v), hl: 'Car 7' }))}
      ${card('Breakdowns', hbars(o.breaks, { fmt: (v) => v + (v === 1 ? ' time' : ' times'), max: 4 }))}
    </div>
    ${card('Fines', fines.length ? table([{ h: 'Car', f: (f) => esc(fl.find((c) => c.id === f.car)?.name || f.car) }, { h: 'Reason', f: (f) => esc(f.reason) }, { h: 'Date', f: (f) => esc(f.date) }, { h: 'Driver', f: (f) => esc(f.driver) }, { h: 'Amount', c: 'num', f: (f) => `<b>${inr(f.amount)}</b>` }], fines, { cls: 'tbl--dense' }) : stateBox('empty', 'No fines', 'No fines this month.'))}
    ${card('All vehicles', table([{ h: 'Vehicle', f: (c) => `<b>${esc(c.name)}</b><small>${esc(c.model)} · ${esc(c.plate)}</small>` }, { h: 'Status', f: (c) => (c.active === false ? bdg('Not in use', 'info', 'x') : c.status === 'off' ? bdg('Off road', 'bad', 'warn') : bdg('OK', 'ok', 'check')) }, { h: 'Breakdowns', c: 'num', f: (c) => c.bk || '0' }, { h: 'Running cost', c: 'num', f: (c) => (c.run ? inr(c.run) : '-') }, { h: 'Fines', c: 'num', f: (c) => (c.fn ? inr(c.fn) : '-') }], rows, { cls: 'tbl--dense' }) + `<div class="row2c"><button class="btn btn--ghost" id="xcsv">${ic.download} Export CSV</button></div>`)}`;
    return { html, mount: (el) => { $('#xcsv', el).addEventListener('click', () => { csv('firstgear-cars.csv', [['Vehicle', 'Status', 'Breakdowns', 'Running cost', 'Fines'], ...rows.map((c) => [c.name, c.status === 'off' ? 'Off road' : 'OK', c.bk, c.run, c.fn])]); toast('Cars report downloaded as CSV', 'ok'); }); } };
  },
};

/* ---------------- Instructors ---------------- */
export const instructors = {
  title: 'Instructors',
  render() {
    const o = A.owner(period()), h = o.hours;
    const totalH = h.reduce((s, x) => s + x.hours, 0), totalP = h.reduce((s, x) => s + x.pay, 0);
    const html = `${hero(o, 'Instructors', 'Hours taught, pay and how their learners are doing.', false)}
    <div class="head rise"><div><b>Add a new instructor</b><p class="muted small">Creates their login. Only the Owner and the Office can do this.</p></div><button class="btn btn--primary" id="addI">Add instructor</button></div>
    <div class="kpis kpis--o">
      ${kpi({ label: 'Hours taught', value: totalH.toFixed(totalH % 1 ? 1 : 0) + ' h', sub: esc(LABEL[o.period]), icon: 'clock' })}
      ${kpi({ label: 'Instructor pay', count: totalP, fmt: 'inr', sub: 'Rs 300 for every hour taught', icon: 'rupee' })}
      ${kpi({ label: 'Best pass rate', value: Math.max(...h.map((x) => x.pass)) + '%', sub: esc(h.slice().sort((a, b) => b.pass - a.pass)[0].name), icon: 'check', kind: 'ok' })}
      ${kpi({ label: 'Busiest', value: Math.max(...h.map((x) => x.util)) + '%', sub: esc(h.slice().sort((a, b) => b.util - a.util)[0].name) + ' · time booked', icon: 'trend' })}
    </div>
    <div class="cols2">
      ${card('Hours taught', hbars(h.map((x) => [x.name, x.hours]), { fmt: (v) => v + ' h' }))}
      ${card('First-time pass rate', hbars(h.map((x) => [x.name, x.pass]), { fmt: (v) => v + '%', max: 100 }))}
    </div>
    ${card('Hours and pay', table([{ h: 'Instructor', f: (x) => `<span class="who">${av(x.name)}<b>${esc(x.name)}</b></span>` }, { h: 'Hours', c: 'num', f: (x) => x.hours }, { h: 'Pay', c: 'num', f: (x) => `<b>${inr(x.pay)}</b>` }, { h: 'Lessons done, month', c: 'num', f: (x) => x.done }, { h: 'Time booked', f: (x) => `<span class="lbar"><i style="width:${x.util}%"></i></span>${x.util}%` }, { h: 'Pass rate', c: 'num', f: (x) => x.pass + '%' }], h, { cls: 'tbl--dense' }) + `<p class="more">Total ${inr(totalP)} for ${totalH.toFixed(totalH % 1 ? 1 : 0)} hours</p>`)}`;
    return { html, mount(el, ctx) { const b = el.querySelector('#addI'); if (b) b.addEventListener('click', () => openAddInstructor({ done: () => setTimeout(() => ctx && ctx.refresh && ctx.refresh({ noAnim: true }), 400) })); } };
  },
};

/* ---------------- Learners and licences ---------------- */
export const learners = {
  title: 'Learners and licences',
  render() {
    const o = A.owner(period()), tr = A.tracker(), tn = o.tests;
    const rt = o.retake, tot = rt.first + rt.retake;
    const html = `${hero(o, 'Learners and licences', 'Where every learner is on the way to a licence.', false)}
    <div class="kpis kpis--o">
      ${kpi({ label: 'Learners', count: tr.rows.length, sub: 'On the roll today', icon: 'users' })}
      ${kpi({ label: 'Tests next week', count: tn.length, sub: `${tn.filter((l) => l.test.ready === 'ready').length} look ready`, icon: 'docs' })}
      ${kpi({ label: 'Passed first time', value: o.passRate + '%', sub: `${rt.first} of ${tot} passed on the first try`, icon: 'check', kind: 'ok' })}
      ${kpi({ label: 'Needed a retest', count: rt.retake, sub: `${rt.retake} of ${tot} tests`, icon: 'swap', kind: 'warn' })}
    </div>
    <div class="cols2">
      ${card('Where learners are', hbars(AR_STAGES(tr), {}))}
      ${card('Enquiry funnel', funnel(o.funnel))}
    </div>
    ${card('Tests next week', tn.length ? table([{ h: 'Learner', f: (l) => `<span class="who">${av(l.name)}<b>${esc(l.name)}</b></span>` }, { h: 'Test date', f: (l) => esc(AR.dm ? AR.dm(l.test.date) : l.test.date) }, { h: 'Ready', f: (l) => readyBadge(l.test.ready) }, { h: 'Instructor', f: (l) => esc(iname(l.instr)) }], tn, { cls: 'tbl--dense' }) : stateBox('empty', 'No tests next week', 'Nothing is booked.'))}
    ${card('Licences running out', table([{ h: 'Learner', f: (l) => `<b>${esc(l.name)}</b>` }, { h: 'Learner licence', f: (l) => licBadge(l.ll) || bdg('OK', 'ok', 'check') }, { h: 'Stage', f: (l) => esc(A_STAGE(l.stage)) }], tr.rows.filter((l) => l.ll && !['passed', 'failed'].includes(l.stage) && AR.licenceBadge(l.ll)), { cls: 'tbl--dense', empty: 'No licences close to expiry.' }))}`;
    return { html, mount() {} };
  },
};
const STAGE_NAMES = { docs: 'Documents', applied: 'LL applied', wait: 'Waiting 30 days', booked: 'Test booked', passed: 'Passed', failed: 'Failed' };
const A_STAGE = (k) => STAGE_NAMES[k] || k;
const AR_STAGES = (tr) => Object.entries(STAGE_NAMES).map(([k, n]) => [n, tr.counts[k] || 0]);

/* ---------------- Share report ---------------- */
export function openShare(sheet) {
  const o = A.owner(period()), link = 'firstgear.demo/r/dec-2026';
  const s = sheet({ title: 'Share report', html: `<p class="muted">December 2026 report · ${esc(LABEL[o.period])}</p>
    <dl class="dl"><dt>Income</dt><dd><b>${inr(o.income)}</b></dd><dt>New learners</dt><dd>${o.learners}</dd><dt>Pass rate</dt><dd>${o.passRate}%</dd><dt>Outstanding</dt><dd>${inr(o.dues.total)}</dd></dl>
    <div class="sharelink"><code>${link}</code><button class="btn btn--ghost btn--sm" id="shCopy">${ic.copy} Copy link</button></div>
    <div class="sheet__btns"><button class="btn btn--ghost" id="shWa">${ic.wa || ic.chat} Send on WhatsApp</button><button class="btn btn--primary" id="shPdf">${ic.download} Download PDF</button></div>` });
  $('#shCopy', s.el).addEventListener('click', async () => { try { await navigator.clipboard.writeText('https://' + link); } catch (e) { /* clipboard may be blocked */ } toast('Link copied', 'ok'); });
  $('#shWa', s.el).addEventListener('click', () => { toast('Opening WhatsApp with the report link', 'info'); s.close(); });
  $('#shPdf', s.el).addEventListener('click', () => { try { downloadReport(o.period); toast('Report saved as PDF to your downloads', 'ok'); } catch (e) { toast('Could not make the PDF. Try again.', 'bad'); } s.close(); });
}
