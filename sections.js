/* Journey (scroll-driven road) and Blog (featured post, search, category filter).
   Articles are "coming soon" placeholders: edit POSTS below to add real ones. */
const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ================= Journey: the car follows your scroll ================= */
const road = $('jrRoad');
if (road) {
  const steps = [...road.querySelectorAll('.jr__step')];
  const set = (p) => {
    road.style.setProperty('--jp', p.toFixed(3));
    steps.forEach((el, i) => el.classList.toggle('is-on', p >= i / (steps.length - 1) - 0.001));
  };
  if (reduce || !('requestAnimationFrame' in window)) { set(1); }
  else {
    let tick = false;
    const run = () => {
      tick = false;
      const r = road.getBoundingClientRect(), vh = innerHeight;
      const span = Math.min(r.height, vh * 0.5) + vh * 0.1;
      set(Math.min(1, Math.max(0, (vh * 0.78 - r.top) / span)));
    };
    const ask = () => { if (!tick) { tick = true; requestAnimationFrame(run); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); run();
  }
}

/* ================= Blog ================= */
const POSTS = [
  { cat: 'Test prep', featured: true, title: 'How to pass your driving test first time: 10 practical tips',
    ex: 'What the examiner watches for, how to stay calm on the day, and a simple checklist for the night before your RTO test.', min: 8 },
  { cat: 'Regulations', title: 'Motor Vehicles (Amendment) Act 2019: penalties every learner should know',
    ex: 'The 2019 amendment raised several traffic fines. Here is a quick guide to the rules that matter most to new drivers.', min: 4 },
  { cat: 'Tutorials', title: "How to apply for a learner's licence on Sarathi Parivahan",
    ex: 'A step-by-step walkthrough of the online process, with the documents to keep ready before you start.', min: 5 },
  { cat: 'Skills', title: "Clutch control and hill starts: a beginner's guide",
    ex: 'Why new drivers stall on a slope, and the simple routine that keeps the car steady.', min: 6 },
  { cat: 'Skills', title: 'Scooter or car first? How to choose',
    ex: 'What each one teaches you, which suits your daily routine, and what changes when you learn the second.', min: 4 },
  { cat: 'Road safety', title: 'Two-wheeler safety basics every new rider should know',
    ex: 'Helmet fit, lane position and braking habits that keep you safe from your very first week.', min: 5 },
  { cat: 'Test prep', title: 'Road signs learners mix up, and easy ways to remember them',
    ex: 'The signs that look alike, with simple memory tricks to help you answer with confidence.', min: 6 },
  { cat: 'Road safety', title: 'Driving in city traffic: calm habits for your first month',
    ex: 'How to read the road ahead, keep your distance and stay relaxed when the traffic gets busy.', min: 6 },
  { cat: 'Tutorials', title: 'What to bring on test day: your document checklist',
    ex: 'A short list to check off the evening before, so nothing slows you down at the RTO.', min: 3 },
];
const CATS = ['All', ...new Set(POSTS.map((p) => p.cat))];
const feat = POSTS.find((p) => p.featured);
const rest = POSTS.filter((p) => !p.featured);
const num = (p) => String(POSTS.indexOf(p) + 1).padStart(2, '0');
const WHEEL = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="10"/><path d="M14 60h36M70 60h36M60 70v36"/></svg>';

const featBox = $('bfeat');
if (featBox) {
  featBox.innerHTML = `<article class="bfeat" id="bfeatCard">
    <div class="bfeat__art">${WHEEL}<span class="bfeat__tag">Featured</span></div>
    <div class="bfeat__body">
      <p class="bcard__cat">${esc(feat.cat)}</p>
      <h3>${esc(feat.title)}</h3>
      <p class="bfeat__ex">${esc(feat.ex)}</p>
      <p class="bmeta"><span>FirstGear team</span><span>${feat.min} min read</span><span class="soon">Coming soon</span></p>
    </div></article>`;
}
$('bgrid').innerHTML = rest.map((p) => `
  <article class="bcard" data-cat="${esc(p.cat)}">
    <div class="bcard__top"><span class="bcard__n" aria-hidden="true">${num(p)}</span><span class="bcard__cat">${esc(p.cat)}</span></div>
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.ex)}</p>
    <p class="bmeta"><span>${p.min} min read</span><span class="soon">Coming soon</span></p>
  </article>`).join('');
$('bfilter').innerHTML = CATS.map((c, i) => `<button class="fchip" type="button" data-c="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`).join('');

let cat = 'All', q = '';
const matches = (p) => (cat === 'All' || p.cat === cat) && (!q || `${p.title} ${p.ex} ${p.cat}`.toLowerCase().includes(q));
function applyBlog() {
  const cards = [...$('bgrid').children];
  let n = 0;
  cards.forEach((el, i) => { const ok = matches(rest[i]); el.hidden = !ok; if (ok) n++; });
  const fOk = !!featBox && matches(feat);
  if (featBox) { featBox.hidden = !fOk; if (fOk) n++; }
  $('bcount').textContent = n === POSTS.length ? `Showing all ${n} articles` : `Showing ${n} of ${POSTS.length} articles`;
  $('bempty').hidden = n !== 0;
  $('bfilter').querySelectorAll('.fchip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === cat)));
}
$('bfilter').addEventListener('click', (e) => { const b = e.target.closest('.fchip'); if (!b) return; cat = b.dataset.c; applyBlog(); });
$('bsearch').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); applyBlog(); });
applyBlog();
