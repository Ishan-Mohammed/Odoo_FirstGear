/* Demo data. The clock is fixed so every rule can be shown live: it is always Sunday 20 Dec 2026, 10:00 AM IST. */
import { seedAt } from '../time.js';
export const TODAY = '2026-12-20';
/* The app's "now": TODAY's date with the REAL time of day in India (IST). It keeps ticking, so cancel and
   reschedule cut-offs (3 hours before a lesson) and "that time has passed" follow the real clock. */
const IST_MS = 19800000, DAY_MS = 86400000;
const nowCalc = () => Date.parse(TODAY + 'T00:00:00+05:30') + ((Date.now() + IST_MS) % DAY_MS);
export let NOW_MS = nowCalc();
setInterval(() => { NOW_MS = nowCalc(); }, 10000);
export const NOW_MIN = 600;

export const INSTRUCTORS = [
  { id: 'ramesh', name: 'Ramesh Jadhav', w: false, fit: 96, years: 12 },
  { id: 'sunita', name: 'Sunita Pawar', w: true, fit: 91, years: 9 },
  { id: 'anil', name: 'Anil Gaikwad', w: false, fit: 84, years: 7 },
  { id: 'meera', name: 'Meera Kulkarni', w: true, fit: 89, years: 8 },
  { id: 'vikram', name: 'Vikram Salunkhe', w: false, fit: 87, years: 10 },
];
export const CARS = [  // the full fleet, exactly as the school listed it (same as the database); the first three stay first so existing booking order is unchanged
  { id: 'car3', name: 'Car 3', model: 'Swift', plate: 'MH12 CD 3302', kind: 'car' },
  { id: 'car5', name: 'Car 5', model: 'i10', plate: 'MH12 EF 5150', kind: 'car' },
  { id: 'car7', name: 'Car 7', model: 'Swift', plate: 'MH12 AB 4521', kind: 'car' },
  { id: 'car1', name: 'Car 1', model: 'Wagon R', plate: 'MH12 AA 1101', kind: 'car' },
  { id: 'car2', name: 'Car 2', model: 'Swift', plate: 'MH12 BC 2202', kind: 'car' },
  { id: 'car4', name: 'Car 4', model: 'Wagon R', plate: 'MH12 DE 4403', kind: 'car' },
  { id: 'car6', name: 'Car 6', model: 'Swift', plate: 'MH12 FG 6604', kind: 'car' },
  { id: 'car8', name: 'Car 8', model: 'i10', plate: 'MH12 GH 8805', kind: 'car' },
  { id: 'car9', name: 'Car 9', model: 'Wagon R', plate: 'MH12 HJ 9906', kind: 'car' },
  { id: 'car10', name: 'Car 10', model: 'Swift', plate: 'MH12 JK 1010', kind: 'car' },
  { id: 'car11', name: 'Car 11', model: 'i10', plate: 'MH12 KL 1111', kind: 'car' },
  { id: 'car12', name: 'Car 12', model: 'Swift', plate: 'MH12 LM 1212', kind: 'car' },
  { id: 's1', name: 'Scooter S1', model: 'Scooter', plate: 'MH12 SA 0101', kind: 'scooter' },
  { id: 's2', name: 'Scooter S2', model: 'Scooter', plate: 'MH12 SB 0202', kind: 'scooter' },
  { id: 's3', name: 'Scooter S3', model: 'Scooter', plate: 'MH12 SC 0303', kind: 'scooter' },
  { id: 's4', name: 'Scooter S4', model: 'Scooter', plate: 'MH12 SD 0404', kind: 'scooter' },
  { id: 's5', name: 'Scooter S5', model: 'Scooter', plate: 'MH12 SE 0505', kind: 'scooter' },
  { id: 's6', name: 'Scooter S6', model: 'Scooter', plate: 'MH12 SF 0606', kind: 'scooter' },
];
export const PUNE_AREAS = ['Kothrud', 'Baner', 'Aundh', 'Hinjewadi', 'Viman Nagar'];

const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* Lessons of other learners (they block instructors and cars). Built once, never changes. */
export const OTHERS = (() => {
  const out = [];
  const D = (n) => addDays(TODAY, n);
  const add = (date, start, instr, car) => out.push({ date, start, dur: 45, instr, car });
  // Monday 21 Dec: no woman instructor is free at 8:30 AM (rule 6 demo)
  add(D(1), 420, 'sunita', 'car5'); add(D(1), 465, 'sunita', 'car5'); add(D(1), 510, 'sunita', 'car5');
  add(D(1), 465, 'meera', 'car7'); add(D(1), 510, 'meera', 'car7'); add(D(1), 555, 'meera', 'car7');
  // Tuesday 22 Dec: Car 7 is taken 7:00 to 7:45 (rule 2 inline message demo)
  add(D(2), 420, 'anil', 'car7');
  const clash = (e) => out.some((o) => o.date === e.date && (o.instr === e.instr || o.car === e.car) && e.start < o.start + o.dur && o.start < e.start + e.dur);
  for (let d = 0; d < 7; d++) {
    const r = rng(7000 + d * 13), date = D(d);
    INSTRUCTORS.forEach((ins, ii) => {
      for (let s = 360, k = 0; s + 45 <= 1200; s += 45, k++) {
        if (r() < 0.3) {
          const e = { date, start: s, dur: 45, instr: ins.id, car: ['car5', 'car7', 'car3'][(ii + k) % 3] };
          if (!clash(e) && !(date === D(1) && ins.id === 'ramesh' && s < 480)) out.push(e);
        }
      }
    });
  }
  return out;
})();

export const QUESTIONS_NOTE = 'Practice questions live in questions.js';

export function fresh() {
  const done = [
    [1, '2026-12-05', 540, 'ramesh', 'car3', 'First lesson: controls, mirrors and moving off smoothly.', 4],
    [2, '2026-12-06', 540, 'ramesh', 'car3', 'Good clutch bite point. Keep eyes up.', 4],
    [3, '2026-12-08', 480, 'ramesh', 'car3', 'Steering is steady. Start practising gear changes.', 4],
    [4, '2026-12-09', 480, 'ramesh', 'car3', 'Gear changes smoother. Watch the speed on turns.', 4],
    [5, '2026-12-10', 540, 'anil', 'car5', 'Calm in light traffic. Indicate earlier.', 4],
    [6, '2026-12-12', 480, 'ramesh', 'car3', 'First time on Paud Road. Kept lane well.', 4],
    [7, '2026-12-13', 540, 'ramesh', 'car3', 'Roundabout practice went well.', 4],
    [8, '2026-12-15', 480, 'ramesh', 'car3', 'Steering confident in traffic.', 4],
    [9, '2026-12-16', 480, 'ramesh', 'car3', 'Good clutch control on a slope.', 4],
    [10, '2026-12-17', 480, 'ramesh', 'car3', 'Lane change smoother. Check the blind spot.', 4],
    [11, '2026-12-18', 480, 'ramesh', 'car3', 'Reverse parking improving, watch mirrors.', 3],
    [12, '2026-12-19', 480, 'ramesh', 'car3', 'Hill start still rolls back. Practise handbrake release.', 3],
  ].map(([no, date, start, instr, car, note, stars]) => ({ id: 'l' + no, no, date, start, dur: 45, instr, car, pickup: 'Kothrud, Paud Road', status: 'done', note, stars }));
  const lessons = [
    ...done,
    { id: 'l-late', no: null, date: '2026-12-14', start: 480, dur: 45, instr: 'ramesh', car: 'car3', pickup: 'Kothrud, Paud Road', status: 'late', note: '' },
    { id: 'l13', no: 13, date: TODAY, start: 720, dur: 45, instr: 'ramesh', car: 'car3', pickup: 'Kothrud, Paud Road', status: 'upcoming', deducted: false },
    { id: 'l14', no: 14, date: addDays(TODAY, 1), start: 420, dur: 45, instr: 'ramesh', car: 'car3', pickup: 'Kothrud, Paud Road', status: 'upcoming', deducted: false },
  ];
  return {
    v: 1,
    learner: { name: 'Aarav Deshmukh', area: 'Kothrud (Paud Road), Pune', pickup: 'Kothrud, Paud Road', parent: 'Prakash Deshmukh', usual: 'ramesh', course: 'Car + Licence', fee: 10500, total: 20, phone: '98230 41782' },
    left: 8,
    lessons,
    skills: [['Steering', 85], ['Clutch', 75], ['Lane change', 70], ['Reverse parking', 55], ['Hill start', 45]],
    ready: 62,
    licence: { issue: '2026-12-04' },
    docs: [
      { id: 'aadhaar', name: 'Aadhaar card', status: 'verified' },
      { id: 'address', name: 'Address proof', status: 'uploaded' },
      { id: 'photos', name: 'Passport photos', status: 'pending' },
    ],
    invoices: [
      { id: 'INV-2041', date: '2026-12-03', base: 4449, gst: 801, amount: 5250, status: 'paid', method: 'UPI', kind: 'course', desc: 'Car + Licence, first half' },
      { id: 'INV-2042', date: '2026-12-20', base: 4449, gst: 801, amount: 5250, status: 'due', kind: 'course', desc: 'Car + Licence, balance (due before test)' },
    ],
    journey: { stage: 'wait', testBooked: false, testDate: null, result: null, rated: false, changed: null },
    practice: { best: null, attempts: 0 },
    notifications: [
      { id: 'n1', text: 'Reminder: Tomorrow 7:00 AM lesson with Ramesh', when: '', at: seedAt(TODAY, '9:00 AM'), read: false },
      { id: 'n2', text: 'Your Aadhaar card was verified', when: '', at: Date.parse('2026-12-04T11:00:00+05:30'), read: true },
    ],
    demo: { fail: false },
  };
}
