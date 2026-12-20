/* Journey (scroll-driven road) and Blog (featured post, search, category filter, in-page reader).
   Edit POSTS below to add or change articles. body blocks: p, h, ul, ol (optional start), table, note. */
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
 {
  "cat": "Test prep",
  "title": "How to pass your driving test first time: 10 practical tips",
  "ex": "What the examiner watches for, how to stay calm on the day, and a simple checklist for the night before your RTO test.",
  "body": [
   [
    "p",
    "No tip can promise a pass. What works is regular practice with a good instructor and a calm routine on the day. These ten habits help most learners."
   ],
   [
    "h",
    "Before test day"
   ],
   [
    "ol",
    [
     "Find out the test format. Many RTOs use a marked track with manoeuvres such as a figure-of-eight or an H shape, but formats differ by RTO. Ask the RTO or your school what yours uses.",
     "Practise the exact manoeuvres on that kind of track, not only general driving. Repeat the ones you find hardest until they feel boring.",
     "Drive often in the final week. Short, regular sessions are better than one long session the day before.",
     "Learn the road signs and rules. The test checks that you know them, and they make you a safer driver anyway."
    ]
   ],
   [
    "h",
    "On the day"
   ],
   [
    "ol",
    [
     "Set up properly every time. Adjust the seat, then the mirrors, then fasten your seat belt before you start the engine.",
     "Move off smoothly. Find the clutch bite point, release the handbrake, and use light throttle. If the car stalls, put the handbrake on, select neutral, restart and carry on calmly.",
     "Look before you act. Check the mirrors, signal early, and turn your head to check blind spots before turning or changing lane.",
     "Go slowly. Steady, controlled speed always looks better than rushing. There is no prize for finishing fast.",
     "Use reference points for reversing and parking, for example a mirror lining up with a line or a cone, and move slowly so you can correct.",
     "Listen to the whole instruction before you move. If you are unsure, ask. Take a breath before you start."
    ],
    5
   ],
   [
    "h",
    "The night before"
   ],
   [
    "p",
    "Pack your documents, sleep well, eat a proper breakfast and reach the RTO early so you are not rushed. Nerves are normal; slow breathing and a steady routine help."
   ],
   [
    "note",
    "Rules, fees and test formats can change and differ between states and RTOs. Check the latest on the Sarathi Parivahan portal or with your RTO before you act."
   ]
  ],
  "featured": true,
  "min": 2
 },
 {
  "cat": "Regulations",
  "title": "Motor Vehicles (Amendment) Act 2019: penalties every learner should know",
  "ex": "The 2019 amendment raised several traffic fines. Here is a quick guide to the rules that matter most to new drivers.",
  "body": [
   [
    "p",
    "The Motor Vehicles (Amendment) Act, 2019 raised penalties for many traffic offences. Its main provisions came into force on 1 September 2019. These are the ones new drivers and riders meet most often, using the central Act's amounts."
   ],
   [
    "table",
    [
     [
      "Offence",
      "Penalty"
     ],
     [
      "Driving without a licence",
      "₹5,000"
     ],
     [
      "Driving despite being disqualified",
      "₹10,000"
     ],
     [
      "Riding a two-wheeler without a helmet",
      "₹1,000 and the licence can be disqualified for 3 months"
     ],
     [
      "Driving without a seat belt",
      "₹1,000"
     ],
     [
      "Drunk driving",
      "₹10,000 (more for repeat offences)"
     ],
     [
      "Over-speeding",
      "₹1,000 to ₹2,000 (more for heavier vehicles)"
     ],
     [
      "Using a mobile phone while driving",
      "₹1,000 to ₹5,000"
     ],
     [
      "Not giving way to an emergency vehicle",
      "₹10,000"
     ],
     [
      "Driving without insurance",
      "₹2,000"
     ]
    ]
   ],
   [
    "h",
    "What this means for you"
   ],
   [
    "ul",
    [
     "Carry your licence. A learner must also carry the learner's licence and drive with the supervision the licence requires.",
     "Always wear a helmet and a seat belt, and make sure your passenger does too.",
     "Keep your phone away while driving. Set your route before you start.",
     "Give way to ambulances and fire engines, and move aside safely."
    ]
   ],
   [
    "note",
    "Penalties come from the central Act as passed in 2019. States can notify their own amounts within the law, and rules get updated, so check the latest with the traffic police or the Parivahan portal. This article is general information, not legal advice."
   ]
  ],
  "featured": false,
  "min": 2
 },
 {
  "cat": "Tutorials",
  "title": "How to apply for a learner's licence on Sarathi Parivahan",
  "ex": "A step-by-step walkthrough of the online process, with the documents to keep ready before you start.",
  "body": [
   [
    "p",
    "Most states let you apply for a learner's licence online on the Sarathi Parivahan portal (sarathi.parivahan.gov.in). Here is the usual path."
   ],
   [
    "h",
    "Check you are eligible"
   ],
   [
    "ul",
    [
     "16 years old for a gearless motorcycle up to 50 cc, with a parent or guardian's consent. Many scooters are above 50 cc, so check the engine size.",
     "18 years old for a geared motorcycle or a car (light motor vehicle)."
    ]
   ],
   [
    "h",
    "Keep these ready"
   ],
   [
    "ul",
    [
     "Proof of age, for example a birth certificate, school certificate or passport.",
     "Proof of address, for example Aadhaar or another accepted address proof.",
     "A passport-size photo and your signature, in the file sizes the portal asks for.",
     "A self-declaration of physical fitness (Form 1) or a medical certificate, where the form asks for it."
    ]
   ],
   [
    "h",
    "The steps"
   ],
   [
    "ol",
    [
     "Open the Sarathi Parivahan portal and select your state.",
     "Choose the option to apply for a learner's licence.",
     "Fill in your details carefully. Your name and date of birth must match your documents.",
     "Upload the documents and pay the fee online.",
     "Take the test on traffic rules and road signs. Depending on the state, you may be able to take it online or you may need to go to the RTO.",
     "Download or collect your learner's licence once it is issued."
    ]
   ],
   [
    "h",
    "After you get it"
   ],
   [
    "p",
    "A learner's licence is valid for 6 months. You can apply for the permanent driving licence after 30 days, and you must do it before the learner's licence expires. Use those 30 days for regular practice with your instructor."
   ],
   [
    "p",
    "If you are a FirstGear learner on a car course, our office helps with the licence forms and the RTO test booking."
   ],
   [
    "note",
    "Rules, fees and test formats can change and differ between states and RTOs. Check the latest on the Sarathi Parivahan portal or with your RTO before you act."
   ]
  ],
  "featured": false,
  "min": 2
 },
 {
  "cat": "Skills",
  "title": "Clutch control and hill starts: a beginner's guide",
  "ex": "Why new drivers stall on a slope, and the simple routine that keeps the car steady.",
  "body": [
   [
    "p",
    "In a manual car, stalling usually means the clutch came up too fast or the engine did not get enough power at the same time. On a slope the car also tries to roll back, which makes it feel worse. Both get easier with a routine."
   ],
   [
    "h",
    "Find the bite point"
   ],
   [
    "p",
    "On a flat, empty stretch, press the clutch fully down, select first gear, and lift the clutch slowly. At a certain point the engine note dips slightly and the car wants to creep forward. That is the bite point. Press the clutch back down and repeat until you can find it without thinking."
   ],
   [
    "h",
    "The hill-start routine"
   ],
   [
    "ol",
    [
     "Stop with the clutch down and the handbrake on. Keep your foot on the brake.",
     "Select first gear and check your mirrors and the road ahead.",
     "Raise the engine speed a little with the accelerator.",
     "Slowly lift the clutch to the bite point. You will feel the front of the car lift slightly.",
     "Release the handbrake. The car will hold, then start to move.",
     "Keep lifting the clutch smoothly and add more throttle."
    ]
   ],
   [
    "h",
    "Common mistakes"
   ],
   [
    "ul",
    [
     "Releasing the handbrake before you reach the bite point, so the car rolls back.",
     "Too little throttle, so the engine stalls.",
     "Dropping the clutch quickly because you are nervous. Slow is smooth."
    ]
   ],
   [
    "p",
    "Practise on a gentle slope first with your instructor beside you. After a few sessions the routine becomes automatic."
   ]
  ],
  "featured": false,
  "min": 2
 },
 {
  "cat": "Skills",
  "title": "Scooter or car first? How to choose",
  "ex": "What each one teaches you, which suits your daily routine, and what changes when you learn the second.",
  "body": [
   [
    "p",
    "Many people ask which to learn first. The honest answer depends on what you will actually ride or drive every day."
   ],
   [
    "h",
    "Choose a scooter first if"
   ],
   [
    "ul",
    [
     "A scooter is how you will travel to college or work.",
     "You want an easier start. Most scooters have no gears and no clutch, so there is less to learn at once.",
     "You want to build road sense and confidence in traffic before moving to a car."
    ]
   ],
   [
    "h",
    "Choose a car first if"
   ],
   [
    "ul",
    [
     "You will mostly travel by car, or have one at home.",
     "You are 18 or older and want the car licence as soon as possible.",
     "You prefer a more protected feeling while you learn traffic rules."
    ]
   ],
   [
    "h",
    "What carries over"
   ],
   [
    "p",
    "Both teach you road signs, lane discipline, scanning ahead and judging gaps. A car adds clutch and gear control. A scooter adds balance and the need to be extra visible. Learning the second vehicle is quicker because the road sense is already there."
   ],
   [
    "h",
    "A note on age"
   ],
   [
    "p",
    "The minimum age is 16 only for a gearless motorcycle up to 50 cc, with a parent or guardian's consent. Many scooters are above 50 cc, so the 18-year rule usually applies. Check the engine size before you plan."
   ],
   [
    "p",
    "At FirstGear we run a Two-Wheeler course on scooters and car courses. If you are unsure, speak to the office and we will help you decide."
   ]
  ],
  "featured": false,
  "min": 2
 },
 {
  "cat": "Road safety",
  "title": "Two-wheeler safety basics every new rider should know",
  "ex": "Helmet fit, lane position and braking habits that keep you safe from your very first week.",
  "body": [
   [
    "p",
    "Riders have no metal frame around them, so good habits matter from day one."
   ],
   [
    "h",
    "Helmet"
   ],
   [
    "ul",
    [
     "Wear a helmet every ride, even a short one. It is also the law.",
     "Look for the ISI mark. A cheap helmet without it may not protect you.",
     "It should be snug without hurting. It should not move when you shake your head, and the chin strap should be fastened every time."
    ]
   ],
   [
    "h",
    "Position and visibility"
   ],
   [
    "ul",
    [
     "Ride where drivers can see you in their mirrors. Avoid sitting in a car's blind spot.",
     "Keep a safe gap from the vehicle ahead. If it brakes suddenly, you need room to stop.",
     "Use your indicators early and keep your headlight on."
    ]
   ],
   [
    "h",
    "Braking"
   ],
   [
    "ul",
    [
     "Use both brakes together, smoothly, rather than grabbing one hard.",
     "Brake before a turn, not in the middle of it.",
     "Allow much more distance on wet roads, painted lines and loose gravel."
    ]
   ],
   [
    "h",
    "Habits to avoid"
   ],
   [
    "ul",
    [
     "Using a phone while riding.",
     "Carrying more people than the vehicle allows.",
     "Riding tired, or after drinking alcohol.",
     "Weaving between vehicles at speed."
    ]
   ],
   [
    "p",
    "Learn with an instructor first. A few supervised lessons teach balance, braking and traffic habits much faster and more safely than learning alone."
   ]
  ],
  "featured": false,
  "min": 2
 },
 {
  "cat": "Test prep",
  "title": "Road signs learners mix up, and easy ways to remember them",
  "ex": "The signs that look alike, with simple memory tricks to help you answer with confidence.",
  "body": [
   [
    "p",
    "Start with the shape, because it tells you the type of sign."
   ],
   [
    "table",
    [
     [
      "Shape",
      "Meaning",
      "Example"
     ],
     [
      "Circle",
      "An order or a rule (mandatory or prohibitory)",
      "Speed limit, no entry"
     ],
     [
      "Triangle",
      "A warning: something is ahead",
      "Hump ahead, school ahead"
     ],
     [
      "Rectangle",
      "Information and guidance",
      "Parking, hospital, direction"
     ]
    ]
   ],
   [
    "p",
    "Memory trick: a circle is a command, a triangle is a warning, a rectangle gives information."
   ],
   [
    "h",
    "Pairs that get mixed up"
   ],
   [
    "ul",
    [
     "No parking and no stopping. Both are blue circles with a red border. No parking has a single diagonal red line. No stopping has a red cross. Trick: a cross means you cannot even stop.",
     "Stop and give way. Stop is an eight-sided red sign: come to a full halt. Give way is a downward-pointing triangle: slow down and let others pass first.",
     "No entry and one-way. No entry is a red circle with a white bar, and you cannot enter. A one-way sign is an arrow telling you the direction of traffic.",
     "Speed limit and end of speed limit. The number in the red ring is the maximum speed. The same sign with a diagonal line through it means the limit ends."
    ]
   ],
   [
    "h",
    "Revise like this"
   ],
   [
    "p",
    "Look at one group a day, cover the meaning and say it aloud, then check. Notice the signs on your way to your lesson. After a week you will recognise most of them at a glance."
   ],
   [
    "note",
    "Sign designs follow Indian road-sign standards. Always read the sign in front of you and follow any local instructions."
   ]
  ],
  "featured": false,
  "min": 2
 },
 {
  "cat": "Road safety",
  "title": "Driving in city traffic: calm habits for your first month",
  "ex": "How to read the road ahead, keep your distance and stay relaxed when the traffic gets busy.",
  "body": [
   [
    "p",
    "City traffic feels fast and crowded at first. These habits make it calmer."
   ],
   [
    "h",
    "Look far ahead"
   ],
   [
    "p",
    "Do not stare at the bumper in front. Look as far down the road as you can, so you see brake lights, buses stopping and people crossing early, and you have time to react."
   ],
   [
    "h",
    "Keep a gap"
   ],
   [
    "p",
    "Pick a fixed point such as a sign. When the car ahead passes it, count two or three seconds. If you reach it before you finish counting, drop back. Leave more room in rain."
   ],
   [
    "h",
    "Be predictable"
   ],
   [
    "ul",
    [
     "Signal early, then move. Do not signal and turn in the same moment.",
     "Check mirrors regularly, not only when you want to change lane.",
     "Avoid sudden stops and sudden lane changes."
    ]
   ],
   [
    "h",
    "Watch for these"
   ],
   [
    "ul",
    [
     "Buses, autos and bikes that stop or pull out suddenly.",
     "Pedestrians stepping off at the last second.",
     "Two-wheelers appearing on the left or right of your car."
    ]
   ],
   [
    "h",
    "Make it easier on yourself"
   ],
   [
    "ul",
    [
     "Plan your route before you start, so you are not reading a map in the traffic.",
     "In your first weeks, practise outside the busiest hours and build up.",
     "If you stall, stay calm: handbrake, neutral, restart. The drivers behind will wait.",
     "Take a breath. Rushing is the thing most likely to cause a mistake."
    ]
   ]
  ],
  "featured": false,
  "min": 2
 },
 {
  "cat": "Tutorials",
  "title": "What to bring on test day: your document checklist",
  "ex": "A short list to check off the evening before, so nothing slows you down at the RTO.",
  "body": [
   [
    "p",
    "The exact list can differ between states and RTOs, so first read your slot-booking receipt and the RTO's notice. These are the items most learners are asked for."
   ],
   [
    "ul",
    [
     "Your original learner's licence.",
     "Your application number and the slot-booking receipt or confirmation.",
     "Original proof of age and address, as used in your application.",
     "Passport-size photographs, if asked.",
     "Any form or medical declaration that your application needs.",
     "Fee payment receipts."
    ]
   ],
   [
    "h",
    "Also take"
   ],
   [
    "ul",
    [
     "A pen and a folder, so papers do not get crushed.",
     "Comfortable, closed footwear that grips the pedals well.",
     "A charged phone, and some water.",
     "A photo or printout of every document, as a backup."
    ]
   ],
   [
    "h",
    "The evening before"
   ],
   [
    "ol",
    [
     "Lay out all the documents and tick each one off.",
     "Check the time and place of your slot, and how you will get there.",
     "Sleep early. Plan to arrive well before your slot."
    ]
   ],
   [
    "p",
    "FirstGear learners on car courses get the school car on the test day, and our office can help with the forms and booking. Ask the front desk if you are unsure about any item."
   ],
   [
    "note",
    "Rules, fees and test formats can change and differ between states and RTOs. Check the latest on the Sarathi Parivahan portal or with your RTO before you act."
   ]
  ],
  "featured": false,
  "min": 2
 }
];
const CATS = ['All', ...new Set(POSTS.map((p) => p.cat))];
const feat = POSTS.find((p) => p.featured);
const rest = POSTS.filter((p) => !p.featured);
const num = (p) => String(POSTS.indexOf(p) + 1).padStart(2, '0');
const WHEEL = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="10"/><path d="M14 60h36M70 60h36M60 70v36"/></svg>';

const featBox = $('bfeat');
if (featBox) {
  featBox.innerHTML = `<article class="bfeat" id="bfeatCard" data-i="${POSTS.indexOf(feat)}" tabindex="0" role="button" aria-label="Read: ${esc(feat.title)}">
    <div class="bfeat__art">${WHEEL}<span class="bfeat__tag">Featured</span></div>
    <div class="bfeat__body">
      <p class="bcard__cat">${esc(feat.cat)}</p>
      <h3>${esc(feat.title)}</h3>
      <p class="bfeat__ex">${esc(feat.ex)}</p>
      <p class="bmeta"><span>FirstGear team</span><span>${feat.min} min read</span><span class="read">Read article</span></p>
    </div></article>`;
}
$('bgrid').innerHTML = rest.map((p) => `
  <article class="bcard" data-cat="${esc(p.cat)}" data-i="${POSTS.indexOf(p)}" tabindex="0" role="button" aria-label="Read: ${esc(p.title)}">
    <div class="bcard__top"><span class="bcard__n" aria-hidden="true">${num(p)}</span><span class="bcard__cat">${esc(p.cat)}</span></div>
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.ex)}</p>
    <p class="bmeta"><span>${p.min} min read</span><span class="read">Read article</span></p>
  </article>`).join('');
$('bfilter').innerHTML = CATS.map((c, i) => `<button class="fchip" type="button" data-c="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`).join('');

let cat = 'All', q = '';
const bodyText = (p) => p.body.map((b) => (typeof b[1] === 'string' ? b[1] : b[0] === 'table' ? b[1].flat().join(' ') : b[1].join(' '))).join(' ');
const matches = (p) => (cat === 'All' || p.cat === cat) && (!q || `${p.title} ${p.ex} ${p.cat} ${bodyText(p)}`.toLowerCase().includes(q));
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

/* ----- Reader: opens an article in a dialog ----- */
const blockHtml = (b) => {
  const [t, v, extra] = b;
  if (t === 'p') return `<p>${esc(v)}</p>`;
  if (t === 'h') return `<h4>${esc(v)}</h4>`;
  if (t === 'note') return `<p class="rd__note">${esc(v)}</p>`;
  if (t === 'ul') return `<ul>${v.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  if (t === 'ol') return `<ol${extra ? ` start="${extra}"` : ''}>${v.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
  if (t === 'table') return `<div class="rd__tw"><table><thead><tr>${v[0].map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${v.slice(1).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return '';
};
let rd = null, lastFocus = null;
function buildReader() {
  rd = document.createElement('dialog');
  rd.className = 'rd';
  rd.setAttribute('aria-labelledby', 'rdTitle');
  rd.innerHTML = '<div class="rd__bar"><span class="bcard__cat" id="rdCat"></span><button type="button" class="rd__x" id="rdX" aria-label="Close article">Close</button></div><article class="rd__art" id="rdArt"></article>';
  document.body.appendChild(rd);
  $('rdX').addEventListener('click', () => rd.close());
  rd.addEventListener('click', (e) => { if (e.target === rd) rd.close(); });
  rd.addEventListener('close', () => { document.documentElement.classList.remove('rd-open'); if (lastFocus) lastFocus.focus({ preventScroll: true }); });
}
function openPost(i) {
  const p = POSTS[i]; if (!p) return;
  if (!rd) buildReader();
  lastFocus = document.activeElement;
  $('rdCat').textContent = p.cat;
  $('rdArt').innerHTML = `<h3 id="rdTitle">${esc(p.title)}</h3><p class="bmeta"><span>FirstGear team</span><span>${p.min} min read</span></p><p class="rd__lead">${esc(p.ex)}</p>${p.body.map(blockHtml).join('')}`;
  rd.scrollTop = 0; $('rdArt').scrollTop = 0;
  document.documentElement.classList.add('rd-open');
  if (typeof rd.showModal === 'function') rd.showModal(); else rd.setAttribute('open', '');
  $('rdX').focus({ preventScroll: true });
}
const blogRoot = $('blog');
if (blogRoot) {
  blogRoot.addEventListener('click', (e) => { const c = e.target.closest('[data-i]'); if (c) openPost(+c.dataset.i); });
  blogRoot.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const c = e.target.closest('[data-i]'); if (!c || e.target !== c) return;
    e.preventDefault(); openPost(+c.dataset.i);
  });
}
