import * as THREE from './vendor/three-bundle.js';

{
const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => innerWidth <= 760;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = v => Math.min(1, Math.max(0, v));

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!RM && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
window.__seek = y => { if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y); };
const goTo = (sel, offset = 0) => {
  const el = sel === '#top' ? 0 : $(sel);
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.8, easing: t => 1 - Math.pow(1 - t, 4) });
  else (el === 0 ? scrollTo(0, 0) : el.scrollIntoView());
};
$$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTo(a.dataset.go); }));

/* ---------------- torn paper edges ---------------- */
function tear(el, amp = 3, step = 9) {
  const W = el.offsetWidth, H = el.offsetHeight; if (!W || !H) return;
  const ax = amp / W * 100, ay = amp / H * 100, pts = [], r = Math.random;
  for (let x = 0; x < W; x += step * (0.4 + r())) pts.push(`${(x / W * 100).toFixed(2)}% ${(r() * ay).toFixed(2)}%`);
  for (let y = 0; y < H; y += step * 1.6 * (0.4 + r())) pts.push(`${(100 - r() * ax).toFixed(2)}% ${(y / H * 100).toFixed(2)}%`);
  for (let x = W; x > 0; x -= step * (0.4 + r())) pts.push(`${(x / W * 100).toFixed(2)}% ${(100 - r() * ay).toFixed(2)}%`);
  for (let y = H; y > 0; y -= step * 1.6 * (0.4 + r())) pts.push(`${(r() * ax).toFixed(2)}% ${(y / H * 100).toFixed(2)}%`);
  el.style.clipPath = `polygon(${pts.join(',')})`;
}
function tearCircle(el, jag = 2.2, n = 90) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = 49 - Math.random() * jag; pts.push(`${(50 + rr * Math.cos(a)).toFixed(2)}% ${(50 + rr * Math.sin(a)).toFixed(2)}%`); }
  el.style.clipPath = `polygon(${pts.join(',')})`;
}
const tearAll = () => {
  $$('.eyebrow').forEach(el => tear(el, 3, 7));
  $$('.kt').forEach(el => tear(el, 3, 6));
  $$('.door .d-bg, .vs-art, .pv-art').forEach(el => tear(el, 6, 12));
  $$('.panel.on .p-art').forEach(el => tear(el, 7, 14));
  $$('.bp-stage .disc').forEach(el => tearCircle(el));
};

/* ---------------- text splitting ---------------- */
function splitWords(el, chars = false) {
  const walk = (node) => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          if (chars) [...part].forEach(ch => { const c = document.createElement('span'); c.className = 'wi'; c.textContent = ch; w.appendChild(c); });
          else { const i = document.createElement('span'); i.className = 'wi'; i.textContent = part; w.appendChild(i); }
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('circ')) walk(n);
    });
  };
  walk(el);
  return $$('.wi', el);
}
$$('[data-split],[data-hsplit]').forEach(el => splitWords(el));
$$('[data-csplit] .l').forEach(el => splitWords(el, true));
$$('[data-words]').forEach(el => {
  el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="qw">${w.replace(/[&<>]/g, '')}</span>`).join(' ');
});

/* hand-drawn strokes */
const strokes = (root) => $$('path', root).map(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); return p; });

/* ---------------- 3D ---------------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile() ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 10);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
const key = new THREE.DirectionalLight(0xfff1dc, 2.2); key.position.set(3, 4, 5); scene.add(key);
const rim = new THREE.PointLight(0xffc94a, 30, 20); rim.position.set(-3, 1, 2); scene.add(rim);
scene.add(new THREE.AmbientLight(0xffffff, 0.35));

const viewH = () => 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
const k = () => viewH() / innerHeight;                     // world units per css px
const N = (x, y, z = 0) => { const h = viewH(), w = h * camera.aspect; return new THREE.Vector3(x * w / 2, y * h / 2, z); };
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
resize();

const S = { tooth: { x: .45, y: 0, s: 0, ry: 0, rx: .1 }, imp: { x: .5, y: 0, s: 0, ry: 0, rx: .15 }, spin: 0, impSpin: 0 };
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });

const holder = { tooth: new THREE.Group(), imp: new THREE.Group() };
scene.add(holder.tooth, holder.imp);
const loader = new THREE.GLTFLoader();
loader.setMeshoptDecoder(THREE.MeshoptDecoder);
function prep(gltf, isTooth) {
  const obj = gltf.scene;
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  obj.position.sub(c);
  const g = new THREE.Group(); g.add(obj); g.scale.setScalar(1 / size.y);
  obj.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (isTooth) o.material = new THREE.MeshPhysicalMaterial({ map: m.map || null, color: m.map ? 0xffffff : 0xf7f3ec, roughness: .26, metalness: 0, clearcoat: 1, clearcoatRoughness: .12, sheen: .4, sheenColor: new THREE.Color(0xfff4e0), envMapIntensity: 1.1 });
    else { m.envMapIntensity = 1.4; if (m.transmission) m.transmission = 0; }
  });
  return g;
}
const loadGLB = (url) => new Promise(res => loader.load(url, res, undefined, () => res(null)));
Promise.all([loadGLB('assets/tooth.glb'), loadGLB('assets/implant.glb')]).then(([t, i]) => {
  if (t) holder.tooth.add(prep(t, true));
  if (i) holder.imp.add(prep(i, false));
});

function place(group, st, extraRy, t, bob) {
  const h = viewH(), w = h * camera.aspect;
  group.visible = st.s > .002;
  if (!group.visible) return;
  group.position.set(st.x * w / 2 + mouse.sx * .12, st.y * h / 2 + Math.sin(t * 1.1 + bob) * .05 + mouse.sy * .08, 0);
  group.scale.setScalar(st.s * h);
  group.rotation.set(st.rx + mouse.sy * -.2, st.ry + extraRy + mouse.sx * .35, Math.sin(t * .7 + bob) * .05);
}

/* ---------------- FLOSS: one white strand that threads the story ---------------- */
const flossMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, metalness: 0, clearcoat: .9, clearcoatRoughness: .18, sheen: 1, sheenColor: new THREE.Color(0xffffff), emissive: 0xffffff, emissiveIntensity: .14 });
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2a0606, transparent: true, opacity: .17, depthWrite: false });
const RAD = 10, strands = [];
function strand(cfg) { const s = { hi: 0, hs: 0, tail: 0, r: .042, ...cfg, grp: new THREE.Group() }; scene.add(s.grp); strands.push(s); return s; }
function build(s) {
  if (s.geo) s.geo.dispose();
  s.grp.clear();
  const pts = s.pts();
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', .5);
  const len = curve.getLength();
  s.segs = Math.max(80, Math.round(len * 46));
  s.geo = new THREE.TubeGeometry(curve, s.segs, s.r, RAD, false);
  // arc-length fraction at each control point (for syncing scroll to path landmarks)
  const L = curve.getLengths(400), n = pts.length;
  s.at = (i) => L[Math.round(i / (n - 1) * 400)] / L[400];
  if (s.sgeo) s.sgeo.dispose();
  s.sgeo = s.geo.clone();
  s.shCut = s.segs; for (let i = 0; i <= s.segs; i++) if (curve.getPointAt(i / s.segs).z > 1.6) { s.shCut = i; break; }
  const m = new THREE.Mesh(s.geo, flossMat), sh = new THREE.Mesh(s.sgeo, shadowMat);
  sh.position.set(.07, -.1, -.4); sh.renderOrder = -1;
  s.grp.add(sh, m);
  if (s.onBuild) s.onBuild(s);
}
function drawStrand(s) {
  const per = RAD * 6, head = clamp01(Math.max(s.hi, s.hs)), tail = clamp01(s.tail);
  const h = Math.round(head * s.segs), t = Math.min(h, Math.round(tail * s.segs));
  s.geo.setDrawRange(t * per, (h - t) * per);
  const sh = Math.min(h, s.shCut); s.sgeo.setDrawRange(t * per, Math.max(0, sh - t) * per);
  let vis = h - t > 0 && !s.off;
  if (vis && s.anchor) {
    const r = s.anchor.getBoundingClientRect();
    const off = r.top + r.height / 2 - innerHeight / 2;
    if (Math.abs(off) > innerHeight * 2.2) vis = false;
    s.grp.position.y = -off * k();
  }
  s.grp.visible = vis;
}
// piecewise map: progress p -> path fraction, through landmarks [[p, u], ...]
const pw = (p, lm) => { if (p <= lm[0][0]) return lm[0][1]; for (let i = 1; i < lm.length; i++) if (p <= lm[i][0]) { const [p0, u0] = lm[i - 1], [p1, u1] = lm[i]; return u0 + (u1 - u0) * (p - p0) / (p1 - p0 || 1); } return lm[lm.length - 1][1]; };
// anchor helpers: centre of an element in normalised x and its size in world units
const anchorX = (el) => { const r = el.getBoundingClientRect(); return (r.left + r.width / 2) / innerWidth * 2 - 1; };
const helix = (c, rx, rz, turns, yTop, yBot, a0, out) => { const n = Math.round(turns * 14); for (let i = 0; i <= n; i++) { const f = i / n, a = a0 + f * turns * Math.PI * 2; out.push(new THREE.Vector3(c.x + rx * Math.cos(a), c.y + yTop + (yBot - yTop) * f, c.z + rz * Math.sin(a))); } return out; };

// 1. hero: pulled out from between the teeth, lassos the headline, then flies at you
const zoomEl = $('.zoom');
const heroS = strand({
  pts: () => {
    const r = { l: zoomEl.offsetLeft, t: zoomEl.offsetTop, w: zoomEl.offsetWidth, h: zoomEl.offsetHeight };
    const ox = (r.l + r.w * .53) / innerWidth * 2 - 1, oy = -((r.t + r.h * .5) / innerHeight * 2 - 1);
    const m = isMobile();
    const p = m ? [
      [ox, oy, -.2], [ox - .1, oy - .12, 1.2], [ox - .55, oy - .2, 1.5], [-.75, oy - .05, .4], [-.85, oy + .25, -.4], [-.4, oy + .38, .5], [0, oy + .3, 1.2], [.6, oy + .5, .4], [.9, .9, -.4], [.5, .95, 1],
      [.25, .4, 3], [.08, .1, 6], [0, 0, 9.4], [-.02, 0, 11]
    ] : [
      [ox, oy, -.2], [ox - .03, oy - .16, .7], [ox - .1, -.5, .9], [.08, -.7, .6], [-.04, -.86, .1], [-.16, -.7, -.2], [-.06, -.58, .3], [.06, -.74, .7],
      [.3, -.92, .4], [.66, -.86, 0], [.95, -.5, -.5], [1.0, .08, -.4], [.86, .58, .1], [.6, .8, .5], [.42, .64, .8],
      [.3, .32, 2.4], [.12, .1, 5.2], [.02, 0, 8.4], [0, 0, 9.7], [-.03, 0, 11]
    ];
    return p.map(q => N(q[0], q[1], q[2]));
  },
  onBuild: s => { s.intro = s.at(isMobile() ? 9 : 14); }
});

// 2. wellbeing: a loop through the collage, scrolling with the section
const wbAnchor = $('.wb-art');
const wbS = strand({
  anchor: wbAnchor,
  pts: () => {
    const ax = anchorX(wbAnchor), m = isMobile();
    const p = m
      ? [[-1.3, .5, -1], [-.5, .45, .6], [ax + .3, .3, 1.2], [ax + .5, -.05, .6], [ax, -.25, -.3], [ax - .5, -.05, .5], [ax - .2, .2, 1.1], [.5, -.4, .6], [1.3, -.55, -.8]]
      : [[-1.3, .7, -1], [-.85, .78, .3], [ax + .15, .58, .8], [ax + .42, .2, .6], [ax + .25, -.22, -.3], [ax - .2, -.24, .3], [ax - .1, .1, .9], [ax + .28, .02, .7], [ax + .1, -.5, .4], [ax - .35, -.8, .1], [-1.3, -.95, -.8]];
    return p.map(q => N(q[0], q[1], q[2]));
  }
});

// 3. the Wellness Blueprint: floss coils around the tooth, one loop per step, then comes at you
const TC = () => isMobile() ? { x: 0, y: 0, s: .26 } : { x: .45, y: -.02, s: .55 };
const bpStage = $('.bp-stage');
const bpS = strand({
  r: .05,
  pts: () => {
    const c = TC(), C = N(c.x, c.y, 0), h = viewH(), th = c.s * h, rx = th * .5, rz = th * .44;
    const out = isMobile() ? [N(1.35, c.y + .3, -3), N(c.x + .5, c.y + .32, -.6), N(c.x + .15, c.y + .3, .3)] : [N(1.35, 1.15, -3), N(c.x + .4, c.y + .85, -.6), N(c.x + .12, c.y + .6, .3)];
    helix(C, rx, rz, 3.25, th * .42, -th * .5, Math.PI * .85, out);
    const last = out[out.length - 1];
    out.push(new THREE.Vector3(last.x - .2, last.y - .25, 2.2), N(c.x - .42, c.y - .45, 5.6), N(c.x - .5, c.y - .2, 9.6), N(c.x - .52, c.y - .1, 11));
    return out;
  },
  onBuild: s => { s.hStart = s.at(3); s.hEnd = s.at(3 + Math.round(3.25 * 14)); }
});

// 4. care: stitches across the tops of the collage doors
const doorsEl = $('.doors');
const careS = strand({
  anchor: doorsEl,
  pts: () => { const out = [], m = isMobile(), base = m ? 0 : .2; for (let i = 0; i <= 14; i++) { const f = i / 14; out.push(N(-1.35 + f * 2.7, base + (m ? .025 : .09) * Math.sin(f * Math.PI * (m ? 2.4 : 4.2)), i % 2 ? 1.2 : -.6)); } return out; }
});

// 5. implants: threads around the implant like a floss threader
const impS = strand({
  pts: () => {
    const mob = isMobile(), c = mob ? { x: 0, y: -.62, s: .4 } : { x: .5, y: 0, s: .72 }, C = N(c.x, c.y, 0), th = c.s * viewH();
    const out = [N(1.35, .95, -2), N(c.x + .3, c.y + .55, 0)];
    helix(C, th * .32, th * .3, 2.4, th * .05, -th * .42, 0, out);
    const last = out[out.length - 1];
    out.push(new THREE.Vector3(last.x - .6, last.y - .3, 1.5), N(c.x - .7, -1.3, 3));
    return out;
  }
});

// 6. payment: draws a heart around the hand-drawn heart note
const payAnchor = $('.pay-art');
const payS = strand({
  anchor: payAnchor,
  pts: () => {
    const ax = anchorX(payAnchor), A = N(ax, 0, 0), sz = payAnchor.offsetWidth * k() * .036;
    const out = [N(ax - .2, -1.3, -1.5), N(ax - .06, -.72, .3)];
    for (let i = 0; i <= 36; i++) {
      const t = Math.PI + i / 36 * Math.PI * 2;
      const hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      out.push(new THREE.Vector3(A.x + hx * sz, A.y + hy * sz + sz * 2, Math.sin(i / 36 * Math.PI * 2) * .8));
    }
    out.push(N(ax + .5, -.62, .8), N(1.35, -.88, -1));
    return out;
  }
});

// 7. CTA: the strand swoops in and ties a heart beside the button (text always stays above the floss)
const ctaBtn = $('#cta-btn');
const ctaS = strand({
  anchor: ctaBtn,
  pts: () => {
    const r = ctaBtn.getBoundingClientRect(), K = k(), m = innerWidth < 760;
    const cx = anchorX(ctaBtn), C = N(cx, 0, 0), bw = r.width * K, bh = r.height * K;
    const sz = bw * (m ? .024 : .036);
    const H = new THREE.Vector3(C.x - bw * (m ? .05 : 1.05), C.y - bh * (m ? 2.1 : 2.4), 0); // heart centre
    const tipY = H.y - 17 * sz;
    const out = [new THREE.Vector3(N(-1.35, 0).x, tipY + bh * 4.2, -1.2), new THREE.Vector3(H.x - 34 * sz, tipY + bh * 1.2, .2), new THREE.Vector3(H.x - 10 * sz, tipY - 4 * sz, .5)];
    for (let i = 0; i <= 44; i++) {
      const t = Math.PI + i / 44 * Math.PI * 2;
      const hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      out.push(new THREE.Vector3(H.x + hx * sz, H.y + hy * sz, .35 + Math.sin(i / 44 * Math.PI * 2) * .55));
    }
    out.push(new THREE.Vector3(H.x + 12 * sz, tipY - 5 * sz, .6), new THREE.Vector3(H.x + 40 * sz, tipY - bh * .6, .9), new THREE.Vector3(N(1.35, 0).x, tipY - bh * 2.2, -1));
    return out;
  }
});

let built = false;
const buildAll = () => { strands.forEach(build); built = true; };

const t0 = performance.now();
function render() {
  const t = (performance.now() - t0) / 1000;
  mouse.sx += (mouse.x - mouse.sx) * .06; mouse.sy += (mouse.y - mouse.sy) * .06;
  if (isMobile() && bpStage) { const r = bpStage.getBoundingClientRect(); S.tooth.y = -((r.top + r.height / 2) / innerHeight * 2 - 1); }
  place(holder.tooth, S.tooth, (RM ? 0 : t * .3) + S.spin, t, 0);
  place(holder.imp, S.imp, (RM ? 0 : t * .25) + S.impSpin, t, 1.7);
  let any = holder.tooth.visible || holder.imp.visible;
  if (built) strands.forEach(s => { drawStrand(s); if (s.grp.visible) { any = true; s.grp.rotation.z = Math.sin(t * .5 + s.segs) * .006; } });
  canvas.style.visibility = any ? 'visible' : 'hidden';
  if (any) renderer.render(scene, camera);
}
gsap.ticker.add(render);

/* ---------------- cursor + magnet ---------------- */
const cur = $('.cursor');
if (matchMedia('(hover:hover)').matches) {
  const cx = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
  addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); });
  $$('[data-cursor]').forEach(el => {
    el.addEventListener('pointerenter', () => { cur.querySelector('span').textContent = el.dataset.cursor; cur.classList.add('big'); });
    el.addEventListener('pointerleave', () => cur.classList.remove('big'));
  });
  $$('[data-magnet]').forEach(el => {
    const mx = gsap.quickTo(el, 'x', { duration: .6, ease: 'elastic.out(1,.4)' }), my = gsap.quickTo(el, 'y', { duration: .6, ease: 'elastic.out(1,.4)' });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .3); my((e.clientY - r.top - r.height / 2) * .4); });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
} else cur.remove();

/* ---------------- nav + progress ---------------- */
const nav = $('.nav');
let lastY = 0;
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => {
  const y = self.scroll();
  gsap.set('.progress', { scaleX: self.progress });
  nav.classList.toggle('solid', y > 60);
  nav.classList.toggle('hide', y > lastY && y > 400);
  lastY = y;
} });

/* ---------------- intro (no loading screen) ---------------- */
const heroChars = $$('.hero h1 .wi');
gsap.set(heroChars, { yPercent: 115 });
gsap.set('.hero-copy .eyebrow, .hero-copy [data-reveal], .scroll-cue, .n-hero span', { autoAlpha: 0, y: 30 });
gsap.set('.zoom-in', { scale: .35, rotate: -14, autoAlpha: 0 });
gsap.set('.zoom .sun', { scale: 0 });
const heroStrokes = [...strokes($('.zoom .rays')), ...strokes($('.s-under')), ...strokes($('.n-hero'))];
document.documentElement.classList.remove('pre');

const start = () => {
  tearAll(); buildAll(); ScrollTrigger.refresh();
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.zoom-in', { scale: 1, rotate: 0, autoAlpha: 1, duration: 1.8, ease: 'elastic.out(1,.62)' }, .05)
    .to('.zoom .sun', { scale: 1, duration: 1.4 }, .2)
    .to(heroChars, { yPercent: 0, duration: 1.2, stagger: .022 }, .1)
    .to('.hero-copy .eyebrow, .hero-copy [data-reveal], .scroll-cue', { autoAlpha: 1, y: 0, duration: 1.2, stagger: .12 }, .6)
    .to(heroStrokes, { strokeDashoffset: 0, duration: .9, stagger: .12, ease: 'power3.out' }, .9)
    .to('.n-hero span', { autoAlpha: 1, y: 0, duration: .8 }, 1.5)
    .to(heroS, { hi: () => heroS.intro, duration: 2.6, ease: 'power2.inOut' }, .7);
};
Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]).then(() => requestAnimationFrame(start));
let rT; addEventListener('resize', () => { resize(); clearTimeout(rT); rT = setTimeout(() => { tearAll(); buildAll(); ScrollTrigger.refresh(); }, 250); });

/* ---------------- hero portal ---------------- */
const zoom = zoomEl;
const OX = .5615, OY = .4481, IR = 371 / 2000;
const zoomTarget = () => {
  const pin = $('.hero-pin');
  const hx = zoom.offsetLeft + zoom.offsetWidth * OX, hy = zoom.offsetTop + zoom.offsetHeight * OY;
  return { x: pin.clientWidth / 2 - hx, y: pin.clientHeight / 2 - hy, s: Math.hypot(innerWidth, innerHeight) / 2 / (zoom.offsetWidth * IR) * 1.12 };
};
if (!RM) {
  const htl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: .8, invalidateOnRefresh: true } });
  htl.to('.hero h1 .l:nth-child(1)', { xPercent: -60, autoAlpha: 0, ease: 'power2.in', duration: .25 }, 0)
     .to('.hero h1 .l:nth-child(2)', { xPercent: 60, autoAlpha: 0, ease: 'power2.in', duration: .25 }, .02)
     .to('.hero h1 .l:nth-child(3)', { xPercent: -40, autoAlpha: 0, ease: 'power2.in', duration: .25 }, .04)
     .to('.hero-copy .eyebrow, .hero-copy .lede, .hero-copy .btns, .scroll-cue, .s-under, .n-hero', { autoAlpha: 0, y: -40, duration: .15 }, 0)
     .to('.zoom .sun, .zoom .rays, .zoom .dots', { scale: 0, autoAlpha: 0, duration: .2 }, .05)
     .fromTo(heroS, { tail: 0 }, { tail: .985, duration: .4, ease: 'power2.in' }, .3)
     .to(zoom, { x: () => zoomTarget().x, y: () => zoomTarget().y, scale: () => zoomTarget().s, ease: 'power3.in', duration: .62 }, .12)
     .to('.zoom .mouth', { autoAlpha: 0, duration: .2, ease: 'none' }, .42)
     .from('.inside .eyebrow', { autoAlpha: 0, y: 30, duration: .1 }, .74)
     .from('.inside h2 .wi', { yPercent: 115, stagger: .015, duration: .16, ease: 'power3.out' }, .76)
     .to({}, { duration: .1 });
  // the scroll head only takes over once it passes the intro head
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom bottom', onUpdate: s => { const I = heroS.intro || 0; heroS.hs = s.progress < .02 ? 0 : I + (1 - I) * clamp01((s.progress - .02) / .5); } });
}

/* ---------------- generic reveals ---------------- */
$$('[data-split]').forEach(el => gsap.from($$('.wi', el), { yPercent: 115, rotate: 3, duration: 1.2, ease: 'expo.out', stagger: .045, scrollTrigger: { trigger: el, start: 'top 85%' } }));
$$('[data-reveal]').forEach(el => { if (!el.closest('.hero-copy')) gsap.from(el, { y: 50, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }); });
$$('[data-stagger]').forEach(el => gsap.from(el.children, { y: 60, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: el, start: 'top 85%' } }));
$$('[data-pop]').forEach(el => gsap.from(el, { scale: 0, duration: 1.6, ease: 'elastic.out(1,.55)', scrollTrigger: { trigger: el, start: 'top 85%' } }));
$$('section .rays, .note').forEach(el => { if (el.closest('.hero')) return; gsap.to(strokes(el), { strokeDashoffset: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 80%' } }); });
$$('.eyebrow').forEach(el => { if (!el.closest('.hero-copy')) gsap.from(el, { scaleX: 0, rotate: -8, transformOrigin: 'left center', duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }); });
$$('.tape').forEach(el => gsap.from(el, { autoAlpha: 0, scale: 1.6, duration: .6, ease: 'back.out(2)', scrollTrigger: { trigger: el, start: 'top 85%' } }));
$$('.art[data-depth]').forEach(el => {
  const d = parseFloat(el.dataset.depth);
  gsap.from(el, { scale: .7, rotate: d > 0 ? -10 : 10, autoAlpha: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  if (!RM) gsap.fromTo(el, { yPercent: d * 24 }, { yPercent: -d * 24, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
  const m = $('.m', el);
  if (m && matchMedia('(hover:hover)').matches) {
    const qx = gsap.quickTo(m, 'x', { duration: 1.2, ease: 'power3' }), qy = gsap.quickTo(m, 'y', { duration: 1.2, ease: 'power3' });
    addEventListener('pointermove', e => { qx((e.clientX / innerWidth - .5) * 50 * d); qy((e.clientY / innerHeight - .5) * 40 * d); }, { passive: true });
  }
});

/* ---------------- scroll-linked strands ---------------- */
const scrubStrand = (s, trigger, hs, he, ts, te) => {
  ScrollTrigger.create({ trigger, start: hs, end: he, scrub: true, onUpdate: x => { s.hs = x.progress; } });
  ScrollTrigger.create({ trigger, start: ts, end: te, scrub: true, onUpdate: x => { s.tail = x.progress; } });
};
scrubStrand(wbS, '.wellbeing', 'top 75%', 'center 40%', 'center 20%', 'bottom 10%');
scrubStrand(payS, '.pay-art', 'top 85%', 'center 40%', 'center 15%', 'bottom -20%');
scrubStrand(ctaS, '#cta-btn', 'top 95%', 'top 45%', 'top 15%', 'top -60%');

/* ---------------- 3D zones ---------------- */
function zone(trigger, target, which, start, end) {
  const on = () => gsap.to(S[which], { ...target(), duration: 1.4, ease: 'expo.out', overwrite: 'auto' });
  const off = () => gsap.to(S[which], { s: 0, duration: .8, ease: 'expo.inOut', overwrite: 'auto' });
  ScrollTrigger.create({ trigger, start, end, onEnter: on, onEnterBack: on, onLeave: off, onLeaveBack: off, invalidateOnRefresh: true });
}
if (isMobile()) zone('.bp-stage', () => ({ ...TC(), rx: .15 }), 'tooth', 'top 95%', 'bottom 5%');
else zone('.bp', () => ({ ...TC(), rx: .15 }), 'tooth', 'top 40%', 'bottom 60%');
zone('.implants', () => isMobile() ? { x: 0, y: -.62, s: .4, rx: .2 } : { x: .5, y: 0, s: .72, rx: .25 }, 'imp', 'top 45%', 'bottom 55%');

const mm = gsap.matchMedia();

/* ---------------- blueprint: steps + collage + floss coil ---------------- */
const steps = $$('.step'), polas = $$('.pola'), rail = $$('.bp-rail .kt');
mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.set(steps, { autoAlpha: 0, y: 60 });
  gsap.set(polas, { autoAlpha: 0, scale: .5, y: -90, rotate: (i) => [-30, 25, -20][i] });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.bp', start: 'top top', end: 'bottom bottom', scrub: .8,
    onUpdate: self => {
      const p = self.progress, i = Math.min(2, Math.floor(p * 3));
      rail.forEach((r, k2) => r.classList.toggle('on', k2 === i));
      S.spin = p * Math.PI * 1.5;
      bpS.hs = pw(p, [[0, 0], [.06, bpS.hStart], [.9, bpS.hEnd], [1, 1]]);
      bpS.tail = pw(p, [[0, 0], [.9, 0], [1, .9]]);
    } } });
  tl.from('.bp-big', { xPercent: 30, duration: 3, ease: 'none' }, 0)
    .from('.bp-stage .disc', { scale: .2, rotate: -40, duration: .5, ease: 'back.out(1.4)' }, 0);
  steps.forEach((s, i) => {
    tl.to(s, { autoAlpha: 1, y: 0, duration: .3, ease: 'power3.out' }, i + .05)
      .to(polas[i], { autoAlpha: 1, scale: 1, y: 0, rotate: 0, duration: .4, ease: 'back.out(1.8)' }, i + .1);
    if (i < 2) tl.to(s, { autoAlpha: 0, y: -60, duration: .25, ease: 'power3.in' }, i + .78);
  });
  tl.from('.bp-stage .ring.r', { scale: .4, duration: 3, ease: 'none' }, 0);
  return () => { gsap.set([steps, polas], { clearProps: 'all' }); S.spin = 0; };
});
mm.add('(max-width: 760px)', () => {
  bpS.anchor = bpStage;
  ScrollTrigger.create({ trigger: '.bp-stage', start: 'top 85%', end: 'bottom 10%', scrub: true, onUpdate: s => {
    bpS.hs = pw(s.progress, [[0, 0], [.1, bpS.hStart], [.85, bpS.hEnd], [1, 1]]); bpS.tail = pw(s.progress, [[0, 0], [.88, 0], [1, .9]]);
  } });
  return () => { bpS.anchor = null; bpS.grp.position.y = 0; };
});

/* calm pass: the floss only appears at three moments (hero, Blueprint, CTA) */
wbS.off = impS.off = payS.off = careS.off = true;

/* ---------------- explorer doors scroll-in ---------------- */
scrubStrand(careS, '.doors', 'top 85%', 'center 40%', 'center 20%', 'bottom -10%');
gsap.from('.door', { y: 140, rotate: (i) => [-8, 6, -5, 7][i], autoAlpha: 0, duration: 1.3, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.doors', start: 'top 85%' } });

/* ---------------- implants ---------------- */
mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.timeline({ scrollTrigger: { trigger: '.implants', start: 'top top', end: 'bottom bottom', scrub: 1,
    onUpdate: s => { S.impSpin = s.progress * Math.PI * 2.5; impS.hs = pw(s.progress, [[.05, 0], [.8, 1]]); impS.tail = pw(s.progress, [[.85, 0], [1, 1]]); } } })
    .from('.imp-word', { xPercent: 40, duration: 1, ease: 'none' }, 0)
    .from('.imp-disc', { scale: .3, duration: .5, ease: 'power2.out' }, 0);
});
mm.add('(max-width: 760px)', () => {
  ScrollTrigger.create({ trigger: '.implants', start: 'top 50%', end: 'bottom 50%', scrub: true, onUpdate: s => { impS.hs = pw(s.progress, [[0, 0], [.7, 1]]); impS.tail = pw(s.progress, [[.8, 0], [1, 1]]); } });
});

/* ---------------- doctor tear ---------------- */
gsap.timeline({ scrollTrigger: { trigger: '.frame', start: 'top 80%', end: 'top 25%', scrub: 1 } })
  .fromTo('.frame .tear', { scale: .12, rotate: -25 }, { scale: 1, rotate: 0, ease: 'power3.out' })
  .fromTo('.frame .photo', { scale: 1.4 }, { scale: 1, ease: 'power3.out' }, 0);
$$('[data-words]').forEach(el => gsap.to($$('.qw', el), { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } }));

/* ---------------- marquee ---------------- */
const track = $('.mq-track');
let mqX = 0, vel = 0;
gsap.ticker.add((t, dt) => {
  const half = track.scrollWidth / 2, v = lenis ? lenis.velocity : 0;
  vel += (v - vel) * .1;
  mqX -= (RM ? 0 : (1.2 + Math.abs(vel) * .25)) * (dt / 16.7);
  if (mqX <= -half) mqX += half;
  track.style.transform = `translate3d(${mqX}px,0,0) skewX(${gsap.utils.clamp(-12, 12, -vel * .6)}deg)`;
});
gsap.from('.ft-mark', { yPercent: 60, autoAlpha: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: 'footer', start: 'top 75%' } });
gsap.from('.ft-line', { scaleX: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.ft-line', start: 'top 95%' } });

/* ---------------- faq accordion ---------------- */
$$('details').forEach(d => {
  const s = $('summary', d), a = $('.ans', d);
  if (!a) return;
  s.addEventListener('click', e => {
    e.preventDefault();
    if (d.open) gsap.to(a, { height: 0, duration: .5, ease: 'expo.inOut', onComplete: () => { d.open = false; ScrollTrigger.refresh(); } });
    else { d.open = true; gsap.fromTo(a, { height: 0 }, { height: 'auto', duration: .7, ease: 'expo.out', onComplete: () => ScrollTrigger.refresh() }); }
  });
});

/* ---------------- form ---------------- */
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.currentTarget;
  if (!f.name.value.trim() || !f.email.value.includes('@')) { (f.name.value.trim() ? f.email : f.name).focus(); return; }
  $('.sent', f).classList.add('on');
  gsap.from($('.sent', f), { y: 20, autoAlpha: 0, duration: .8, ease: 'expo.out' });
});

/* ================= v3: guided navigation ================= */
/* nav dropdowns: hover on desktop, click/keyboard everywhere */
const dds = $$('.dd');
const closeDD = (except) => dds.forEach(d => { if (d !== except) { d.classList.remove('on'); $('.dd-t', d).setAttribute('aria-expanded', 'false'); } });
dds.forEach(d => {
  const t = $('.dd-t', d); let hT;
  const open = () => { clearTimeout(hT); closeDD(d); d.classList.add('on'); t.setAttribute('aria-expanded', 'true'); };
  const close = () => { hT = setTimeout(() => { d.classList.remove('on'); t.setAttribute('aria-expanded', 'false'); }, 160); };
  if (matchMedia('(hover:hover)').matches) { d.addEventListener('pointerenter', open); d.addEventListener('pointerleave', close); }
  t.addEventListener('click', () => d.classList.contains('on') ? (d.classList.remove('on'), t.setAttribute('aria-expanded', 'false')) : open());
  $$('a', d).forEach(a => a.addEventListener('click', () => closeDD()));
});
addEventListener('click', e => { if (!e.target.closest('.dd')) closeDD(); if (!e.target.closest('.dock')) dock.classList.remove('on'); });
addEventListener('keydown', e => { if (e.key === 'Escape') { closeDD(); dock.classList.remove('on'); toggleMenu(false); } });

/* mobile menu */
const mbtn = $('.menu-btn'), mnav = $('.mnav');
const toggleMenu = (on = !mnav.classList.contains('on')) => {
  mnav.classList.toggle('on', on); mbtn.classList.toggle('on', on);
  mbtn.setAttribute('aria-expanded', on); mnav.setAttribute('aria-hidden', !on);
  if (lenis) on ? lenis.stop() : lenis.start();
};
mbtn.addEventListener('click', () => toggleMenu());
$$('a', mnav).forEach(a => a.addEventListener('click', () => toggleMenu(false)));

/* quick-jump dock */
const dock = $('.dock');
$('.dock-t', dock).addEventListener('click', () => { dock.classList.toggle('on'); $('.dock-t', dock).setAttribute('aria-expanded', dock.classList.contains('on')); });
$$('.dock-p a', dock).forEach(a => a.addEventListener('click', () => dock.classList.remove('on')));
ScrollTrigger.create({ trigger: '#wellbeing', start: 'top 70%', endTrigger: '#contact', end: 'top 60%', onToggle: s => { dock.classList.toggle('show', s.isActive); if (!s.isActive) dock.classList.remove('on'); } });

/* CTAs that pre-select the form topic */
$$('[data-topic]').forEach(a => a.addEventListener('click', () => { const sel = $('#form select'); const o = [...sel.options].find(o => o.text === a.dataset.topic); if (o) sel.value = o.value; }));

/* ---------------- collage explorer: zoom into a door ---------------- */
const stage = $('.stage'), backBtn = $('.back', stage), doors = $$('.door');
let openDoor = null;
doors.forEach(door => door.addEventListener('click', () => openPanel(door)));
function openPanel(door) {
  if (openDoor) return;
  openDoor = door; careS.off = true;
  const panel = $(`.panel[data-panel="${door.dataset.open}"]`);
  const others = doors.filter(d => d !== door);
  gsap.timeline()
    .to(others, { y: 90, rotate: () => gsap.utils.random(-14, 14), autoAlpha: 0, duration: .45, stagger: .05, ease: 'power3.in' }, 0)
    .to(door, { scale: 1.35, autoAlpha: 0, duration: .55, ease: 'power3.in' }, .08)
    .add(() => {
      doorsEl.style.display = 'none';
      $$('.panel').forEach(p => p.classList.toggle('on', p === panel));
      stage.classList.add('on');
      tear($('.p-art', panel), 7, 14);
      ScrollTrigger.refresh();
      goTo('.stage', -110);
    })
    .fromTo($('.p-art', panel), { scale: .35, rotate: -14, autoAlpha: 0 }, { scale: 1, rotate: 0, autoAlpha: 1, duration: 1.2, ease: 'elastic.out(1,.72)', clearProps: 'transform' })
    .fromTo([backBtn, ...$$('.p-body > *', panel)], { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .06, duration: .8, ease: 'expo.out', clearProps: 'transform' }, '<.15');
}
backBtn.addEventListener('click', () => {
  if (!openDoor) return;
  const panel = $('.panel.on', stage);
  gsap.timeline()
    .to([backBtn, ...$$('.p-body > *', panel)], { y: -20, autoAlpha: 0, duration: .3, stagger: .02, ease: 'power2.in' }, 0)
    .to($('.p-art', panel), { scale: .4, rotate: 10, autoAlpha: 0, duration: .45, ease: 'power3.in' }, 0)
    .add(() => {
      stage.classList.remove('on'); panel.classList.remove('on');
      gsap.set([backBtn, ...$$('.p-body > *', panel), $('.p-art', panel)], { clearProps: 'all' });
      doorsEl.style.display = '';
      ScrollTrigger.refresh();
      goTo('.c2-head', -120);
    })
    .fromTo(doors, { y: 90, scale: .9, rotate: (i) => [-8, 6, -5, 7][i], autoAlpha: 0 }, { y: 0, scale: 1, rotate: 0, autoAlpha: 1, duration: 1, stagger: .07, ease: 'expo.out', clearProps: 'all',
      onComplete: () => { openDoor = null; } });
});

/* hover lift done in JS so it never fights the scroll-in tweens */
if (matchMedia('(hover:hover)').matches) $$('.door, .pv').forEach((el, i) => {
  el.addEventListener('pointerenter', () => gsap.to(el, { y: el.classList.contains('pv') ? -8 : -14, rotate: i % 2 ? 1.2 : -1.2, duration: .7, ease: 'expo.out', overwrite: 'auto' }));
  el.addEventListener('pointerleave', () => gsap.to(el, { y: 0, rotate: 0, duration: .9, ease: 'elastic.out(1,.5)', overwrite: 'auto' }));
});

/* ---------------- perspectives carousel ---------------- */
const psTrack = $('.ps-track');
$$('.ps-b').forEach(b => b.addEventListener('click', () => psTrack.scrollBy({ left: +b.dataset.dir * ($('.pv', psTrack).offsetWidth + 22), behavior: 'smooth' })));
gsap.from('.pv', { y: 80, rotate: (i) => (i % 2 ? 4 : -4), autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.ps-track', start: 'top 85%' } });
gsap.from('.vs', { y: 80, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.v-steps', start: 'top 85%' } });
gsap.from('.pcard .ic', { scale: 0, rotate: -20, duration: 1.4, ease: 'elastic.out(1,.6)', stagger: .1, scrollTrigger: { trigger: '.pay-cards', start: 'top 85%' } });
addEventListener('load', () => ScrollTrigger.refresh());
}
