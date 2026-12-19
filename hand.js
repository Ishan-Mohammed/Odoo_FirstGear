/* ------------------------------------------------------------------ *
 *  FirstGear hand-written title
 *  Draws "FirstGear" in the Satisfy script font like a pen: each letter is
 *  traced (SVG stroke-dashoffset) from left to right, a glowing pen tip follows,
 *  then the gradient fill fades in and an underline swoosh is drawn.
 *
 *  It starts by itself when <body> gets the class "is-revealed" (the moment the
 *  car and scooter have stopped), and replays with "Replay drift".
 *  Tweak the timings below (seconds after the reveal).
 * ------------------------------------------------------------------ */
const HAND = {
  word: 'FirstGear',
  start: 0.25,     // pause after the car stops, before the pen touches down
  draw: 1.9,       // time to write the whole word, left to right
  letter: 0.75,    // time each single letter takes to trace
  fill: 0.45,      // gradient fill fades in after writing
  underline: 0.5,  // swoosh under the word
};
// the big opening title (written first, before the 3D scene)
const INTRO = { word: 'FirstGear', start: 0.35, draw: 2.4, letter: 0.8, fill: 0.5, underline: 0.6, hold: 0.55 };
const FS = 160;    // measuring font size (the SVG scales with CSS)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// easeInOut (quad) inverse: a letter starts exactly when the pen tip reaches it
const inv = (f) => (f < 0.5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2));
const NS = 'http://www.w3.org/2000/svg';

async function measure(HAND) {
  // wait (up to ~3s) for the Google font to be declared and loaded
  for (let i = 0; i < 30; i += 1) {
    const faces = await document.fonts.load(`${FS}px Satisfy`, HAND.word);
    if (faces && faces.length) break;
    await sleep(100);
  }
  await document.fonts.ready;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '10');
  svg.setAttribute('height', '10');
  svg.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;overflow:visible';
  const t = document.createElementNS(NS, 'text');
  t.setAttribute('x', '0');
  t.setAttribute('y', String(FS));
  t.setAttribute('font-size', String(FS));
  t.style.fontFamily = "'Satisfy', cursive";
  t.textContent = HAND.word;
  svg.appendChild(t);
  document.body.appendChild(svg);

  const n = t.getNumberOfChars();
  const chars = [];
  for (let i = 0; i < n; i += 1) {
    const p = t.getStartPositionOfChar(i);
    const e = t.getExtentOfChar(i);
    chars.push({ x: p.x, ex: e.x, ew: e.width, eh: e.height });
  }
  const bb = t.getBBox();
  document.body.removeChild(svg);
  if (!n || !Number.isFinite(bb.width) || bb.width <= 0) throw new Error('cannot measure');
  return { chars, bb: { x: bb.x, y: bb.y, w: bb.width, h: bb.height } };
}

function el(name, attrs = {}, style = '') {
  const e = document.createElementNS(NS, name);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
  if (style) e.setAttribute('style', style);
  return e;
}

function build(root, HAND, gid, { chars, bb }) {
  const pad = 14;
  const bottom = Math.max(bb.y + bb.h, FS + 52) + 10;
  const vb = { x: bb.x - pad, y: bb.y - pad, w: bb.w + pad * 2, h: bottom - (bb.y - pad) };
  const viewBox = `${vb.x} ${vb.y} ${vb.w} ${vb.h}`;
  const D = HAND.draw;
  const ld = Math.min(HAND.letter, D * 0.6);
  const t0 = HAND.start;

  root.style.aspectRatio = `${vb.w} / ${vb.h}`;
  root.innerHTML = '';
  root.style.setProperty('--grad', `url(#${gid})`);

  // soft glow behind the word (appears once it is written)
  const glow = el('svg', { class: 'hw-svg hw-glow', viewBox, 'aria-hidden': 'true' }, `--d:${t0 + D + HAND.fill * 0.5}s`);
  glow.appendChild(el('text', { class: 'hw-text hw-fill', x: 0, y: FS, 'font-size': FS })).textContent = HAND.word;

  const svg = el('svg', { class: 'hw-svg', viewBox, 'aria-hidden': 'true' });
  const defs = el('defs');
  const grad = el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: vb.x, y1: 0, x2: vb.x + vb.w, y2: 0 });
  [['0', 'var(--accent-2)'], ['0.6', 'var(--accent)'], ['1', '#ff2e63']].forEach(([o, c]) =>
    grad.appendChild(el('stop', { offset: o }, `stop-color:${c}`)));
  defs.appendChild(grad);
  svg.appendChild(defs);

  // gradient fill, fades in at the end
  const fill = el('text', { class: 'hw-text hw-fill hw-fill--fade', x: 0, y: FS, 'font-size': FS },
    `animation-delay:${t0 + D}s;animation-duration:${HAND.fill}s`);
  fill.textContent = HAND.word;
  svg.appendChild(fill);

  // one outline per letter, traced when the pen reaches it
  chars.forEach((c, i) => {
    const frac = Math.min(1, Math.max(0, (c.ex + c.ew / 2 - bb.x) / bb.w));
    const delay = t0 + inv(frac) * (D - ld);
    const len = Math.round((c.ew + c.eh) * 2 * 2.2); // rough outline length of this glyph
    const g = el('text', { class: 'hw-text hw-glyph', x: c.x, y: FS, 'font-size': FS },
      `--len:${len};--delay:${delay}s;--dur:${ld}s`);
    g.textContent = HAND.word[i];
    svg.appendChild(g);
  });

  // underline swoosh
  const x1 = bb.x + bb.w * 0.04;
  const x2 = bb.x + bb.w * 0.96;
  svg.appendChild(el('path', {
    class: 'hw-swoosh', pathLength: '1',
    d: `M ${x1} ${FS + 22} Q ${bb.x + bb.w * 0.5} ${FS + 46} ${x2} ${FS + 12}`,
  }, `animation-delay:${t0 + D + HAND.fill}s;animation-duration:${HAND.underline}s`));

  root.appendChild(glow);
  root.appendChild(svg);

  // pen tip: glowing dot that follows the writing edge
  const x0 = ((bb.x - vb.x) / vb.w) * 100;
  const x1p = ((bb.x + bb.w - vb.x) / vb.w) * 100;
  const y = ((bb.y - vb.y + bb.h * 0.62) / vb.h) * 100;
  const pen = document.createElement('span');
  pen.className = 'hw-pen';
  pen.setAttribute('aria-hidden', 'true');
  pen.style.cssText = `--x0:${x0}%;--x1:${x1p}%;--y:${y}%;--pd:${t0}s;--pl:${D}s`;
  pen.innerHTML = '<i></i>';
  root.appendChild(pen);
  root.classList.add('is-built');
}

function write(root, cfg, gid) {
  return measure(cfg)
    .then((m) => { build(root, cfg, gid, m); return true; })
    .catch(() => {
      // fallback: plain text revealed left to right
      root.classList.add('is-fallback');
      root.innerHTML = `<span class="hw-clip" style="animation-delay:${cfg.start}s;animation-duration:${cfg.draw}s">${cfg.word}</span>`;
      return false;
    });
}

/* 1) opening title: writes by itself as soon as the page opens */
const intro = document.getElementById('introTitle');
const body = document.body;
window.__fgWrite = intro
  ? write(intro, INTRO, 'hwGradIntro').then((ok) => {
      intro.classList.add('is-writing');
      const total = INTRO.start + INTRO.draw + INTRO.fill + INTRO.underline + INTRO.hold;
      return new Promise((r) => setTimeout(r, total * 1000));
    })
  : Promise.resolve();

/* 2) hero title: writes when the car and scooter have parked (body.is-revealed) */
const hero = document.getElementById('handTitle');
if (hero) {
  write(hero, HAND, 'hwGradHero').then(() => sync());
  const sync = () => hero.classList.toggle('is-writing', body.classList.contains('is-revealed'));
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] });
}
