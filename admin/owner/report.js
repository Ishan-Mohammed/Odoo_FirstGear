/* Owner report as a real A4 PDF, built in the browser with no libraries. Same numbers as the screens. */
import * as A from '../aapi.js';
import { LABEL } from './state.js';

const W = 595, H = 842, M = 42;
const rs = (n) => 'Rs ' + (n < 0 ? '-' : '') + indian(Math.abs(Math.round(n)));
function indian(n) { const s = String(n); if (s.length <= 3) return s; const last = s.slice(-3), rest = s.slice(0, -3); return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last; }
const clean = (t) => String(t).replace(/[^\x20-\x7e]/g, (c) => ({ '·': '-', '–': '-', '—': '-' }[c] || '')).replace(/[\\()]/g, (c) => '\\' + c);
const tw = (t, size, bold) => [...String(t)].reduce((s, c) => s + (/\d/.test(c) ? 0.556 : /[,.\s:;|!i'l]/.test(c) ? 0.278 : /[A-Z]/.test(c) ? 0.68 : /[mwMW]/.test(c) ? 0.8 : 0.52) * (bold ? 1.04 : 1), 0) * size;

export function buildReport(period) {
  const o = A.owner(period), d = o.dues, fl = o.fleet;
  const pages = []; let ops, y;
  const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
  const newPage = () => { ops = []; pages.push(ops); y = H - M; footer(); };
  const T = (x, yy, t, size = 10, { bold = false, color = '#1a1a1a', right = false } = {}) => { const w = tw(t, size, bold); ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${hex(color)} rg ${(right ? x - w : x).toFixed(1)} ${yy.toFixed(1)} Td (${clean(t)}) Tj ET`); };
  const R = (x, yy, w, h, color) => ops.push(`${hex(color)} rg ${x.toFixed(1)} ${yy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
  const Ln = (yy, color = '#d9d9d9') => ops.push(`${hex(color)} RG 0.6 w ${M} ${yy} m ${W - M} ${yy} l S`);
  const need = (h) => { if (y - h < M + 30) newPage(); };
  function footer() { T(M, 24, 'FirstGear Driving School, Pune - Owner report - Confidential', 8, { color: '#888888' }); T(W - M, 24, 'Page ' + pages.length, 8, { color: '#888888', right: true }); }
  const h2 = (t) => { need(40); y -= 10; T(M, y, t.toUpperCase(), 11, { bold: true, color: '#d9480f' }); y -= 6; Ln(y, '#ff8a1f'); y -= 14; };
  const row = (cells, { bold = false, size = 9.5, gap = 14 } = {}) => { need(gap + 2); cells.forEach(([t, x, right]) => T(x, y, t, size, { bold, right })); y -= gap; };
  const bars = (items, fmt, max) => { const m = max || Math.max(1, ...items.map((i) => i[1])); items.forEach(([n, v]) => { need(16); T(M, y, n, 9.5); R(M + 130, y - 2, 240, 9, '#eeeeee'); R(M + 130, y - 2, Math.max(2, (v / m) * 240), 9, '#ff6a1f'); T(W - M, y, fmt(v), 9.5, { bold: true, right: true }); y -= 16; }); };

  newPage();
  R(0, H - 96, W, 96, '#ffb020'); R(0, H - 96, W, 5, '#ff6a1f');
  T(M, H - 44, 'FirstGear', 26, { bold: true, color: '#1a1100' }); T(M, H - 64, 'Driving School, Pune  -  Owner report', 11, { color: '#3b2a00' });
  T(W - M, H - 44, LABEL[period] + ' report', 15, { bold: true, color: '#1a1100', right: true }); T(W - M, H - 64, 'Generated Sun 20 Dec 2026, 10:00 AM  -  Month: December 2026', 9, { color: '#3b2a00', right: true });
  y = H - 124;

  h2('Summary');
  const kp = [['Income', rs(o.income)], ['New learners', String(o.learners)], ['First-time pass rate', o.passRate + '%'], ['Enquiry conversion', o.conversion + '%'], ['Outstanding', rs(d.total) + ' (' + d.count + ' learners)'], ['Cars off road', String(o.offRoad)]];
  kp.forEach(([l, v], i) => { const cx = M + (i % 3) * 170, cy = y - Math.floor(i / 3) * 52; R(cx, cy - 36, 160, 44, '#fff4e5'); T(cx + 8, cy - 8, l.toUpperCase(), 7.5, { color: '#7a5200', bold: true }); T(cx + 8, cy - 28, v, v.length > 16 ? 10 : 15, { bold: true }); });
  y -= 118;

  h2('Income by course'); bars(o.course, rs);
  h2('Income by payment method'); bars(o.method, rs);
  h2('Money'); row([['GST included in fees (18%)', M], [rs(o.gst), W - M, true]]); row([['Income after GST', M], [rs(o.net), W - M, true]]); row([['Government fees passed to RTO (no GST)', M], [rs(o.govt), W - M, true]]);
  h2('Enquiry funnel'); bars(o.funnel, (v) => String(v));
  h2('Who still owes us');
  row([['Learner', M], ['Course', M + 190], ['Due', W - M, true]], { bold: true }); Ln(y + 9);
  d.shown.forEach((l) => row([[l.name, M], [l.courseName, M + 190], [rs(l.due), W - M, true]]));
  row([[d.othersCount + ' more learners', M], [rs(d.othersAmount), W - M, true]]); row([['Total outstanding', M], [rs(d.total), W - M, true]], { bold: true });
  h2('Instructors');
  row([['Instructor', M], ['Hours', M + 200, true], ['Pay (Rs 300/h)', M + 310, true], ['Pass rate', W - M, true]], { bold: true }); Ln(y + 9);
  o.hours.forEach((h) => row([[h.name, M], [String(h.hours), M + 200, true], [rs(h.pay), M + 310, true], [h.pass + '%', W - M, true]]));
  row([['Total', M], [String(o.hours.reduce((s, h) => s + h.hours, 0)), M + 200, true], [rs(o.payUsed), M + 310, true]], { bold: true });
  h2('Cars');
  bars(o.cost, rs);
  const off = fl.filter((c) => c.status === 'off').map((c) => c.name);
  row([['Off road now', M], [off.join(', ') || 'None', W - M, true]]);
  row([['Breakdowns (month)', M], [o.breaks.map(([n, v]) => n + ' x' + v).join(', '), W - M, true]]);
  o.fines.forEach((f) => row([['Fine: ' + (fl.find((c) => c.id === f.car)?.name || f.car) + ' - ' + f.reason + ' (' + f.date + ')', M], [f.driver + '  ' + rs(f.amount), W - M, true]]));
  h2('First-time pass rate, last 6 months'); row(o.trend.map(([m, v], i) => [m + ' ' + v + '%', M + i * 85]));
  need(30); y -= 8; T(M, y, 'Figures are taken from the school records at the time of download.', 8, { color: '#888888' });

  /* assemble the PDF file */
  const objs = []; const add = (s) => (objs.push(s), objs.length);
  add('<< /Type /Catalog /Pages 2 0 R >>'); add(''); const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = pages.map((p) => { const body = p.join('\n'); const c = add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`); return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`); });
  objs[1] = `<< /Type /Pages /Kids [${kids.map((k) => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n'; const off2 = [];
  objs.forEach((s, i) => { off2.push(out.length); out += `${i + 1} 0 obj\n${s}\nendobj\n`; });
  const xr = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off2.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  return new Blob([out], { type: 'application/pdf' });
}

export function downloadReport(period) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(buildReport(period)); a.download = `FirstGear-owner-report-dec-2026-${period}.pdf`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
