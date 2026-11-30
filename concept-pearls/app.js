import * as THREE from './vendor/three-bundle.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMob = () => innerWidth < 760;
if (reduced) document.documentElement.classList.add('reduced');
gsap.registerPlugin(ScrollTrigger);

/* ================= smooth scroll ================= */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
window.__seek = y => { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); ScrollTrigger.update(); };
const goTo = sel => {
  const el = sel === '#top' ? 0 : $(sel);
  if (el === null) return;
  if (lenis) lenis.scrollTo(el, { offset: el === 0 ? 0 : -70, duration: 1.8, easing: t => 1 - Math.pow(1 - t, 4) });
  else if (el === 0) scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
};

/* ================= navigation ================= */
const mbtn = $('.menu-btn'), mnav = $('#mnav'), dd = $('.dd'), nav = $('#nav');
function toggleMenu(on = !mnav.classList.contains('on')) {
  mnav.classList.toggle('on', on); mbtn.classList.toggle('on', on);
  mbtn.setAttribute('aria-expanded', on); mnav.setAttribute('aria-hidden', !on);
  mbtn.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
  if (lenis) on ? lenis.stop() : lenis.start();
}
mbtn.addEventListener('click', () => toggleMenu());
$$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toggleMenu(false); dd.classList.remove('on'); goTo(a.dataset.go); }));
$('.dd-t').addEventListener('click', () => { const on = !dd.classList.contains('on'); dd.classList.toggle('on', on); $('.dd-t').setAttribute('aria-expanded', on); });
addEventListener('click', e => { if (!e.target.closest('.dd')) { dd.classList.remove('on'); $('.dd-t').setAttribute('aria-expanded', false); } });
addEventListener('keydown', e => { if (e.key === 'Escape') { dd.classList.remove('on'); toggleMenu(false); } });
ScrollTrigger.create({ start: 40, onUpdate: s => nav.classList.toggle('sc-d', s.scroll() > 40) });

/* ================= accordions (delegated) ================= */
let relayoutT;
const relayout = () => { clearTimeout(relayoutT); relayoutT = setTimeout(() => { ScrollTrigger.refresh(); gl && gl.measure(); }, 650); };
document.addEventListener('click', e => {
  const q = e.target.closest('.acc-q'); if (!q) return;
  const on = q.getAttribute('aria-expanded') !== 'true';
  $$('.acc-q[aria-expanded="true"]', q.closest('.acc')).forEach(o => o !== q && o.setAttribute('aria-expanded', 'false'));
  q.setAttribute('aria-expanded', on);
  relayout();
});

/* ================= form ================= */
$('#form').addEventListener('submit', e => { e.preventDefault(); e.currentTarget.classList.add('done'); });

/* ================= text reveals ================= */
function splitWords(el) {
  const out = [];
  [...el.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const parts = n.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      parts.forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
        else { const s = document.createElement('span'); s.className = 'wd'; s.textContent = p; frag.appendChild(s); out.push(s); }
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) {
      const w = document.createElement('span'); w.className = 'wd'; n.replaceWith(w); w.appendChild(n); out.push(w);
    }
  });
  return out;
}
if (!reduced) {
  gsap.to('.hero .r', { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out', stagger: .1, delay: .5 });
  gsap.from('.h-hero .w', { yPercent: 110, duration: 1.6, ease: 'expo.out', stagger: .12, delay: .45 });
  $$('main > section:not(.hero), .foot').forEach(sec => {
    const items = $$('.r', sec);
    if (items.length) gsap.to(items, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: sec, start: 'top 78%' } });
  });
  $$('.split').forEach(el => {
    const target = el.matches('p, h2') ? el : el;
    const w = splitWords(target);
    gsap.from(w, { yPercent: 55, opacity: 0, rotate: 2, duration: 1.2, ease: 'expo.out', stagger: .035, scrollTrigger: { trigger: el, start: 'top 82%' } });
  });
  gsap.from('.ft-giant span', { yPercent: 60, opacity: 0, duration: 1.6, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.ft-giant', start: 'top 95%' } });
}

/* ================= care orbit ================= */
const orbit = $('#orbit'), cards = $$('.oc', orbit), panel = $('#care-panel'), cpIn = $('#cp-in');
let orbitProg = 0, orbitVis = false, orbitHover = false, orbitT = 0, orbitLast = 0;
orbit.addEventListener('pointerover', e => orbitHover = !!e.target.closest('.oc'));
orbit.addEventListener('pointerleave', () => orbitHover = false);
ScrollTrigger.create({ trigger: orbit, start: 'top bottom', end: 'bottom top', onUpdate: s => orbitProg = s.progress, onToggle: s => orbitVis = s.isActive });
function layoutOrbit(t) {
  if (isMob() || !orbitVis) return;
  const W = orbit.clientWidth, H = orbit.clientHeight;
  const rx = Math.min(520, W * .38), ry = Math.min(320, H * .4);
  if (!orbitHover) orbitT += Math.min(.05, t - (orbitLast || t)); orbitLast = t;
  const rot = reduced ? 0 : orbitProg * 1.3 + orbitT * .035;
  cards.forEach((c, i) => {
    const a = i * Math.PI * 2 / cards.length - Math.PI * .5 + rot;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    const d = (Math.sin(a) + 1) / 2;
    c.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) scale(${(.94 + d * .08).toFixed(3)})`;
    c.style.zIndex = Math.round(d * 10);
  });
}
gsap.ticker.add(t => layoutOrbit(t));
layoutOrbit(0);
let openArea = null;
cards.forEach(c => c.addEventListener('click', () => {
  const a = c.dataset.area;
  if (openArea === a + (c.dataset.open || '')) { panel.classList.remove('on'); c.classList.remove('on'); openArea = null; relayout(); return; }
  cards.forEach(o => o.classList.toggle('on', o === c));
  cpIn.innerHTML = $('#t-' + a).innerHTML;
  $$('[data-go]', cpIn).forEach(l => l.addEventListener('click', e => { e.preventDefault(); goTo(l.dataset.go); }));
  if (c.dataset.open) { const q = $$('.acc-q', cpIn).find(q => q.textContent.trim() === c.dataset.open); q && q.setAttribute('aria-expanded', 'true'); }
  panel.classList.add('on'); openArea = a + (c.dataset.open || '');
  relayout();
  setTimeout(() => goTo('#care-panel'), 120);
}));

/* ================= masonry parallax ================= */
if (!reduced) {
  $$('.mcol').forEach(col => {
    const sp = +col.dataset.speed * (isMob() ? .5 : 1);
    gsap.fromTo(col, { y: -sp * 5 }, { y: sp * 5, ease: 'none', scrollTrigger: { trigger: '#masonry', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.fromTo('.intro-cut', { y: 40, rotate: -14 }, { y: -40, rotate: -4, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: true } });
}

/* ================= full-mouth list hover preview ================= */
{
  const sec = $('#fmr'), peek = $('#fmr-peek'), list = $('#fmr-list');
  const qx = gsap.quickTo(peek, 'x', { duration: .6, ease: 'power3' }), qy = gsap.quickTo(peek, 'y', { duration: .6, ease: 'power3' });
  list.addEventListener('pointermove', e => { const r = sec.getBoundingClientRect(); qx(e.clientX - r.left + 150); qy(e.clientY - r.top - 20); });
  list.addEventListener('pointerenter', () => { peek.classList.add('on'); gsap.to(peek, { scale: 1, rotate: -6, duration: .6, ease: 'expo.out' }); });
  list.addEventListener('pointerleave', () => { peek.classList.remove('on'); gsap.to(peek, { scale: .6, rotate: 0, duration: .4 }); });
  $$('li', list).forEach((li, i) => li.addEventListener('pointerenter', () => gsap.to(peek, { rotate: [-6, 5, -3, 7][i], duration: .6 })));
  if (!reduced) gsap.from($$('li', list), { opacity: 0, x: -30, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: list, start: 'top 80%' } });
}

/* ================= blueprint tabs ================= */
{
  const tabs = $$('.tab'), panels = $$('.bp-p');
  let cur = 1, prog = null, inView = false, user = false;
  const DUR = 6;
  function show(i, fromUser) {
    cur = i;
    tabs.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i); t.style.setProperty('--p', 0); });
    panels.forEach((p, k) => p.classList.toggle('on', k === i));
    if (fromUser) user = true;
    run();
  }
  function run() {
    prog && prog.kill();
    if (reduced || user || !inView) return;
    const t = tabs[cur]; const o = { p: 0 };
    prog = gsap.to(o, { p: 1, duration: DUR, ease: 'none', onUpdate: () => t.style.setProperty('--p', o.p), onComplete: () => show((cur + 1) % tabs.length) });
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => show(i, true)));
  ScrollTrigger.create({ trigger: '.bp-stage', start: 'top 85%', end: 'bottom 10%', onToggle: s => { inView = s.isActive; run(); } });
}

/* ================= perspectives rail ================= */
{
  const rail = $('#rail');
  $$('.arr').forEach(b => b.addEventListener('click', () => { const c = $('.pc', rail); rail.scrollBy({ left: +b.dataset.dir * (c.offsetWidth + 20), behavior: reduced ? 'auto' : 'smooth' }); }));
}

/* ================= marquees react to scroll velocity ================= */
if (!reduced) {
  const tracks = $$('.mq-track, .imq-track');
  let boost = 0;
  ScrollTrigger.create({ onUpdate: s => { boost = Math.min(4, Math.abs(s.getVelocity()) / 900); } });
  gsap.ticker.add(() => { boost *= .92; tracks.forEach(t => t.getAnimations().forEach(a => a.playbackRate = 1 + boost)); });
}

/* =====================================================================
   THE PEARL STREAM (three.js, one fixed canvas behind the page)
   ===================================================================== */
let gl = null;
try { gl = initGL(); } catch (err) { console.warn('WebGL off:', err); $('#gl') && ($('#gl').style.display = 'none'); }

function initGL() {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const M = isMob();
  renderer.setPixelRatio(Math.min(devicePixelRatio, M ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const U = 10; // world units per viewport height
  const FOV = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 200);
  const DIST = (U / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  camera.position.z = DIST;
  scene.add(camera);

  const key = new THREE.DirectionalLight('#fff6ef', 2.1); key.position.set(-5, 9, 10); camera.add(key); key.target.position.set(0, 0, -DIST); camera.add(key.target);
  const rim = new THREE.DirectionalLight('#ffd7e8', .7); rim.position.set(7, -4, 3); camera.add(rim); rim.target.position.set(0, 0, -DIST); camera.add(rim.target);
  scene.add(new THREE.HemisphereLight('#ffffff', '#a88a98', .35));

  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: .2, metalness: 0, clearcoat: 1, clearcoatRoughness: .08,
    iridescence: .16, iridescenceIOR: 1.32, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 460,
    sheen: M ? 0 : .35, sheenRoughness: .45, sheenColor: new THREE.Color('#fff1f5'), envMapIntensity: .66
  });
  const geo = new THREE.SphereGeometry(1, M ? 18 : 24, M ? 12 : 16);

  const WHITE_A = new THREE.Color('#f7f2ee'), WHITE_B = new THREE.Color('#ece1de'), MAUVE = new THREE.Color('#c99aae'), BERRY = new THREE.Color('#9a5a7c');
  const tmpC = new THREE.Color();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function pearlColor(r) {
    if (r < .17) return tmpC.copy(BERRY).offsetHSL(0, 0, (rnd() - .5) * .06);
    if (r < .38) return tmpC.copy(MAUVE).offsetHSL(0, 0, (rnd() - .5) * .06);
    return tmpC.copy(WHITE_A).lerp(WHITE_B, rnd());
  }

  /* ---------- viewport / page mapping ---------- */
  let vw = 1, vh = 1, k = 1, viewW = 1;
  const anchors = { heroH: 1, qT: 0, qH: 1, qB: 1, ctaT: 0, ctaB: 0, heapT: 0, heapH: 1 };
  const docTop = el => el.getBoundingClientRect().top + scrollY;
  function size() {
    vw = innerWidth; vh = innerHeight;
    renderer.setSize(vw, vh, true);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    k = U / vh; viewW = vw * k;
  }
  function measure() {
    const hero = $('#top'), q = $('#quote'), cta = $('#cta'), hs = $('.heap-space');
    anchors.heroH = hero.offsetHeight;
    anchors.qT = docTop(q); anchors.qH = q.offsetHeight; anchors.qB = anchors.qT + anchors.qH;
    anchors.ctaT = docTop(cta); anchors.ctaB = anchors.ctaT + cta.offsetHeight;
    anchors.heapT = docTop(hs); anchors.heapH = hs.offsetHeight;
    buildHeap();
  }
  const WX = px => (px - vw / 2) * k;
  const WY = py => -py * k;

  /* ---------- stream ---------- */
  const NMAX = M ? 1700 : 3800;
  let N = 0;
  const stream = new THREE.InstancedMesh(geo, pearlMat, NMAX);
  stream.frustumCulled = false; stream.count = 0;
  stream.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(stream);
  const S = 640; // samples along the curve
  const P = new Float32Array((S + 1) * 3), NN = new Float32Array((S + 1) * 3), BB = new Float32Array((S + 1) * 3);
  const sU0 = new Float32Array(NMAX), sTh = new Float32Array(NMAX), sR = new Float32Array(NMAX), sSz = new Float32Array(NMAX), sDel = new Float32Array(NMAX);
  const sOff = new Float32Array(NMAX * 3), sVel = new Float32Array(NMAX * 3), sPos = new Float32Array(NMAX * 3);
  {
    const a = stream.instanceMatrix.array;
    for (let i = 0; i < NMAX; i++) { a.fill(0, i * 16, i * 16 + 16); a[i * 16 + 15] = 1; }
  }
  const dims = () => isMob() ? { Rt: .7, pr: .158, arc: 3.9 } : { Rt: 1.45, pr: .245, arc: 3.9 };
  let laidFor = '';
  // pearls sit on a jittered hex lattice wrapped around the front of the tube (no gaps), plus a loose inner fill
  function layoutStream() {
    const { Rt, pr, arc } = dims();
    const d = pr * 2 * .84;
    const rows = Math.max(10, Math.floor(restLen / d)), cols = Math.max(6, Math.round(Rt * arc / d));
    const sig = rows + 'x' + cols; if (sig === laidFor) return; laidFor = sig;
    seed = 7; N = 0;
    const put = (u, th, r, sz) => {
      if (N >= NMAX) return;
      sU0[N] = ((u % 1) + 1) % 1; sTh[N] = th; sR[N] = r; sSz[N] = sz; sDel[N] = .15 + rnd() * 1.1;
      const col = pearlColor(rnd()); if (r < .8) col.multiplyScalar(.82); stream.setColorAt(N, col);
      N++;
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      put((r + (rnd() - .5) * .45) / rows, ((c + (r % 2) * .5 + (rnd() - .5) * .5) / cols - .5) * arc, .86 + .14 * rnd(), .82 + .36 * rnd());
    const extra = Math.min(NMAX, Math.floor(N * 1.2));
    while (N < extra) put(rnd(), (rnd() - .5) * arc * .9, .5 + .35 * rnd(), .7 + .45 * rnd());
    stream.count = N; window.__pearls = N;
    stream.instanceColor.needsUpdate = true;
    if (!reduced && !SHOT && tIntro0 < 0) { tIntro0 = 0; for (let i = 0; i < N; i++) { sOff[i * 3] = (rnd() - .5) * 22; sOff[i * 3 + 1] = (rnd() - .5) * 12; sOff[i * 3 + 2] = (rnd() - .3) * 10; } }
  }
  let tIntro0 = -1, restLen = 40;
  const SHOT = /[?&]shot/.test(location.search);

  const curve = new THREE.CatmullRomCurve3([], false, 'centripetal');
  curve.arcLengthDivisions = 500;
  let streamLen = 40;
  const ctrl = []; // doc-space control points [xFrac, yPx]
  function controlPoints() {
    const H = anchors.heroH, qT = anchors.qT, qH = anchors.qH;
    ctrl.length = 0;
    if (!isMob()) {
      ctrl.push([1.2, -.45 * H], [.88, .0 * H], [.62, .27 * H], [.36, .47 * H], [.1, .66 * H], [-.14, .9 * H],
        [-.34, qT + .2 * qH], [-.1, qT + .55 * qH], [.2, qT + .71 * qH], [.5, qT + .765 * qH], [.8, qT + .71 * qH], [1.1, qT + .55 * qH], [1.34, qT + .2 * qH]);
    } else {
      ctrl.push([1.45, -.12 * H], [1.0, .16 * H], [.66, .34 * H], [.33, .46 * H], [0, .56 * H], [-.38, .74 * H],
        [-.6, qT + .2 * qH], [-.14, qT + .54 * qH], [.2, qT + .67 * qH], [.5, qT + .71 * qH], [.8, qT + .67 * qH], [1.14, qT + .54 * qH], [1.6, qT + .2 * qH]);
    }
  }
  const tv = new THREE.Vector3(), tT = new THREE.Vector3(), tN = new THREE.Vector3(), tB = new THREE.Vector3();
  const pts = Array.from({ length: 13 }, () => new THREE.Vector3());
  function buildCurve(t, bend, camY) {
    for (let i = 0; i < ctrl.length; i++) {
      const [fx, py] = ctrl[i];
      const wy = WY(py);
      const dv = (wy - camY) / U; // distance from viewport centre in viewports
      const fall = Math.exp(-dv * dv * 1.6);
      pts[i].set(WX(fx * vw) + Math.sin(t * .35 + i * 1.7) * .18, wy - bend * fall + Math.cos(t * .3 + i) * .12, Math.sin(t * .25 + i * 2.1) * .5);
    }
    curve.points = pts.slice(0, ctrl.length);
    curve.updateArcLengths();
    streamLen = curve.getLength();
    for (let j = 0; j <= S; j++) { curve.getPointAt(j / S, tv); P[j * 3] = tv.x; P[j * 3 + 1] = tv.y; P[j * 3 + 2] = tv.z; }
    for (let j = 0; j <= S; j++) {
      const a = Math.max(0, j - 1), b = Math.min(S, j + 1);
      tT.set(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]).normalize();
      tN.set(-tT.y, tT.x, 0).normalize();
      tB.crossVectors(tT, tN).normalize();
      if (tB.z < 0) { tB.negate(); tN.negate(); }
      NN[j * 3] = tN.x; NN[j * 3 + 1] = tN.y; NN[j * 3 + 2] = tN.z;
      BB[j * 3] = tB.x; BB[j * 3 + 1] = tB.y; BB[j * 3 + 2] = tB.z;
    }
  }

  /* ---------- heap ---------- */
  let heap = null, hN = 0, hBase, hOff, hVel, hSz, hDel, hPos;
  const HMAX = M ? 760 : 1500;
  heap = new THREE.InstancedMesh(geo, pearlMat, HMAX);
  heap.frustumCulled = false; heap.count = 0;
  heap.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(heap);
  hBase = new Float32Array(HMAX * 3); hOff = new Float32Array(HMAX * 3); hVel = new Float32Array(HMAX * 3); hPos = new Float32Array(HMAX * 3);
  hSz = new Float32Array(HMAX); hDel = new Float32Array(HMAX);
  {
    const a = heap.instanceMatrix.array;
    for (let i = 0; i < HMAX; i++) { a.fill(0, i * 16, i * 16 + 16); a[i * 16 + 15] = 1; }
  }
  let heapY = 0, heapHh = 1, heapStart = -1;
  function buildHeap() {
    seed = 99;
    const mob = isMob();
    const W = viewW * (mob ? .8 : .6), Hh = anchors.heapH * k * (mob ? .9 : .92), D = mob ? 1.5 : 2.6;
    heapHh = Hh;
    heapY = WY(anchors.ctaB) + .05; // floor at the bottom edge of the CTA section (footer top)
    const r0 = mob ? .155 : .215;
    const cell = r0 * 2.6, grid = new Map();
    const keyOf = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    const near = (x, y, z, r) => {
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const L = grid.get(`${cx + a},${cy + b},${cz + c}`); if (!L) continue;
        for (const q of L) { const dx = q[0] - x, dy = q[1] - y, dz = q[2] - z, m = (q[3] + r) * .93; if (dx * dx + dy * dy + dz * dz < m * m) return true; }
      }
      return false;
    };
    const add = (x, y, z, r) => { const kk = keyOf(x, y, z); (grid.get(kk) || grid.set(kk, []).get(kk)).push([x, y, z, r]); };
    hN = 0;
    const layers = [[1, mob ? .7 : .7], [.9, .3]];
    for (const [sc, share] of layers) {
      const target = Math.floor(HMAX * share);
      let placed = 0, tries = 0;
      while (placed < target && tries < target * 40 && hN < HMAX) {
        tries++;
        // random direction on the upper, mostly front-facing half of an ellipsoid
        const yN = Math.pow(rnd(), .8), ang = -.25 * Math.PI + rnd() * 1.5 * Math.PI;
        const rr = Math.sqrt(1 - yN * yN);
        const nx = Math.cos(ang) * rr, nz = Math.sin(ang) * rr;
        const r = r0 * (.75 + .5 * rnd());
        let x = nx * W * sc, y = yN * Hh * sc, z = nz * D * sc;
        // sit the pearl into the surface
        const gx = nx / (W * W), gy = yN / (Hh * Hh), gz = nz / (D * D), gl = Math.hypot(gx, gy, gz) || 1;
        x -= gx / gl * r * .6; y = Math.max(r * .6, y - gy / gl * r * .6); z -= gz / gl * r * .6;
        if (near(x, y, z, r)) continue;
        add(x, y, z, r);
        hBase[hN * 3] = x; hBase[hN * 3 + 1] = y; hBase[hN * 3 + 2] = z; hSz[hN] = r;
        hDel[hN] = (y / Hh) * 1.25 + rnd() * .35;
        heap.setColorAt(hN, pearlColor(rnd()));
        hN++; placed++;
      }
    }
    heap.count = hN;
    heap.instanceColor && (heap.instanceColor.needsUpdate = true);
    hOff.fill(0); hVel.fill(0);
  }

  /* ---------- tooth riding on the stream ---------- */
  const tooth = new THREE.Group(); tooth.visible = false; scene.add(tooth);
  const toothInner = new THREE.Group(); tooth.add(toothInner);
  const enamel = new THREE.MeshPhysicalMaterial({ color: '#fffaf2', roughness: .16, clearcoat: 1, clearcoatRoughness: .1, iridescence: .3, iridescenceIOR: 1.3, sheen: .4, sheenColor: new THREE.Color('#ffe6ef'), envMapIntensity: 1.1 });
  let toothReady = false;
  function loadTooth() {
    const loader = new THREE.GLTFLoader(); loader.setMeshoptDecoder(THREE.MeshoptDecoder);
    loader.load('assets/tooth.glb', g => {
      const obj = g.scene;
      obj.traverse(o => { if (o.isMesh) { o.material = enamel; } });
      const box = new THREE.Box3().setFromObject(obj), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const s = 1 / Math.max(sz.x, sz.y, sz.z); obj.scale.setScalar(s); obj.position.copy(c.multiplyScalar(-s));
      toothInner.add(obj); toothReady = true;
    });
  }
  setTimeout(loadTooth, 1200);

  /* ---------- pointer ---------- */
  const ptr = { x: 0, y: 0, on: false, t: 0 };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; ptr.t = performance.now(); }, { passive: true });
  addEventListener('pointerleave', () => ptr.on = false);
  document.addEventListener('pointerout', e => { if (!e.relatedTarget) ptr.on = false; });
  let burst = null;
  addEventListener('pointerdown', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.on = e.pointerType === 'mouse'; }, { passive: true });
  addEventListener('click', e => {
    if (reduced) return;
    if (e.target.closest('a,button,input,select,textarea,label,.nav,.mnav,.band,.s,.foot')) return;
    burst = { x: e.clientX, y: e.clientY };
  });

  /* ---------- simulation ---------- */
  let phase = 0, tIntro = reduced || SHOT ? 99 : 0, lastScroll = scrollY, vel = 0, bend = 0, last = performance.now(), lastRendered = -1;
  const K = 14, C = 4.2;
  function step(count, pos, off, velA, dt, pwx, pwy, pR, pStr, releaseT, bu) {
    const R2 = pR * pR;
    for (let i = 0; i < count; i++) {
      const o = i * 3;
      let fx = 0, fy = 0, fz = 0;
      const px = pos[o] + off[o], py = pos[o + 1] + off[o + 1];
      if (pwx !== null) {
        const dx = px - pwx, dy = py - pwy, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 1e-6) { const d = Math.sqrt(d2), f = (1 - d / pR); const s = f * f * pStr / d; fx += dx * s; fy += dy * s; fz += f * f * pStr * .5; }
      }
      if (bu) {
        const dx = px - bu.x, dy = py - bu.y, d2 = dx * dx + dy * dy;
        if (d2 < bu.r * bu.r) { const d = Math.sqrt(d2) + 1e-4, f = 1 - d / bu.r; const imp = bu.s * (.4 + f); velA[o] += dx / d * imp + (Math.random() - .5) * 3; velA[o + 1] += dy / d * imp + (Math.random() - .5) * 3; velA[o + 2] += (Math.random() - .2) * imp * .8; }
      }
      const kk = releaseT ? K * Math.min(1, Math.max(0, (tIntro - releaseT[i]) / .7)) : K;
      velA[o] += (fx - kk * off[o] - C * velA[o]) * dt;
      velA[o + 1] += (fy - kk * off[o + 1] - C * velA[o + 1]) * dt;
      velA[o + 2] += (fz - kk * off[o + 2] - C * velA[o + 2]) * dt;
      off[o] += velA[o] * dt; off[o + 1] += velA[o + 1] * dt; off[o + 2] += velA[o + 2] * dt;
    }
  }
  // intro: the stream starts scattered and gathers itself
  const t0 = performance.now();

  const bounce = x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; };

  function frame() {
    const now = performance.now();
    const dt = Math.min(.06, (now - last) / 1000); last = now;
    const sy = scrollY;
    const dS = sy - lastScroll; lastScroll = sy;
    vel += ((dt > 0 ? dS / dt : 0) - vel) * .12;
    const streamOn = sy < anchors.qB - 2, heapOn = sy + vh > anchors.ctaT + 2;
    const active = streamOn || heapOn;
    canvas.style.visibility = active ? 'visible' : 'hidden';
    if (!active) return;
    if (reduced && lastRendered === sy) return;
    lastRendered = sy;

    const t = now / 1000;
    const camY = -(sy + vh / 2) * k;
    camera.position.y = camY;
    tIntro = SHOT || reduced ? 99 : (now - t0) / 1000;
    const ptrLive = ptr.on && now - ptr.t < 2500 && !reduced;
    const pwx = ptrLive ? (ptr.x - vw / 2) * k : null, pwy = camY - (ptr.y - vh / 2) * k;
    let bu = null;
    if (burst) { bu = { x: (burst.x - vw / 2) * k, y: camY - (burst.y - vh / 2) * k, r: isMob() ? 3.2 : 4.6, s: 14 }; burst = null; }

    stream.visible = streamOn;
    if (streamOn) {
      bend += (THREE.MathUtils.clamp(vel * k * .045, -1.4, 1.4) - bend) * .1;
      buildCurve(reduced ? 0 : t, reduced ? 0 : bend, camY);
      if (!reduced) phase += dt * (.5 + Math.min(2.5, Math.abs(vel) * k * .05)) / streamLen;
      const { Rt, pr } = dims();
      const arr = stream.instanceMatrix.array;
      for (let i = 0; i < N; i++) {
        let u = (sU0[i] + phase) % 1;
        const f = u * S, j = Math.min(S - 1, f | 0), w = f - j, j3 = j * 3, j4 = j3 + 3;
        const th = sTh[i], rad = Rt * sR[i] * (1 + .07 * Math.sin(u * 38 + t * .8));
        const cb = Math.cos(th) * rad, sn = Math.sin(th) * rad;
        const o = i * 3;
        for (let c = 0; c < 3; c++) {
          const p = P[j3 + c] + (P[j4 + c] - P[j3 + c]) * w;
          const nn = NN[j3 + c] + (NN[j4 + c] - NN[j3 + c]) * w;
          const bb = BB[j3 + c] + (BB[j4 + c] - BB[j3 + c]) * w;
          sPos[o + c] = p + bb * cb + nn * sn;
        }
      }
      if (!reduced) step(N, sPos, sOff, sVel, dt, pwx, pwy, isMob() ? 1.0 : 1.6, 26, tIntro < 3 ? sDel : null, bu);
      for (let i = 0; i < N; i++) {
        const o = i * 3, m = i * 16;
        const s = pr * sSz[i];
        arr[m] = arr[m + 5] = arr[m + 10] = s;
        arr[m + 12] = sPos[o] + sOff[o]; arr[m + 13] = sPos[o + 1] + sOff[o + 1]; arr[m + 14] = sPos[o + 2] + sOff[o + 2];
      }
      stream.instanceMatrix.needsUpdate = true;

      // tooth: rides the stream from the hero down into the quote's smile as you scroll
      if (toothReady) {
        const L = curve.getLengths(), nC = ctrl.length - 1, total = L[L.length - 1];
        const uAt = ci => L[Math.round(ci / nC * (L.length - 1))] / total;
        const uA = uAt(2.55), uB = uAt(9);
        const pr0 = THREE.MathUtils.clamp(sy / Math.max(1, anchors.qT + anchors.qH * .5 - vh * .5), 0, 1);
        const e = pr0 < .5 ? 4 * pr0 * pr0 * pr0 : 1 - Math.pow(-2 * pr0 + 2, 3) / 2;
        const u = uA + (uB - uA) * e;
        const f = u * S, j = Math.min(S - 1, f | 0) * 3;
        const h = isMob() ? 1.35 : 1.95;
        const intro = reduced ? 1 : THREE.MathUtils.clamp((tIntro - 1.2) / 1.2, 0, 1);
        const ei = 1 - Math.pow(1 - intro, 3);
        tooth.visible = ei > 0;
        tooth.scale.setScalar(h * (.2 + .8 * ei));
        tooth.position.set(P[j], P[j + 1] + Math.sin(t * 1.1) * .06, P[j + 2] + Rt * 1.05);
        toothInner.rotation.set(.22 + Math.sin(t * .6) * .08, t * .5 + (pwx !== null ? (pwx - tooth.position.x) * .04 : 0), Math.sin(t * .5) * .1 - .15);
      }
    } else tooth.visible = false;

    heap.visible = heapOn && hN > 0;
    if (heap.visible) {
      // the pile starts building when the CTA scrolls into view
      if (heapStart < 0 && sy + vh > anchors.heapT + anchors.heapH * .35) heapStart = t;
      const ta = heapStart < 0 ? -1 : (reduced ? 99 : t - heapStart);
      step(hN, hBase, hOff, hVel, dt, pwx, pwy, isMob() ? .8 : 1.25, 16, null, bu ? { ...bu, s: 9 } : null);
      const arr = heap.instanceMatrix.array, fallH = U * 1.25;
      for (let i = 0; i < hN; i++) {
        const o = i * 3, m = i * 16;
        const p = THREE.MathUtils.clamp((ta - hDel[i]) / .95, 0, 1);
        const drop = ta < 0 ? fallH : fallH * (1 - bounce(p));
        arr[m] = arr[m + 5] = arr[m + 10] = hSz[i] * (ta < 0 ? 0 : 1);
        arr[m + 12] = hBase[o] + hOff[o];
        arr[m + 13] = heapY + hBase[o + 1] + drop + hOff[o + 1];
        arr[m + 14] = hBase[o + 2] + hOff[o + 2];
      }
      heap.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  function refresh() { measure(); controlPoints(); buildCurve(0, 0, 0); restLen = streamLen; layoutStream(); }
  size(); refresh();
  gsap.ticker.add(frame);
  let rT;
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { size(); refresh(); }, 120); });
  new ResizeObserver(() => { clearTimeout(rT); rT = setTimeout(refresh, 150); }).observe(document.body);
  document.fonts && document.fonts.ready.then(() => { refresh(); ScrollTrigger.refresh(); });
  return { measure: refresh, renderer };
}
