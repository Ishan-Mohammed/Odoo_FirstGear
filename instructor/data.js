/* School data for the instructor area. One store, saved to localStorage ('fg_school_v1').
   Aarav Deshmukh lives in the LEARNER store (learner/store.js): the instructor side reads and writes it there,
   so a note or a moved lesson shows up on both sides. */
import { TODAY } from '../learner/seed.js';
import { seedAt } from '../time.js';

const S_ = (text, when) => [text, '', false, seedAt(TODAY, when)];   // seed notification: [text, label, read, real time]
export const NOW_MIN = 600;                       // demo clock: 10:00 AM
export const RATE = 300;                          // Rs per hour, every instructor
export const SKILLS = ['Steering', 'Clutch control', 'Gear change', 'Lane change', 'Reverse parking', 'Hill start', 'Mirrors', 'Parking'];
export const LOGINS = [
  { id: 'ramesh', email: 'ramesh@firstgear.demo', name: 'Ramesh Jadhav' },
  { id: 'sunita', email: 'sunita@firstgear.demo', name: 'Sunita Pawar' },
  { id: 'anil', email: 'anil@firstgear.demo', name: 'Anil Gaikwad' },
  { id: 'meera', email: 'meera@firstgear.demo', name: 'Meera Kulkarni' },
  { id: 'vikram', email: 'vikram@firstgear.demo', name: 'Vikram Salunkhe' },
];
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const day = (n) => addDays(TODAY, n);

const SK = (a) => SKILLS.map((n, i) => [n, a[i]]);
/* learners: [id, name, area, pickup, instr, done, readiness, skills[8], flags] */
const L = (id, name, area, instr, done, ready, sk, x = {}) => ({
  id, name, area, pickup: `${area}, Pune`, phone: x.phone || '98' + String(50000000 + (id.length * 7919 + name.length * 104729) % 49999999), instr, done, total: 20, ready, skills: SK(sk),
  women: !!x.women, test: x.test || null, stage: x.stage || 'wait', prev: x.prev || null, reassigned: x.reassigned || null, linked: !!x.linked, notes: x.notes || [],
});
/* notes: [no, daysAgo, instr, text, stars] */
const N = (id, rows) => rows.map(([no, ago, instr, text, stars], i) => ({ id: `${id}-n${no}`, no, date: day(-ago), instr, text, stars }));

const DROP_IDS = ['sneha', 'vikas', 'divya', 'tanvi', 'aditi', 'siddharth', 'isha', 'rahul', 'nikhil', 'meghna'], DROP_NAMES = ['Sneha Kulkarni', 'Vikas Pawar', 'Divya Rao', 'Tanvi Bhosale', 'Aditi Menon', 'Siddharth Kulkarni', 'Isha Bhide', 'Rahul Joshi', 'Nikhil Gadgil', 'Meghna Deshpande'];
const mentions = (t) => DROP_NAMES.some((n) => String(t || '').includes(n));
function trim10(s) {
  s.learners = s.learners.filter((l) => !DROP_IDS.includes(l.id));
  s.lessons = s.lessons.filter((l) => !DROP_IDS.includes(l.learner));
  Object.keys(s.notifs || {}).forEach((k) => { s.notifs[k] = s.notifs[k].filter((n) => !mentions(n[0])); });
  return s;
}
export function fresh() { return trim10(fresh0()); }
function fresh0() {
  const learners = [
    L('rohan', 'Rohan Shinde', 'Aundh', 'ramesh', 18, 92, [90, 88, 85, 90, 82, 80, 88, 85], { test: 'Ready', stage: 'test', notes: N('rohan', [[16, 6, 'ramesh', 'Parallel parking is clean now. Ready for mocks.', 5], [17, 3, 'ramesh', 'Hill start smooth. Good mirror habit.', 5], [18, 1, 'ramesh', 'Confident all round. Test ready.', 5]]) }),
    L('pooja', 'Pooja Joshi', 'Viman Nagar', 'ramesh', 9, 55, [62, 55, 58, 50, 40, 42, 60, 48], { women: true, notes: N('pooja', [[7, 8, 'sunita', 'Steady on straights. Needs gear change timing.', 3], [8, 4, 'ramesh', 'Nervous at turns, but listens well.', 3], [9, 2, 'ramesh', 'Better clutch control today.', 4]]) }),
    L('sneha', 'Sneha Kulkarni', 'Baner', 'ramesh', 5, 40, [55, 45, 40, 35, 25, 30, 48, 30], { notes: N('sneha', [[4, 5, 'ramesh', 'Good with steering. Practise reverse parking.', 3], [5, 2, 'ramesh', 'Gear changes smoother.', 3]]) }),
    L('vikas', 'Vikas Pawar', 'Katraj', 'ramesh', 3, 25, [40, 30, 28, 20, 10, 12, 35, 15], { prev: 'Anil Gaikwad', reassigned: 'ramesh', notes: N('vikas', [[1, 9, 'anil', 'First drive. Learns fast, a bit tense on the clutch.', 3], [2, 6, 'anil', 'Moving off smoothly now. Keep both hands on the wheel.', 3], [3, 3, 'anil', 'Better in traffic. Work on mirrors before turning.', 3]]) }),
    L('kunal', 'Kunal Mehta', 'Hadapsar', 'ramesh', 7, 38, [60, 50, 45, 40, 28, 25, 50, 35], { test: 'Not yet', notes: N('kunal', [[6, 7, 'ramesh', 'Struggles with reverse parking.', 2], [7, 4, 'ramesh', 'Slow progress. Needs more practice.', 2]]) }),
    L('aarav', 'Aarav Deshmukh', 'Kothrud (Paud Road)', 'ramesh', 12, 62, [85, 75, 70, 70, 55, 45, 60, 55], { linked: true, phone: '9823012345' }),
    L('priya', 'Priya Nair', 'Wakad', 'sunita', 4, 30, [50, 40, 35, 30, 20, 18, 40, 25], { notes: N('priya', [[3, 6, 'sunita', 'Good start. Practise smooth braking.', 3], [4, 3, 'sunita', 'Better observation.', 3]]) }),
    L('neha', 'Neha Patil', 'Hinjewadi', 'sunita', 10, 60, [70, 62, 60, 55, 45, 40, 62, 50], { women: true, notes: N('neha', [[9, 5, 'sunita', 'Confident in traffic. Hill start needs work.', 4], [10, 2, 'sunita', 'Lane changes are steady.', 4]]) }),
    L('ananya', 'Ananya Gokhale', 'Kalyani Nagar', 'sunita', 11, 66, [75, 68, 65, 60, 50, 48, 68, 55], { notes: N('ananya', [[10, 5, 'sunita', 'Reverse parking improving.', 4], [11, 2, 'sunita', 'Good control at low speed.', 4]]) }),
    L('aditi', 'Aditi Menon', 'Hadapsar', 'sunita', 6, 42, [58, 48, 45, 38, 28, 25, 50, 32], { prev: 'Anil Gaikwad', reassigned: 'sunita', notes: N('aditi', [[5, 8, 'anil', 'Calm driver. Practise hill starts.', 3], [6, 4, 'anil', 'Good progress on roundabouts.', 4]]) }),
    L('ishaan', 'Ishaan Kapoor', 'Baner', 'meera', 15, 78, [82, 78, 75, 72, 62, 60, 76, 68], { test: 'Ready', notes: N('ishaan', [[14, 5, 'meera', 'Very steady. Reverse parking nearly there.', 4], [15, 2, 'meera', 'Great mirror use.', 5]]) }),
    L('divya', 'Divya Rao', 'Aundh', 'meera', 2, 18, [35, 25, 22, 15, 8, 10, 28, 12], { notes: N('divya', [[1, 6, 'meera', 'Introduction lesson. Takes instructions well.', 3], [2, 3, 'meera', 'Moving off is smooth.', 3]]) }),
    L('tanvi', 'Tanvi Bhosale', 'Hinjewadi', 'meera', 6, 45, [62, 52, 48, 42, 30, 28, 52, 38], { notes: N('tanvi', [[5, 6, 'meera', 'Needs a touch more confidence.', 3], [6, 2, 'meera', 'Better clutch control.', 3]]) }),
    L('sameer', 'Sameer Khan', 'Wakad', 'meera', 8, 50, [66, 58, 55, 48, 35, 30, 56, 40], { prev: 'Anil Gaikwad', reassigned: 'meera', notes: N('sameer', [[7, 7, 'anil', 'Strong steering. Watch speed near junctions.', 3], [8, 3, 'anil', 'Gear changes are smooth.', 4]]) }),
    L('yash', 'Yash Thakur', 'Katraj', 'meera', 19, 90, [88, 85, 84, 86, 80, 78, 90, 84], { test: 'Ready', stage: 'test', notes: N('yash', [[18, 4, 'meera', 'Steady in traffic. Parking is clean.', 5], [19, 1, 'meera', 'Confident all round. Test ready.', 5]]) }),
  ];
  /* lessons [id, date, start, instr, car, learner, status, noteDone] */
  const ls = [];
  const add = (id, date, start, instr, car, learner, status, noteDone, extra = {}) => ls.push({ id, date, start, dur: 45, instr, car, learner, status, noteDone: !!noteDone, ...extra });
  add('s1', TODAY, 360, 'ramesh', 'car3', 'rohan', 'done', true, { text: 'Confident all round. Test ready.', stars: 5 });
  add('s2', TODAY, 405, 'ramesh', 'car3', 'pooja', 'done', false);
  add('s5', TODAY, 675, 'ramesh', 'car3', 'kunal', 'late', false, { cancelledAt: '8:45 AM' });
  add('s6', TODAY, 450, 'sunita', 'car5', 'priya', 'done', false);
  add('s7', TODAY, 675, 'sunita', 'car5', 'neha', 'upcoming', false);
  add('s8', TODAY, 735, 'sunita', 'car5', 'ananya', 'upcoming', false);
  add('s9', TODAY, 780, 'meera', 'car5', 'ishaan', 'upcoming', false);
  /* Anil's lessons that were moved because he is on leave 20 to 22 Dec */
  add('s13', day(2), 930, 'meera', 'car5', 'sameer', 'upcoming', false, { movedFrom: 'anil' });
  /* the week ahead (Mon 21 to Sat 26): a few lessons each so Schedule is never empty */
  const plan = { ramesh: ['rohan', 'pooja', 'kunal'], sunita: ['priya', 'neha', 'ananya'], meera: ['ishaan', 'sameer', 'yash'] };
  const base = { ramesh: [360, 'car3', 90, 3], sunita: [480, 'car5', 120, 2], meera: [780, 'car5', 90, 3] };
  let k = 100;
  Object.entries(plan).forEach(([ins, names]) => {
    for (let d = 1; d <= 6; d++) {
      const dateD = day(d);
      for (let j = 0; j < base[ins][3]; j++) {
        const id = names[(d + j * 2) % names.length]; if (id === 'aarav') continue;
        const start = base[ins][0] + j * base[ins][2] + (d % 2) * (ins === 'ramesh' ? 120 : 45);
        if (ls.some((x) => x.date === dateD && x.learner === id)) continue;
        if (ls.some((x) => x.date === dateD && x.instr === ins && Math.abs(x.start - start) < 45)) continue;
        if (ls.some((x) => x.date === dateD && x.car === base[ins][1] && Math.abs(x.start - start) < 45)) continue;
        add('s' + (k++), dateD, start, ins, base[ins][1], id, 'upcoming', false);
      }
    }
  });
  const dayHrs = (a, today) => ({ base: a, month: today });
  return {
    v: 1, clockStart: Date.now(),
    instrs: {
      ramesh: { name: 'Ramesh Jadhav', shift: [360, 780], car: 'car3', checkin: { time: '6:00 AM', car: 'car3' }, leave: [], phone: '98220 11111', years: 12, daily: [3.75, 3, 3.75, 3, 3.75, 3], monthBase: 80.25 },
      sunita: { name: 'Sunita Pawar', shift: [360, 780], car: 'car5', checkin: { time: '6:00 AM', car: 'car5' }, leave: [], phone: '98220 22222', years: 9, daily: [3, 3, 3, 2.25, 3, 4.5], monthBase: 77.25 },
      anil: { name: 'Anil Gaikwad', shift: [360, 780], car: 'car7', checkin: null, leave: [[TODAY, day(2)]], phone: '98220 33333', years: 7, daily: [3, 3, 3, 0, 0, 0], monthBase: 60 },
      vikram: { name: 'Vikram Salunkhe', shift: [780, 1200], car: 'car3', checkin: null, leave: [], phone: '98220 55555', years: 10, daily: [2.25, 3, 3, 2.25, 3, 3], monthBase: 66 },
      meera: { name: 'Meera Kulkarni', shift: [780, 1200], car: 'car5', checkin: null, leave: [], phone: '98220 44444', years: 8, daily: [2.25, 3, 3, 3, 3, 3], monthBase: 70.5 },
    },
    learners, lessons: ls,
    cars: {
      car3: { id: 'car3', name: 'Car 3', model: 'Swift', plate: 'MH12 CD 3302', status: 'ok', service: '5 Jan 2027', insurance: '14 Mar 2027' },
      car5: { id: 'car5', name: 'Car 5', model: 'i10', plate: 'MH12 EF 5150', status: 'ok', service: '18 Jan 2027', insurance: '2 Apr 2027' },
      car7: { id: 'car7', name: 'Car 7', model: 'Swift', plate: 'MH12 AB 4521', status: 'off', problem: 'Off road', service: '9 Jan 2027', insurance: '30 Apr 2027' },
    },
    fines: [{ id: 'f1', car: 'car7', amount: 1000, reason: 'Red light', date: '11 Dec 2026', driver: 'Anil Gaikwad' }],
    fuel: { car3: [['18 Dec', 1200], ['14 Dec', 1150], ['9 Dec', 1250]], car5: [['19 Dec', 1100], ['15 Dec', 1050], ['10 Dec', 1180]], car7: [['8 Dec', 1300], ['3 Dec', 1220], ['28 Nov', 1260]] },
    notifs: {
      ramesh: [S_('New booking: Aarav Deshmukh, Mon 21 Dec 7:00 AM', '9:40 AM'), S_('Cancelled late: Kunal Mehta 11:15 AM (lesson used)', '8:45 AM'), S_('Learner reassigned to you: Vikas Pawar (from Anil Gaikwad, on leave)', '8:10 AM'), S_('Alert: Car 7 is off road', 'Yesterday')],
      sunita: [S_('New booking: Neha Patil, Mon 21 Dec 8:30 AM', '9:30 AM'), S_('Learner reassigned to you: Aditi Menon (from Anil Gaikwad, on leave)', '8:10 AM'), S_('Car 5 is shared with Meera Kulkarni from 1:00 PM', 'Yesterday')],
      meera: [S_('New booking: Divya Rao, Mon 21 Dec 1:45 PM', '9:15 AM'), S_('Learner reassigned to you: Sameer Khan (from Anil Gaikwad, on leave)', '8:10 AM'), S_('Your shift starts at 1:00 PM. Check in to Car 5 when you arrive.', '8:00 AM')],
      vikram: [S_('Welcome to FirstGear. Your shift starts at 1:00 PM in Car 3.', '9:00 AM')],
      anil: [S_('You are on leave 20 to 22 Dec. Your lessons were moved.', '8:00 AM'), S_('Fine recorded: Rs 1,000, red light, Car 7, 11 Dec', 'Yesterday'), S_('Alert: Car 7 is off road', 'Yesterday')],
    },
    pings: [],            // messages for learners (shown as a count only, except Aarav who gets a real notification)
    seq: 1,
  };
}

const KEY = 'fg_school_v1';
let state = load();
const subs = new Set();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { trim10(s); const f = fresh(); if (!s.instrs.vikram) { s.instrs.vikram = f.instrs.vikram; s.notifs.vikram = f.notifs.vikram; } return s; } } catch (e) { /* ignore */ } return fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ } };
export const get = () => state;
export function set(fn) { fn(state); save(); subs.forEach((f) => f(state)); }
export function reset() { state = fresh(); state.notifs = JSON.parse(JSON.stringify(state.notifs)); save(); subs.forEach((f) => f(state)); }
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
