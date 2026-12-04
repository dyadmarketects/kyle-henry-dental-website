/* KHDW · Bold Motion · one small WebGL renderer that hops between two hosts:
   the Wellness Blueprint tooth and the surgical-room implant. Canvas is sized to its host only. */
import * as THREE from './vendor/three-bundle.js';

const KH = window.__KH || (window.__KH = { bp: { p: 0, step: 0 }, pano: { p: 0 } });
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMob = () => innerWidth < 761;
const hosts = [...document.querySelectorAll('[data-gl]')];
let R = null;

function init() {
  if (R) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMob(), powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMob() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  // if the GPU drops the context (common on laptops after a long scroll), throw this renderer away and build a fresh one
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    hosts.forEach(h => h.classList.remove('gl-live'));
    canvas.remove(); R = null;
    setTimeout(() => { try { init(); } catch (err) {} }, 400);
  }, { once: true });
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xfff1dc, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.PointLight(0xffc94a, 34, 20); rim.position.set(-3, 1, 2); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const groups = { tooth: new THREE.Group(), implant: new THREE.Group() };
  scene.add(groups.tooth, groups.implant);
  const loader = new THREE.GLTFLoader();
  loader.setMeshoptDecoder(THREE.MeshoptDecoder);
  const prep = (gltf, isTooth) => {
    const obj = gltf.scene;
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    obj.position.sub(c);
    const g = new THREE.Group(); g.add(obj); g.scale.setScalar(1 / size.y);
    obj.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      if (isTooth) o.material = new THREE.MeshPhysicalMaterial({ map: m.map || null, color: m.map ? 0xffffff : 0xf7f3ec, roughness: .24, metalness: 0, clearcoat: 1, clearcoatRoughness: .1, sheen: .4, sheenColor: new THREE.Color(0xfff4e0), envMapIntensity: 1.15 });
      else { m.envMapIntensity = 1.4; if (m.transmission) m.transmission = 0; }
    });
    return g;
  };
  const load = (url, isTooth, grp) => loader.load(url, g => { grp.add(prep(g, isTooth)); }, undefined, () => {});
  load('assets/tooth.glb', true, groups.tooth);
  load('assets/implant.glb', false, groups.implant);

  const setRim = () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--hi').trim();
    try { rim.color.set(v || '#ffc94a'); } catch (e) {}
  };
  setRim();

  /* ---- the swirl: a fine ribbon of light that winds around the tooth as you scroll the Blueprint ---- */
  const swirl = new THREE.Group(); scene.add(swirl);
  const TURNS = 2.6, SEG = isMob() ? 420 : 900;
  const mkCurve = (phase, rr) => {
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const u = i / 240, a = u * TURNS * Math.PI * 2 + phase;
      const r = rr * (0.86 + 0.14 * Math.sin(u * Math.PI)) + 0.05 * Math.sin(u * Math.PI * 5 + phase);
      pts.push(new THREE.Vector3(Math.cos(a) * r, -0.74 + 1.5 * u + 0.05 * Math.sin(a * 2), Math.sin(a) * r));
    }
    return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  };
  const curveA = mkCurve(0, .62), curveB = mkCurve(Math.PI, .7);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, toneMapped: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x9af0d3, transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const faintMat = new THREE.MeshBasicMaterial({ color: 0x9af0d3, transparent: true, opacity: .55, toneMapped: false });
  const strands = [
    { geo: new THREE.TubeGeometry(curveA, SEG, .0065, 8, false), mat: coreMat, lag: 0 },
    { geo: new THREE.TubeGeometry(curveA, SEG, .022, 10, false), mat: glowMat, lag: 0 },
    { geo: new THREE.TubeGeometry(curveB, SEG, .0035, 6, false), mat: faintMat, lag: .12 }
  ].map(s => { const m = new THREE.Mesh(s.geo, s.mat); m.frustumCulled = false; swirl.add(m); s.mesh = m; s.per = s.geo.parameters.radialSegments * 6; return s; });
  const head = new THREE.Mesh(new THREE.SphereGeometry(.026, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9af0d3, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  swirl.add(head, halo);
  const tmpV = new THREE.Vector3();
  const setSwirl = (f) => {
    strands.forEach(s => {
      const k = Math.max(0, Math.min(1, (f - s.lag) / (1 - s.lag)));
      s.mesh.geometry.setDrawRange(0, Math.floor(SEG * k) * s.per);
      s.mesh.visible = k > 0.002;
    });
    const k = Math.max(0.0001, Math.min(1, f));
    curveA.getPointAt(k, tmpV); head.position.copy(tmpV); halo.position.copy(tmpV);
    head.visible = halo.visible = f > .005 && f < .995;
  };
  // bold look: white floss core with a red glow and a thin red under-strand (reads on the yellow Blueprint)
  const setSwirlColor = () => { glowMat.color.set('#E01A2B'); faintMat.color.set('#B90F1F'); halo.material.color.set('#FF5A4A'); };
  setSwirlColor();

  R = { renderer, canvas, scene, camera, groups, swirl, setSwirl, swF: 0, host: null, w: 0, h: 0 };
}

const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { init(); } }, { rootMargin: '120% 120% 120% 120%' });
hosts.forEach(h => io.observe(h));

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });

const st = { rx: .12, rz: 0, s: 1 };
const TILT = [[.12, 0, 1], [.42, .16, 1.02], [-.1, -.12, 1.12]];
const t0 = performance.now();
let last = t0;

function visible(el) {
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return null;
  if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null;
  return r;
}

function frame() {
  requestAnimationFrame(frame);
  if (!R) return;
  const now = performance.now(), t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
  // choose the visible host (tooth wins if both)
  let host = null, rect = null;
  for (const h of hosts) { const r = visible(h); if (r) { host = h; rect = r; if (h.dataset.gl === 'tooth') break; } }
  if (!host) { R.canvas.style.visibility = 'hidden'; return; }
  if (R.host !== host) { host.appendChild(R.canvas); R.host = host; R.w = 0; }
  R.canvas.style.visibility = 'visible';
  const w = Math.round(host.clientWidth), h = Math.round(host.clientHeight);
  if (w !== R.w || h !== R.h) { R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); R.w = w; R.h = h; }
  mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
  const viewH = 2 * R.camera.position.z * Math.tan(THREE.MathUtils.degToRad(R.camera.fov / 2));
  const which = host.dataset.gl;
  const { tooth, implant } = R.groups;
  tooth.visible = which === 'tooth'; implant.visible = which === 'implant'; R.swirl.visible = which === 'tooth';
  if (which === 'tooth') {
    const step = KH.bp.step || 0, p = KH.bp.p || 0, k = Math.min(1, dt * 3);
    st.rx += (TILT[step][0] - st.rx) * k; st.rz += (TILT[step][1] - st.rz) * k; st.s += (TILT[step][2] - st.s) * k;
    tooth.scale.setScalar(viewH * .5 * st.s);
    tooth.position.set(mouse.sx * .1, Math.sin(t * 1.1) * .06 + .02, 0);
    tooth.rotation.set(st.rx - mouse.sy * .18, (RM ? 0 : t * .25) + p * Math.PI * 1.6 + mouse.sx * .35, st.rz + Math.sin(t * .7) * .04);
    // swirl rides with the tooth, draws on with scroll and keeps winding slowly
    R.swF += (Math.min(1, p * 1.12) - R.swF) * Math.min(1, dt * 6);
    R.setSwirl(RM ? Math.min(1, p * 1.12) : R.swF);
    R.swirl.position.copy(tooth.position); R.swirl.scale.copy(tooth.scale);
    R.swirl.rotation.set(.32 - mouse.sy * .12, (RM ? 0 : -t * .35) - p * Math.PI * 2.2, -.2);
  } else {
    const p = KH.pano.p || 0;
    implant.scale.setScalar(viewH * .7);
    implant.position.set(0, Math.sin(t * 1.3 + 1) * .08, 0);
    implant.rotation.set(.28 + mouse.sy * -.15, (RM ? 0 : t * .4) + p * Math.PI * 3, .18 + Math.sin(t * .6) * .08);
  }
  R.renderer.render(R.scene, R.camera);
  const ready = which === 'tooth' ? tooth.children.length > 0 : implant.children.length > 0;
  host.classList.toggle('gl-live', ready);
}
requestAnimationFrame(frame);
