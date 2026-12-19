import * as THREE from 'three';
import { FBXLoader } from './vendor/jsm/loaders/FBXLoader.js';
import { OBJLoader } from './vendor/jsm/loaders/OBJLoader.js';
import { RoomEnvironment } from './vendor/jsm/RoomEnvironment.js';

/* ------------------------------------------------------------------ *
 *  CONFIG — tweak these if the model faces the wrong way / wrong size
 * ------------------------------------------------------------------ */
const CFG = {
  model: 'assets/car/source/gnx.fbx',
  textures: 'assets/car/textures/',
  carLength: 4.7,          // metres, the car is scaled to this
  modelYawOffset: 0,       // radians: rotate so the car's nose points to local +X
  stop: { x: 2.3, z: -0.1 }, // where the car finally parks
  scooter: { dir: 'assets/vespa/', yawOffset: 0, length: 1.8 },
  camera: { fov: 36, pos: [0.4, 1.55, 10.2], look: [1.9, 0.55, 0.3] },
};

const body = document.body;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------ renderer ------------------------------ */
const canvas = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio, 1.5);   // 2x costs ~1.8x the fill rate for little visible gain
renderer.setPixelRatio(pixelRatio);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07070a);
scene.fog = new THREE.Fog(0x07070a, 16, 46);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;

const camera = new THREE.PerspectiveCamera(CFG.camera.fov, 1, 0.1, 120);
const camLook = new THREE.Vector3(...CFG.camera.look);

/* ------------------------------- lights ------------------------------- */
scene.add(new THREE.HemisphereLight(0x8899bb, 0x050507, 0.35));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 7, 6); scene.add(key);
const rimWarm = new THREE.DirectionalLight(0xff5a1f, 3.2); rimWarm.position.set(-6, 3, -7); scene.add(rimWarm);
const rimCool = new THREE.DirectionalLight(0x4d7cff, 2.4); rimCool.position.set(8, 3, -6); scene.add(rimCool);

/* ------------------------------- ground ------------------------------- */
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(70, 64).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x0d0d11, roughness: 0.85, metalness: 0.05, envMapIntensity: 0.15 })
);
scene.add(ground);

// tyre marks painted onto a canvas decal
const SKID_SIZE = 1024, SKID_WORLD = 44;
const skidCanvas = document.createElement('canvas');
skidCanvas.width = skidCanvas.height = SKID_SIZE;
const sctx = skidCanvas.getContext('2d');
sctx.lineCap = 'round';
const skidTex = new THREE.CanvasTexture(skidCanvas);
skidTex.colorSpace = THREE.SRGBColorSpace;
skidTex.generateMipmaps = false; skidTex.minFilter = THREE.LinearFilter;   // cheap re-uploads
let skidDirty = false;
const skidMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(SKID_WORLD, SKID_WORLD).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ map: skidTex, transparent: true, depthWrite: false, fog: false })
);
skidMesh.position.y = 0.004;
scene.add(skidMesh);
const toPx = (x, z) => [(x / SKID_WORLD + 0.5) * SKID_SIZE, (z / SKID_WORLD + 0.5) * SKID_SIZE];
const allSkids = [];
function skidSegment(lastSkid, i, x, z, alpha) {
  const p = toPx(x, z), q = lastSkid[i];
  if (q) {
    sctx.strokeStyle = `rgba(0,0,0,${alpha})`;
    sctx.lineWidth = 0.27 * (SKID_SIZE / SKID_WORLD);
    sctx.beginPath(); sctx.moveTo(q[0], q[1]); sctx.lineTo(p[0], p[1]); sctx.stroke();
    skidDirty = true;
  }
  lastSkid[i] = p;
}
function clearSkids() { sctx.clearRect(0, 0, SKID_SIZE, SKID_SIZE); allSkids.forEach((a) => { a[0] = a[1] = null; }); skidTex.needsUpdate = true; }

// soft glow + contact shadow
function radialTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glow = new THREE.Mesh(
  new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgba(255,90,31,0.55)'], [0.45, 'rgba(255,90,31,0.14)'], [1, 'rgba(255,90,31,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
);
glow.position.set(CFG.stop.x, 0.01, CFG.stop.z); glow.material.opacity = 0; scene.add(glow);

const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(7.4, 7.4).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgba(0,0,0,0.85)'], [0.55, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, fog: false })
);
shadow.position.y = 0.012; scene.add(shadow);

/* ------------------------------- smoke -------------------------------- */
const smokeTex = radialTexture([[0, 'rgba(210,210,220,0.55)'], [0.5, 'rgba(160,160,175,0.2)'], [1, 'rgba(120,120,135,0)']]);
const smoke = [];
for (let i = 0; i < 140; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0, fog: false }));
  s.visible = false; s.userData = { life: 0, max: 1, vx: 0, vz: 0, grow: 1, base: 1 };
  scene.add(s); smoke.push(s);
}
let smokeIdx = 0;
function puff(x, z, vx, vz, strength) {
  const s = smoke[smokeIdx++ % smoke.length], u = s.userData;
  s.position.set(x + (Math.random() - 0.5) * 0.3, 0.2 + Math.random() * 0.15, z + (Math.random() - 0.5) * 0.3);
  u.life = 0; u.max = 0.9 + Math.random() * 0.9; u.vx = vx * 0.12 + (Math.random() - 0.5) * 0.7; u.vz = vz * 0.12 + (Math.random() - 0.5) * 0.7;
  u.base = 0.7 + Math.random() * 0.5; u.grow = 2.4 + Math.random() * 1.8; u.str = strength;
  s.scale.setScalar(u.base); s.material.rotation = Math.random() * 6.28; s.visible = true;
}
function updateSmoke(dt) {
  for (const s of smoke) {
    if (!s.visible) continue;
    const u = s.userData; u.life += dt;
    const k = u.life / u.max;
    if (k >= 1) { s.visible = false; continue; }
    s.position.x += u.vx * dt; s.position.z += u.vz * dt; s.position.y += dt * 0.35;
    s.scale.setScalar(u.base + u.grow * k);
    s.material.opacity = (1 - k) * (1 - k) * 0.75 * u.str;
  }
}

/* ------------------------------ vehicles ------------------------------- */
const T_BRAKE0 = 0.95, T_BRAKE1 = 3.05, T_END = 3.5;
const slipKeys = [[0, 0], [1.0, 0], [1.5, 1.05], [2.1, 0.92], [2.7, -0.14], [3.2, 0.13], [T_END, 0.12]];

// each vehicle = root (position + yaw, local +X forward) > rig (pitch / roll) > model
const SPECS = {
  car:     { stop: CFG.stop, v0: 15, hTurn: 0.5,  slipScale: 1,    slipEnd: 0.12, delay: 0,    rear: 0.31, sides: [-1, 1], track: 0.4,  pitchK: 1,   rollK: -0.07, lean: false },
  scooter: { stop: { x: 1.0, z: 2.9 }, v0: 12, hTurn: 0.3, slipScale: 0.8, slipEnd: 0.2, delay: 0.5, rear: 0.32, sides: [0], track: 0, pitchK: 0.5, rollK: -0.22, lean: true },
};
const vehicles = {};

function makeVehicle(name) {
  const sp = SPECS[name];
  const root = new THREE.Group(), rig = new THREE.Group();
  root.add(rig); root.visible = false; scene.add(root);
  const sh = name === 'car' ? shadow : shadow.clone(); if (sh !== shadow) scene.add(sh);
  const v = { name, sp, root, rig, shadow: sh, dims: { len: 4, wid: 1.8 }, skids: [null, null], path: [], ready: false };
  allSkids.push(v.skids);

  const slipAt = (t) => {
    for (let i = 0; i < slipKeys.length - 1; i++) {
      const [t0, a] = slipKeys[i], [t1, b] = slipKeys[i + 1];
      if (t <= t1) return (a + (b - a) * smooth(t0, t1, t)) * sp.slipScale + (t > 2.9 ? 0 : 0);
    }
    return sp.slipEnd;
  };
  v.speedAt = (t) => t < T_BRAKE0 ? sp.v0 : t >= T_BRAKE1 ? 0 : sp.v0 * Math.pow(1 - (t - T_BRAKE0) / (T_BRAKE1 - T_BRAKE0), 1.8);
  v.headingAt = (t) => { const p = clamp((t - T_BRAKE0 + 0.1) / (T_BRAKE1 - T_BRAKE0), 0, 1); return Math.PI + sp.hTurn * (1 - (1 - p) * (1 - p)); };

  const dt = 1 / 120; let x = 0, z = 0;
  for (let t = 0; t <= T_END + 1e-6; t += dt) {
    const sv = v.speedAt(t), th = v.headingAt(t), sl = t > 3.2 ? sp.slipEnd : slipAt(t);
    v.path.push({ x, z, v: sv, yaw: th + sl, slip: sl });
    x += Math.cos(th) * sv * dt; z += -Math.sin(th) * sv * dt;
  }
  const end = v.path[v.path.length - 1], ox = sp.stop.x - end.x, oz = sp.stop.z - end.z;
  v.path.forEach((p, i) => { p.x += ox; p.z += oz; p.a = i ? Math.max(0, (v.path[i - 1].v - p.v) * 120) : 0; });
  return v;
}
vehicles.car = makeVehicle('car');
vehicles.scooter = makeVehicle('scooter');
const ALL = Object.values(vehicles);
const END_TIME = Math.max(...ALL.map((v) => v.sp.delay)) + T_END;

function samplePath(v, t) {
  const f = clamp(t, 0, T_END) * 120, i = Math.min(Math.floor(f), v.path.length - 2), u = f - i;
  const a = v.path[i], b = v.path[i + 1], l = (k) => a[k] + (b[k] - a[k]) * u;
  return { x: l('x'), z: l('z'), yaw: l('yaw'), v: l('v'), slip: l('slip'), a: l('a') };
}

/* ------------------------------ model loading --------------------------- */
function loadCarModel(onProgress) {
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    const m = url.match(/([^/\\]+\.(png|jpe?g|tga))$/i);
    return m ? CFG.textures + m[1] : url;
  });
  return new Promise((resolve, reject) => {
    new FBXLoader(manager).load(CFG.model, resolve, (e) => e.total && onProgress(e.loaded / e.total), reject);
  });
}
function loadScooterModel(onProgress) {
  return new Promise((resolve, reject) => {
    new OBJLoader().load(CFG.scooter.dir + 'vespa.obj', resolve, (e) => e.total && onProgress(e.loaded / e.total), reject);
  });
}

// centre it, sit it on the ground, scale to `length`, long axis → +X
function fitModel(v, model, length, yawOffset) {
  const wrap = new THREE.Group(); wrap.add(model); wrap.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(wrap), size = box.getSize(new THREE.Vector3());
  if (size.y > Math.max(size.x, size.z)) model.rotation.x = -Math.PI / 2;   // Z-up export → stand it up
  wrap.updateMatrixWorld(true);
  size = new THREE.Box3().setFromObject(wrap).getSize(new THREE.Vector3());
  if (size.z > size.x) wrap.rotation.y = Math.PI / 2;
  wrap.rotation.y += yawOffset;
  wrap.updateMatrixWorld(true);
  size = new THREE.Box3().setFromObject(wrap).getSize(new THREE.Vector3());
  wrap.scale.setScalar(length / size.x); wrap.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(wrap);
  const c = box.getCenter(new THREE.Vector3());
  wrap.position.set(-c.x, -box.min.y, -c.z);
  v.rig.add(wrap);
  const fin = new THREE.Box3().setFromObject(wrap).getSize(new THREE.Vector3());
  v.dims = { len: fin.x, wid: fin.z };
  v.shadow.scale.set(fin.x / 7.4 * 1.35, 1, Math.max(fin.z, 1) / 7.4 * 1.9);
  v.ready = true;
}

function prepareCar(v, model) {
  model.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      const name = (m.name || '').toLowerCase();
      const isGlass = /glass|window|windshield/.test(name) || (m.opacity < 0.95 && m.transparent);
      const n = new THREE.MeshStandardMaterial({
        name: m.name, color: m.color ? m.color.clone() : 0xffffff,
        map: m.map || null, normalMap: m.normalMap || null, alphaMap: m.alphaMap || null,
        transparent: m.transparent || isGlass, opacity: isGlass ? Math.min(m.opacity, 0.45) : m.opacity, side: m.side,
        roughness: isGlass ? 0.05 : /tire|tyre|rubber/.test(name) ? 0.85 : 0.38,
        metalness: isGlass ? 0.9 : /tire|tyre|rubber/.test(name) ? 0 : 0.55, envMapIntensity: 1.1,
      });
      if (n.map) n.map.colorSpace = THREE.SRGBColorSpace;
      return n;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  fitModel(v, model, CFG.carLength, CFG.modelYawOffset);
  const head = new THREE.SpotLight(0xfff1dd, 10, 16, 0.3, 1, 1.6);
  head.position.set(v.dims.len * 0.42, 0.7, 0); head.target.position.set(v.dims.len * 0.42 + 8, 0, 0);
  v.root.add(head, head.target);
}

function prepareScooter(v, model) {
  const tl = new THREE.TextureLoader();
  const tex = (f, srgb) => { const t = tl.load(CFG.scooter.dir + f); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const paint = new THREE.MeshStandardMaterial({
    map: tex('albedo.jpg', true), normalMap: tex('normal.jpg'), alphaMap: tex('opacity.jpg'),
    alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.38, metalness: 0.35, envMapIntensity: 1.2,
  });
  const drop = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const keep = mats.findIndex((m) => !/socle/i.test(m.name || ''));
    const g = o.geometry;
    if (mats.length > 1 && g.groups.length) {
      // strip the display-stand ("Socle") faces out of the mesh
      const grp = g.groups.find((q) => q.materialIndex === keep);
      const ng = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) {
        const a = g.attributes[name];
        ng.setAttribute(name, new THREE.BufferAttribute(a.array.slice(grp.start * a.itemSize, (grp.start + grp.count) * a.itemSize), a.itemSize));
      }
      o.geometry = ng; o.material = paint;
    } else if (/socle/i.test(mats[0].name || '')) drop.push(o);
    else o.material = paint;
  });
  drop.forEach((o) => o.parent.remove(o));
  fitModel(v, model, CFG.scooter.length, CFG.scooter.yawOffset);
}

/* ----------------------------- state machine --------------------------- */
let mode = 'wait';      // wait | intro | idle
let introT = 0, revealed = false;
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });

function reveal() {
  if (revealed) return; revealed = true;
  body.classList.add('is-revealed');
  document.querySelectorAll('[data-count]').forEach(countUp);
}
function countUp(el) {
  const end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1400;
  const fmt = (n) => Math.round(n).toLocaleString('en-US') + suf;
  (function tick(now) {
    const p = clamp((now - t0) / dur, 0, 1); el.textContent = fmt(end * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}

function startIntro() {
  clearSkids();
  body.classList.remove('is-revealed'); revealed = false;
  $('gear1').classList.remove('on');
  ALL.forEach((v) => { v.root.visible = v.ready; v.shadow.visible = v.ready; });
  glow.material.opacity = 0; introT = 0; mode = 'intro';
  if (reduceMotion) finishIntro();
}
function finishIntro() {
  mode = 'idle';
  ALL.forEach((v) => { v.root.visible = v.ready; const p = samplePath(v, T_END); place(v, p.x, p.z, p.yaw, 0, 0); });
  $('gear1').classList.add('on');
  reveal();
}
$('skip').addEventListener('click', finishIntro);
$('replay').addEventListener('click', startIntro);

function wheelWorld(v, px, pz, yaw, side) {
  const lx = -v.dims.len * v.sp.rear, lz = side * v.dims.wid * v.sp.track;
  return [px + lx * Math.cos(yaw) + lz * Math.sin(yaw), pz - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
}
function place(v, x, z, yaw, pitch, roll) {
  v.root.position.set(x, 0, z); v.root.rotation.y = yaw;
  v.rig.rotation.set(roll, 0, pitch);
  v.shadow.position.x = x; v.shadow.position.z = z; v.shadow.rotation.y = yaw;
}

function driveVehicle(v, t) {
  if (!v.ready) return;
  const lt = t - v.sp.delay, p = samplePath(v, lt);
  const settle = lt > T_BRAKE1 ? Math.exp(-5.5 * (lt - T_BRAKE1)) * Math.cos(15 * (lt - T_BRAKE1)) : 0;
  const pitch = (-clamp(p.a * 0.0019, 0, 0.032) + settle * 0.022) * v.sp.pitchK;
  const roll = clamp(p.slip, -1, 1) * clamp(p.v / v.sp.v0, 0, 1) * v.sp.rollK;
  place(v, p.x, p.z, p.yaw, pitch, roll);
  const sliding = Math.abs(p.slip) > 0.22 && p.v > 1.2, braking = p.a > 6 && p.v > 1;
  v.sp.sides.forEach((side, i) => {
    const [wx, wz] = wheelWorld(v, p.x, p.z, p.yaw, side);
    if (lt > 0 && (sliding || braking)) {
      skidSegment(v.skids, i, wx, wz, clamp(0.35 + Math.abs(p.slip) * 0.4, 0.3, 0.8));
      if (Math.random() < 0.9) { const th = v.headingAt(lt); puff(wx, wz, Math.cos(th) * p.v, -Math.sin(th) * p.v, clamp(0.5 + Math.abs(p.slip), 0.4, 1)); }
    } else v.skids[i] = null;
  });
  return settle;
}

/* --------------------------------- loop -------------------------------- */
let fitK = 1;   // pulls the camera back on squarer screens
const clock = new THREE.Clock();
const perf = { sum: 0, n: 0 };
function frame() {
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05), now = clock.elapsedTime;
  if (skidDirty) { skidTex.needsUpdate = true; skidDirty = false; }
  // adaptive resolution: if the GPU struggles for ~1s, drop the pixel ratio a notch instead of stuttering
  perf.sum += raw; perf.n += 1;
  if (perf.n >= 45) {
    const avg = perf.sum / perf.n; perf.sum = 0; perf.n = 0;
    if (avg > 1 / 40 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); resize(); }
  }

  if (mode === 'intro') {
    introT += Math.min(raw, 1 / 30);   // a single slow frame no longer makes the vehicles jump
    let settle = 0;
    ALL.forEach((v) => { const s = driveVehicle(v, introT); if (v.name === 'car' && s) settle = s; });
    glow.material.opacity = smooth(T_BRAKE1 - 0.6, T_END + 0.4, introT) * 0.85;

    const push = smooth(0.4, T_END + 0.6, introT);
    camera.position.set(CFG.camera.pos[0] - 1.2 * (1 - push), CFG.camera.pos[1] + 0.5 * (1 - push), CFG.camera.pos[2] * fitK + 2.6 * (1 - push));
    camera.position.y += settle * 0.03;
    if (introT > END_TIME - 0.55 && !revealed) reveal();
    if (introT > T_BRAKE1 - 0.1) $('gear1').classList.add('on');
    if (introT >= END_TIME + 0.2) mode = 'idle';
  } else if (mode === 'idle') {
    ALL.forEach((v) => {
      if (!v.ready) return;
      const p = samplePath(v, T_END), k = v.name === 'car' ? 1 : 0.6;
      place(v, p.x, p.z, p.yaw, (Math.sin(now * 38) * 0.0009 + Math.sin(now * 2.1) * 0.0025) * k, Math.sin(now * 1.3) * 0.002);
    });
    mouse.sx += (mouse.x - mouse.sx) * 0.04; mouse.sy += (mouse.y - mouse.sy) * 0.04;
    camera.position.set(CFG.camera.pos[0] + mouse.sx * 2.2, CFG.camera.pos[1] - mouse.sy * 0.9, CFG.camera.pos[2] * fitK);
    glow.material.opacity = 0.7 + Math.sin(now * 1.6) * 0.08;
  }

  updateSmoke(dt);
  camera.lookAt(camLook);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* -------------------------------- resize ------------------------------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  camera.clearViewOffset();
  if (w > 960) {
    fitK = clamp(1.8 / (w / h), 1, 1.5);
    camera.setViewOffset(w, h, -w * (w / h > 1.5 ? 0.22 : 0.14), 0, w, h);   // park the vehicles on the right, text on the left
  } else {
    fitK = 1; camera.fov = 48; camera.updateProjectionMatrix();
    camera.setViewOffset(w, h, 0, h * 0.2, w, h);      // vehicles in the upper half on phones
  }
}
addEventListener('resize', resize);
resize();

/* --------------------------------- boot -------------------------------- */
function prewarm() {
  // compile shaders and upload textures once, off-screen, so the first drift frames are not heavy
  ALL.forEach((v) => { if (!v.ready) return; const p = samplePath(v, 0); place(v, p.x, p.z, p.yaw, 0, 0); v.root.visible = true; v.shadow.visible = true; });
  try { renderer.compile(scene, camera); renderer.render(scene, camera); renderer.render(scene, camera); } catch (e) { /* ignore */ }
  ALL.forEach((v) => { v.root.visible = false; v.shadow.visible = false; });
  clock.getDelta();
}
function ready() {
  prewarm();
  body.classList.remove('is-loading');
  body.classList.add('is-ready');
  setTimeout(startIntro, 450);
}
camera.position.set(...CFG.camera.pos);
requestAnimationFrame(frame);

const prog = { car: 0, scooter: 0 };
const showProg = () => {};   // no loading bar any more

Promise.all([
  loadCarModel((p) => { prog.car = p; showProg(); })
    .then((m) => prepareCar(vehicles.car, m)).catch((e) => console.error('Car failed to load:', e)),
  loadScooterModel((p) => { prog.scooter = p; showProg(); })
    .then((m) => prepareScooter(vehicles.scooter, m)).catch((e) => console.error('Scooter failed to load:', e)),
]).then(() => {
  window.__fg = { vehicles, camera, scene, CFG, SPECS, startIntro, finishIntro };
  ready();
  if (!ALL.some((v) => v.ready)) finishIntro();   // nothing loaded: still show the hero copy
});
