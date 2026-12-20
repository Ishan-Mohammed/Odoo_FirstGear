/* Admin data: office staff and owner. One store ('fg_admin_v1').
   It only keeps what the other two stores do not: the 20-learner roster (licence, documents, balance), enquiries,
   payments, the full fleet and staff notifications. Lessons, cars 3/5/7, fines and instructors stay in the school store
   (instructor/data.js) and Aarav stays in the learner store, so every side sees the same facts. */
import { TODAY } from '../learner/seed.js';
import { seedAt } from '../time.js';

export const NOW_MIN = 600;
export const RATE = 300;
export const GOV_FEE = 200, EXTRA = { base: 450, gst: 81, total: 531 };
export const METHODS = ['Cash', 'Card', 'UPI'];
export const AREAS = ['Kothrud', 'Baner', 'Aundh', 'Hinjewadi', 'Viman Nagar', 'Hadapsar', 'Katraj', 'Wakad'];
export const COURSES = [
  { id: 'carlic', name: 'Car + Licence', price: 10500, lessons: 20, veh: 'car', blurb: 'Lessons, learner licence help and test booking' },
  { id: 'carlearn', name: 'Car Learner', price: 7500, lessons: 20, veh: 'car', blurb: 'Car lessons only' },
  { id: 'two', name: 'Two-Wheeler', price: 4500, lessons: 10, veh: 'scooter', blurb: 'Scooter lessons, 30 minutes each' },
  { id: 'refresh', name: 'Refresher', price: 3000, lessons: 6, veh: 'car', blurb: 'For people who already hold a licence' },
];
export const ACCOUNTS = { officepep: { id: 'officepep', kind: 'office', name: 'Office team' }, owner: { id: 'owner', kind: 'owner', name: 'Owner' } };
export const INSTR_NAMES = { ramesh: 'Ramesh Jadhav', sunita: 'Sunita Pawar', anil: 'Anil Gaikwad', meera: 'Meera Kulkarni', vikram: 'Vikram Salunkhe' };
export const WOMEN = ['sunita', 'meera'];
export const INACTIVE = new Set();   // instructors the school has deactivated (filled from the database; their history stays)
export const STAGES = [['docs', 'Documents'], ['applied', 'LL applied'], ['wait', 'Waiting'], ['booked', 'Test booked'], ['passed', 'Passed'], ['failed', 'Failed']];

/* owner numbers that are fixed by the school's books. Live payments and enrolments are added on top. */
export const OWNER = {
  income: { today: 18500, week: 148000, month: 642000 }, learners: { today: 4, week: 29, month: 118 },
  passRate: 72, conversion: 41, dues: 186000, duesCount: 23, duesAge: [112000, 49000, 25000],
  course: [['Car + Licence', 296000], ['Car Learner', 187500], ['Two-Wheeler', 87500], ['Refresher', 28000], ['Extra lessons', 27000], ['Licence services', 16000]],
  method: [['UPI', 321000], ['Cash', 192600], ['Card', 128400]],
  cost: [['Car 7', 21400], ['Car 3', 9800], ['Car 5', 8900], ['Car 1', 8200], ['Car 2', 7600], ['Car 4', 7100]],
  funnel: [['Enquiries', 59], ['Contacted', 41], ['Trials', 33], ['Enrolled', 24]],
  trend: [['Jul', 61], ['Aug', 64], ['Sep', 66], ['Oct', 69], ['Nov', 70], ['Dec', 72]],
  breaks: [['Car 7', 3], ['Car 2', 2], ['Car 4', 1], ['Car 5', 1]],
  instrPass: { ramesh: 74, sunita: 78, anil: 66, meera: 72 },
  util: { ramesh: 88, sunita: 84, anil: 71, meera: 79 },
  lessonsDone: { ramesh: 110, sunita: 104, anil: 80, meera: 94 },
  retake: { first: 18, retake: 7 },
};

const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const day = (n) => addDays(TODAY, n);
const phone = (i) => '98' + String(22000000 + i * 3711913 % 77999999).padStart(8, '0').slice(0, 8);

/* The demo school has 10 learners (the rest of the names live only in real accounts and the database). */
const DROP_IDS = ['sneha', 'vikas', 'divya', 'tanvi', 'aditi', 'siddharth', 'isha', 'rahul', 'nikhil', 'meghna'], DROP_NAMES = ['Sneha Kulkarni', 'Vikas Pawar', 'Divya Rao', 'Tanvi Bhosale', 'Aditi Menon', 'Siddharth Kulkarni', 'Isha Bhide', 'Rahul Joshi', 'Nikhil Gadgil', 'Meghna Deshpande'];
const mentions = (t) => DROP_NAMES.some((n) => String(t || '').includes(n));
function trim10(s) {
  s.roster = s.roster.filter((r) => !DROP_IDS.includes(r.id));
  s.payments = s.payments.filter((p) => !DROP_IDS.includes(p.learner));
  s.enquiries = s.enquiries.filter((e) => !(e.learner && DROP_IDS.includes(e.learner)) && !DROP_NAMES.includes(e.name));
  s.notifs = s.notifs.filter((n) => !mentions(n.text));
  return s;
}
export function fresh() { return trim10(fresh0()); }
function fresh0() {
  /* [id, name, area, course, instr, llDaysAgo|null, docs, paid, testInDays|null, readiness, stage, extra] */
  const rows = [
    ['aarav', 'Aarav Deshmukh', 'Kothrud', 'carlic', 'ramesh', 16, 'ok', 5250, null, null, 'wait', { parent: 'Prakash Deshmukh' }],
    ['rohan', 'Rohan Shinde', 'Aundh', 'carlic', 'ramesh', 90, 'ok', 7500, 3, 'ready', 'booked'],
    ['pooja', 'Pooja Joshi', 'Viman Nagar', 'carlic', 'ramesh', 40, 'ok', 5250, null, null, 'wait', { women: true }],
    ['sneha', 'Sneha Kulkarni', 'Baner', 'carlearn', 'ramesh', null, 'ok', 3750, null, null, 'applied'],
    ['vikas', 'Vikas Pawar', 'Katraj', 'carlic', 'ramesh', null, 'ok', 5250, null, null, 'applied'],
    ['kunal', 'Kunal Mehta', 'Hadapsar', 'carlic', 'ramesh', 174, 'ok', 5250, 5, 'notyet', 'booked'],
    ['priya', 'Priya Nair', 'Wakad', 'carlearn', 'sunita', null, 'pend', 3750, null, null, 'docs'],
    ['neha', 'Neha Patil', 'Hinjewadi', 'carlic', 'sunita', 22, 'ok', 5250, null, null, 'wait', { women: true }],
    ['ananya', 'Ananya Gokhale', 'Kalyani Nagar', 'carlic', 'sunita', 80, 'ok', 10500, 1, 'ready', 'booked'],
    ['ishaan', 'Ishaan Kapoor', 'Baner', 'carlic', 'meera', 70, 'ok', 10500, 4, 'ready', 'booked'],
    ['divya', 'Divya Rao', 'Aundh', 'carlic', 'meera', null, 'pend', 5250, null, null, 'docs'],
    ['tanvi', 'Tanvi Bhosale', 'Hinjewadi', 'carlearn', 'meera', 45, 'ok', 7500, null, null, 'wait'],
    ['aditi', 'Aditi Menon', 'Hadapsar', 'carlic', 'sunita', 35, 'ok', 5250, null, null, 'wait'],
    ['sameer', 'Sameer Khan', 'Wakad', 'carlic', 'meera', 60, 'ok', 10500, 2, 'almost', 'booked'],
    ['siddharth', 'Siddharth Kulkarni', 'Kothrud', 'two', 'ramesh', 50, 'ok', 4500, 6, 'almost', 'booked', { done: 9, ready: 74 }],
    ['isha', 'Isha Bhide', 'Baner', 'two', 'sunita', 62, 'ok', 4500, 3, 'notyet', 'booked', { women: true, done: 7, ready: 48 }],
    ['rahul', 'Rahul Joshi', 'Aundh', 'refresh', 'meera', 400, 'ok', 3000, null, null, 'passed', { done: 6, ready: 100 }],
    ['nikhil', 'Nikhil Gadgil', 'Hinjewadi', 'carlic', 'ramesh', 75, 'ok', 10500, 1, 'almost', 'booked', { done: 17, ready: 72 }],
    ['meghna', 'Meghna Deshpande', 'Viman Nagar', 'carlearn', 'sunita', 55, 'ok', 7500, 5, 'notyet', 'booked', { women: true, done: 11, ready: 52 }],
    ['yash', 'Yash Thakur', 'Katraj', 'carlic', 'meera', 85, 'ok', 10500, 2, 'ready', 'booked', { done: 19, ready: 90 }],
  ];
  const roster = rows.map(([id, name, area, course, instr, ll, docs, paid, test, tr, stage, x = {}], i) => {
    const c = COURSES.find((k) => k.id === course);
    return {
      id, name, area, phone: x.phone || phone(i + 3), course, vehicle: c.veh, instr, parent: x.parent || '', women: !!x.women, fee: c.price, paid,
      ll: ll == null ? null : addDays(TODAY, -ll), applied: stage !== 'docs', docs: docs === 'ok' ? ['ok', 'ok', 'ok'] : ['ok', 'up', 'pend'], stage,
      test: test == null ? null : { date: day(test), time: 540 + (i % 5) * 30, ready: tr }, done: x.done, ready: x.ready, joined: day(-20 - i * 3), car: ['car3', 'car5', 'car3'][i % 3],
      extra: 0, notes: [], retest: null,
    };
  });
  const E = (id, name, col, o) => ({ id, name, col, phone: phone(id.length + name.length), area: 'Kothrud', vehicle: 'car', source: 'call', ll: false, pickup: '', notes: '', trial: null, ...o });
  const enquiries = [
    E('q1', 'Aditya Phadke', 'new', { area: 'Baner', vehicle: 'scooter', source: 'call', ll: false, notes: 'Wants scooter lessons after work' }),
    E('q2', 'Shruti Bapat', 'new', { area: 'Kothrud', vehicle: 'car', source: 'whatsapp', ll: false, notes: 'Nervous. Wants a trial first.', women: true }),
    E('q3', 'Manish Kale', 'contacted', { area: 'Hadapsar', vehicle: 'car', source: 'call', ll: false, notes: 'No learner licence yet' }),
    E('q4', 'Rhea Sharma', 'trialdone', { area: 'Aundh', vehicle: 'scooter', source: 'call', ll: true, notes: 'Trial went well' }),
    E('q5', 'Atharv Joshi', 'trialdone', { area: 'Katraj', vehicle: 'car', source: 'walk-in', ll: false, course: 'carlic', notes: 'Just turned 18. Father Prakash Joshi is enrolling him. Car + Licence.', parent: 'Prakash Joshi' }),
    E('q6', 'Omkar Patil', 'lost', { area: 'Wakad', vehicle: 'car', source: 'call', ll: true, notes: 'Chose another school' }),
    ...['Divya Rao', 'Tanvi Bhosale', 'Ananya Gokhale', 'Neha Patil'].map((n, i) => E('e' + i, n, 'enrolled', { area: 'Pune', source: ['walk-in', 'whatsapp', 'call', 'call'][i], ll: true, learner: ['divya', 'tanvi', 'ananya', 'neha'][i] })),
  ];
  const P = (id, date, learner, amount, method, course, desc, o = {}) => ({ id, date, learner, amount, method, course, desc, ...o });
  const payments = [
    P('p1', TODAY, 'neha', 5250, 'UPI', 'carlic', 'Car + Licence, first half', { inv: 'INV-2051', govt: true }),
    P('p2', TODAY, 'yash', 6000, 'Card', 'carlic', 'Car + Licence, balance', { inv: 'INV-2052' }),
    P('p3', TODAY, 'tanvi', 4500, 'Cash', 'carlearn', 'Car Learner, balance', { inv: 'INV-2053' }),
    P('p4', TODAY, 'siddharth', 2750, 'UPI', 'two', 'Two-Wheeler, balance', { inv: 'INV-2054' }),
    P('p5', day(-1), 'ishaan', 5250, 'UPI', 'carlic', 'Car + Licence, balance', { inv: 'INV-2047' }),
    P('p6', day(-1), 'meghna', 3750, 'Cash', 'carlearn', 'Car Learner, first half', { inv: 'INV-2048' }),
    P('p7', day(-2), 'ananya', 5250, 'Card', 'carlic', 'Car + Licence, balance', { inv: 'INV-2045' }),
    P('p8', day(-3), 'rahul', 3000, 'Cash', 'refresh', 'Refresher, full fee', { inv: 'INV-2044' }),
    P('p9', day(-4), 'aarav', 5250, 'UPI', 'carlic', 'Car + Licence, first half', { inv: 'INV-2041', date0: '2026-12-03' }),
    P('p10', day(-5), 'nikhil', 5250, 'UPI', 'carlic', 'Car + Licence, balance', { inv: 'INV-2040' }),
    P('p11', day(-6), 'sameer', 5250, 'Card', 'carlic', 'Car + Licence, balance', { inv: 'INV-2039' }),
    P('p12', day(-7), 'isha', 2250, 'Cash', 'two', 'Two-Wheeler, first half', { inv: 'INV-2036' }),
  ];
  payments.find((p) => p.id === 'p9').date = '2026-12-03';
  const car = (id, name, model, plate, o = {}) => ({ id, name, model, plate, kind: 'car', status: 'ok', service: day(40 + id.length * 3), insurance: day(120), puc: day(150), fuel: [[day(-2), 1150], [day(-8), 1200]], svc: [[day(-35), 'Oil and filter', 1800]], breaks: [], alert: '', ...o });
  const sc = (id, name, plate, o = {}) => ({ id, name, model: 'Scooter', plate, kind: 'scooter', status: 'ok', service: day(60), insurance: day(160), puc: day(170), fuel: [[day(-3), 420]], svc: [[day(-50), 'General service', 900]], breaks: [], alert: '', ...o });
  const fleet = [
    car('car1', 'Car 1', 'Wagon R', 'MH12 AA 1101'), car('car2', 'Car 2', 'Swift', 'MH12 BC 2202', { service: '2027-01-05', alert: 'Car 2 service due 5 Jan', breaks: [[day(-12), 'Clutch'], [day(-26), 'Battery']] }),
    car('car3', 'Car 3', 'Swift', 'MH12 CD 3302'), car('car4', 'Car 4', 'Wagon R', 'MH12 DE 4403', { breaks: [[day(-9), 'Tyre']] }), car('car5', 'Car 5', 'i10', 'MH12 EF 5150'),
    car('car6', 'Car 6', 'Swift', 'MH12 FG 6604'), car('car7', 'Car 7', 'Swift', 'MH12 AB 4521'), car('car8', 'Car 8', 'i10', 'MH12 GH 8805'),
    car('car9', 'Car 9', 'Wagon R', 'MH12 HJ 9906', { puc: '2026-12-30', alert: 'Car 9 pollution certificate due 30 Dec' }), car('car10', 'Car 10', 'Swift', 'MH12 JK 1010'), car('car11', 'Car 11', 'i10', 'MH12 KL 1111'), car('car12', 'Car 12', 'Swift', 'MH12 LM 1212'),
    sc('s1', 'Scooter S1', 'MH12 SA 0101'), sc('s2', 'Scooter S2', 'MH12 SB 0202'), sc('s3', 'Scooter S3', 'MH12 SC 0303'),
    sc('s4', 'Scooter S4', 'MH12 SD 0404', { insurance: '2026-12-27', alert: 'Scooter S4 insurance expires 27 Dec' }), sc('s5', 'Scooter S5', 'MH12 SE 0505'), sc('s6', 'Scooter S6', 'MH12 SF 0606'),
  ];
  const f7 = fleet.find((c) => c.id === 'car7');
  f7.breaks = [[day(-3), "Won't start"], [day(-14), 'Brakes'], [day(-22), 'Overheating']]; f7.svc.unshift([TODAY, 'In progress at workshop', 0]); f7.fuel = [[day(-12), 1300], [day(-17), 1220], [day(-22), 1260]];
  return {
    v: 1, seq: 100, roster, enquiries, payments, fleet,
    notifs: [
      { id: 'a1', kind: 'breakdown', text: 'Breakdown reported by Anil Gaikwad · Car 7', when: '', at: seedAt(TODAY, 'Yesterday'), read: false },
      { id: 'a2', kind: 'late', text: 'Late cancel · Kunal Mehta 11:15 AM · lesson used', when: '', at: seedAt(TODAY, '8:45 AM'), read: false },
      { id: 'a3', kind: 'doc', text: 'Document uploaded · Aarav Deshmukh · Address proof', when: '', at: seedAt(TODAY, '8:20 AM'), read: false },
      { id: 'a4', kind: 'licence', text: "Licence expiring · Kunal Mehta's learner licence in 9 days (29 Dec)", when: '', at: seedAt(TODAY, '8:00 AM'), read: false },
    ],
    reminders: 14, duesOthers: 0, live: { income: 0, learners: 0 }, sentReminders: [], jobs: [],
  };
}

const KEY = 'fg_admin_v1';
let state = load();
const subs = new Set();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return trim10(s); } catch (e) { /* ignore */ } return fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ } };
export const get = () => state;
export function set(fn) { fn(state); save(); subs.forEach((f) => f(state)); }
export function reset() { state = fresh(); save(); subs.forEach((f) => f(state)); }
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
