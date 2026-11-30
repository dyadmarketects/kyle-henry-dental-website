import * as THREE from './vendor/three-bundle.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => innerWidth < 760;
if (reduced) document.documentElement.classList.add('reduced');
gsap.registerPlugin(ScrollTrigger);

/* ================= smooth scroll + navigation ================= */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ duration: 1.25, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const goTo = sel => {
  const el = sel === '#top' ? 0 : $(sel);
  if (lenis) lenis.scrollTo(el, { duration: 2, easing: t => 1 - Math.pow(1 - t, 4) });
  else (el ? (el.scrollIntoView ? el.scrollIntoView({ behavior: 'smooth' }) : scrollTo({ top: 0, behavior: 'smooth' })) : 0);
};
$$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTo(a.dataset.go); toggleMenu(false); }));
$$('[data-topic]').forEach(a => a.addEventListener('click', () => { const s = $('#form select'); const o = [...s.options].find(o => o.text === a.dataset.topic); if (o) s.value = o.value; }));
$('#form').addEventListener('submit', e => { e.preventDefault(); e.currentTarget.classList.add('done'); });

const mbtn = $('.menu-btn'), mnav = $('.mnav');
function toggleMenu(on = !mnav.classList.contains('on')) {
  mnav.classList.toggle('on', on); mbtn.classList.toggle('on', on);
  mbtn.setAttribute('aria-expanded', on); mnav.setAttribute('aria-hidden', !on);
  if (lenis) on ? lenis.stop() : lenis.start();
}
mbtn.addEventListener('click', () => toggleMenu());
const dd = $('.dd');
$('.dd-t').addEventListener('click', () => { const on = !dd.classList.contains('on'); dd.classList.toggle('on', on); $('.dd-t').setAttribute('aria-expanded', on); });
addEventListener('click', e => { if (!e.target.closest('.dd')) dd.classList.remove('on'); });

/* ================= text reveals ================= */
const sections = $$('.s');
if (!reduced) {
  sections.forEach((sec, i) => {
    const items = $$('.r', sec);
    if (i === 0) gsap.to(items, { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out', stagger: .12, delay: .35 });
    else gsap.to(items, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: sec, start: 'top 62%' } });
  });
  gsap.from('.hero h1 .w', { yPercent: 40, rotate: 2, duration: 1.6, ease: 'expo.out', stagger: .14, delay: .35 });
}

/* rail: section name + progress */
const railN = $('.rail-n'), railT = $('.rail-t'), railB = $('.rail b');

/* ================= 3D scene ================= */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile() ? 1.5 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const BG = new THREE.Color('#f4f1ec');
scene.background = BG;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.03).texture;

const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 100);
scene.add(camera);

// soft backdrop shapes that ride with the camera so the glass always has warm colour to refract
const backdrop = new THREE.Group(); camera.add(backdrop);
const sun = new THREE.Mesh(new THREE.CircleGeometry(3.6, 96), new THREE.MeshBasicMaterial({ color: '#ffd12e', toneMapped: false }));
const ember = new THREE.Mesh(new THREE.CircleGeometry(1.5, 96), new THREE.MeshBasicMaterial({ color: '#e01a2b', toneMapped: false }));
sun.position.set(2.4, .6, -16); ember.position.set(-4.4, -2.8, -17);
backdrop.add(sun);

const key = new THREE.DirectionalLight('#fff4e6', 1.6); key.position.set(4, 6, 6); scene.add(key);
scene.add(new THREE.HemisphereLight('#ffffff', '#e9dcc8', .6));

const world = new THREE.Group(); scene.add(world);
const coil = new THREE.Group(); world.add(coil);

/* --- the floss coil: one ribbed glass strand wrapping the tooth --- */
const R = 2.35, TURNS = 4.25, TOP = 5.2, BOT = -5.4;
const pts = [];
pts.push(new THREE.Vector3(6.5, TOP + 3.2, -3.5), new THREE.Vector3(4.2, TOP + 1.6, -1.4));
const NP = 220;
for (let i = 0; i <= NP; i++) {
  const t = i / NP, a = t * TURNS * Math.PI * 2 - Math.PI * .35;
  pts.push(new THREE.Vector3(Math.cos(a) * R, TOP - (TOP - BOT) * t, Math.sin(a) * R));
}
const lastA = TURNS * Math.PI * 2 - Math.PI * .35;
pts.push(new THREE.Vector3(Math.cos(lastA + .6) * R * 1.6, BOT - 1.4, Math.sin(lastA + .6) * R * 1.6), new THREE.Vector3(-6.5, BOT - 3.5, 2));
const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
const LEN = curve.getLength();

const mob = isMobile();
const TUB = mob ? 2600 : 5200, RAD = mob ? 20 : 30, TUBE_R = .5, RIB = .16;
function ribbed(radius, amp, segs, rads) {
  const g = new THREE.TubeGeometry(curve, segs, radius, rads, false);
  const p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    curve.getPointAt(i / segs, c);
    const s = i / segs * LEN;
    const k = 1 + amp * (Math.pow(.5 + .5 * Math.cos(s / RIB * Math.PI * 2), 2.2) - .5);
    for (let j = 0; j <= rads; j++) {
      const idx = i * (rads + 1) + j;
      v.fromBufferAttribute(p, idx).sub(c).multiplyScalar(k).add(c);
      p.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}
const glass = new THREE.MeshPhysicalMaterial({
  color: '#ffffff', metalness: 0, roughness: .05, transmission: 1, thickness: .9, ior: 1.48,
  dispersion: mob ? 0 : .35, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: .04,
  attenuationColor: new THREE.Color('#fff4e4'), attenuationDistance: 4, envMapIntensity: 1.35
});
const tube = new THREE.Mesh(ribbed(TUBE_R, .22, TUB, RAD), glass);
coil.add(tube);

// liquid core: brand red flowing into gold, fills as you scroll
const LSEG = mob ? 900 : 1600, LRAD = 14;
const liqGeo = new THREE.TubeGeometry(curve, LSEG, .27, LRAD, false);
{
  const n = liqGeo.attributes.position.count, col = new Float32Array(n * 3);
  const a = new THREE.Color('#e01a2b'), b = new THREE.Color('#ff7a1a'), c2 = new THREE.Color('#e0a72e'), tmp = new THREE.Color();
  for (let i = 0; i <= LSEG; i++) {
    const t = i / LSEG;
    t < .5 ? tmp.copy(a).lerp(b, t / .5) : tmp.copy(b).lerp(c2, (t - .5) / .5);
    for (let j = 0; j <= LRAD; j++) { const k = (i * (LRAD + 1) + j) * 3; col[k] = tmp.r; col[k + 1] = tmp.g; col[k + 2] = tmp.b; }
  }
  liqGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
const liquid = new THREE.Mesh(liqGeo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .22, clearcoat: .8, clearcoatRoughness: .1, envMapIntensity: .9, emissive: '#3a0508', emissiveIntensity: .35 }));
coil.add(liquid);
const setFill = f => liqGeo.setDrawRange(0, Math.floor(LSEG * THREE.MathUtils.clamp(f, 0, 1)) * LRAD * 6);
setFill(.12);

/* --- tooth + implant inside the coil --- */
const loader = new THREE.GLTFLoader();
loader.setMeshoptDecoder(THREE.MeshoptDecoder);
const holders = { tooth: new THREE.Group(), implant: new THREE.Group() };
holders.tooth.position.set(0, 1.7, 0); holders.implant.position.set(0, -2.7, 0);
world.add(holders.tooth, holders.implant);
const enamel = new THREE.MeshPhysicalMaterial({ color: '#fbf8f1', roughness: .26, clearcoat: 1, clearcoatRoughness: .12, sheen: .4, sheenColor: new THREE.Color('#fff1dc'), envMapIntensity: 1.1 });
function fit(obj, h) {
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const s = h / Math.max(size.x, size.y, size.z); obj.scale.setScalar(s); obj.position.sub(c.multiplyScalar(s));
}
loader.load('assets/tooth.glb', g => { g.scene.traverse(o => { if (o.isMesh) o.material = enamel; }); fit(g.scene, 2.1); holders.tooth.add(g.scene); });
loader.load('assets/implant.glb', g => { g.scene.traverse(o => { if (o.isMesh && o.material) o.material.envMapIntensity = 1.3; }); fit(g.scene, 2.2); holders.implant.add(g.scene); });

/* ================= camera journey (one keyframe per section) ================= */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const K = [
  { p: V(0, 5.6, 9.4),   l: V(0, 3.1, 0),    spin: 0,    sun: [0, -1.2] },   // hero: coil crowns the page
  { p: V(-2.6, 2.4, 7.6), l: V(-2.3, 1.9, 0), spin: .55,  sun: [2.6, .8] },   // intro: text left, tooth right
  { p: V(3.2, .1, 9),    l: V(2.4, -.2, 0),   spin: 1.15, sun: [-3, .4] },    // care: coil left, tiles right
  { p: V(0, 2.6, 11.5),  l: V(0, .9, 0),      spin: 1.7,  sun: [0, .2] },      // blueprint: the whole wrap
  { p: V(-2.7, -2.1, 7), l: V(-2.5, -2.5, 0), spin: 2.35, sun: [2.6, -.3] },  // doctor: text right? (implant right)
  { p: V(-3.1, -3.4, 7.6), l: V(-2.9, -3.2, 0), spin: 2.9, sun: [2.6, .6] },  // fees: text left
  { p: V(0, -6.2, 6.4),  l: V(0, -3.4, 0),    spin: 3.5,  sun: [0, 1.4] },    // first visit: low angle
  { p: V(0, -9.4, 9.5),  l: V(0, -4.2, 0),    spin: 4.1,  sun: [0, 2.2] }     // contact: looking up
];
// doctor text sits on the right, so mirror that frame to keep the implant on the left
K[4] = { p: V(2.7, -2.1, 7), l: V(2.5, -2.5, 0), spin: 2.35, sun: [-2.6, -.3] };

let anchors = [];
const measure = () => { anchors = sections.map(s => s.offsetTop); anchors.push(document.documentElement.scrollHeight - innerHeight); };
measure(); addEventListener('load', measure);

const sm = t => t * t * (3 - 2 * t);
const camP = K[0].p.clone(), camL = K[0].l.clone(), tP = new THREE.Vector3(), tL = new THREE.Vector3();
let spin = 0, sunX = 0, sunY = -1.2, fill = .12, mx = 0, my = 0, smx = 0, smy = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });

function frameAt(y) {
  let i = 0; while (i < K.length - 1 && y >= anchors[i + 1]) i++;
  const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
  const span = Math.max(1, (anchors[i + 1] ?? anchors[i] + 1) - anchors[i]);
  const f = i >= K.length - 1 ? 0 : sm(THREE.MathUtils.clamp(((y - anchors[i]) / span - .12) / .76, 0, 1));
  tP.lerpVectors(a.p, b.p, f); tL.lerpVectors(a.l, b.l, f);
  if (innerWidth / innerHeight < 1) { // portrait: centre the coil and step back
    tP.x *= .15; tL.x *= .15; tP.sub(tL).multiplyScalar(1.75).add(tL); tL.y -= 1.2; tP.y -= 1.2;
  }
  const target = { spin: THREE.MathUtils.lerp(a.spin, b.spin, f), sx: THREE.MathUtils.lerp(a.sun[0], b.sun[0], f), sy: THREE.MathUtils.lerp(a.sun[1], b.sun[1], f), idx: f > .5 ? i + 1 : i };
  return target;
}

let lastIdx = -1;
const clock = new THREE.Timer();
function tick() {
  clock.update(); const dt = Math.min(clock.getDelta(), .05), t = clock.getElapsed();
  const y = lenis ? lenis.scroll : scrollY;
  const tg = frameAt(y);
  const k = reduced ? 1 : 1 - Math.pow(.0015, dt);
  camP.lerp(tP, k); camL.lerp(tL, k);
  spin += (tg.spin - spin) * k; sunX += (tg.sx - sunX) * k; sunY += (tg.sy - sunY) * k;
  smx += (mx - smx) * k * .6; smy += (my - smy) * k * .6;
  camera.position.set(camP.x + smx * .5, camP.y - smy * .35, camP.z);
  camera.lookAt(camL);
  coil.rotation.y = spin + (reduced ? 0 : t * .04);
  sun.position.x = sunX; sun.position.y = sunY;
  sun.scale.setScalar(innerWidth / innerHeight < 1 ? .55 : 1);
  holders.tooth.rotation.y = t * .25 + spin * .4; holders.tooth.position.y = 1.7 + Math.sin(t * .8) * .08;
  holders.implant.rotation.y = -t * .3; holders.implant.position.y = -2.7 + Math.sin(t * .7 + 1) * .08;

  const total = anchors[anchors.length - 1] || 1, prog = THREE.MathUtils.clamp(y / total, 0, 1);
  fill += (.12 + .88 * prog - fill) * k; setFill(fill);
  railB.style.transform = `scaleX(${prog})`;
  const idx = Math.min(tg.idx, sections.length - 1);
  if (idx !== lastIdx) { lastIdx = idx; railN.textContent = String(idx + 1).padStart(2, '0'); railT.textContent = sections[idx].dataset.name; }

  renderer.render(scene, camera);
}
renderer.setAnimationLoop(tick);

let rz;
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth / innerHeight < 1 ? 40 : 32; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  clearTimeout(rz); rz = setTimeout(() => { measure(); ScrollTrigger.refresh(); }, 150);
});
dispatchEvent(new Event('resize'));
window.__seek = y => { scrollTo(0, y); if (lenis) lenis.scrollTo(y, { immediate: true }); };
