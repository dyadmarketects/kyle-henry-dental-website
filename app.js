import * as THREE from './vendor/three-bundle.js';

{
const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => innerWidth <= 760;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!RM && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
const goTo = (sel) => {
  const el = sel === '#top' ? 0 : $(sel);
  if (lenis) lenis.scrollTo(el, { duration: 1.8, easing: t => 1 - Math.pow(1 - t, 4) });
  else (el === 0 ? scrollTo(0, 0) : el.scrollIntoView());
};
$$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTo(a.dataset.go); }));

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
          if (chars) {
            [...part].forEach(ch => { const c = document.createElement('span'); c.className = 'wi'; c.textContent = ch; w.appendChild(c); });
          } else {
            const i = document.createElement('span'); i.className = 'wi'; i.textContent = part; w.appendChild(i);
          }
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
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
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
resize();

// state in screen space: x,y in -1..1, s = height as fraction of viewport
const S = {
  hero: { x: innerWidth <= 760 ? .62 : .66, y: innerWidth <= 760 ? .2 : -.42, s: 0, ry: 0, rx: .2 },
  tooth: { x: .3, y: 0, s: 0, ry: 0, rx: .1 },
  imp: { x: .45, y: 0, s: 0, ry: 0, rx: .15 },
  spin: 0, impSpin: 0,
};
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
    if (isTooth) {
      o.material = new THREE.MeshPhysicalMaterial({ map: m.map || null, color: m.map ? 0xffffff : 0xf7f3ec, roughness: .26, metalness: 0, clearcoat: 1, clearcoatRoughness: .12, sheen: .4, sheenColor: new THREE.Color(0xfff4e0), envMapIntensity: 1.1 });
    } else {
      m.envMapIntensity = 1.4; if (m.transmission) m.transmission = 0;
    }
  });
  return g;
}
const loadGLB = (url) => new Promise(res => loader.load(url, res, undefined, () => res(null)));
const modelsReady = Promise.all([loadGLB('assets/tooth.glb'), loadGLB('assets/implant.glb')]).then(([t, i]) => {
  if (t) holder.tooth.add(prep(t, true));
  if (i) holder.imp.add(prep(i, false));
});

function place(group, st, extraRy, t, bob) {
  const h = viewH(), w = h * camera.aspect;
  const vis = st.s > .002;
  group.visible = vis;
  if (!vis) return;
  group.position.set(st.x * w / 2 + mouse.sx * .15, st.y * h / 2 + Math.sin(t * 1.1 + bob) * .06 + mouse.sy * .1, 0);
  group.scale.setScalar(st.s * h);
  group.rotation.set(st.rx + mouse.sy * -.25, st.ry + extraRy + mouse.sx * .45, Math.sin(t * .7 + bob) * .06);
}
const t0 = performance.now();
function render() {
  const t = (performance.now() - t0) / 1000;
  mouse.sx += (mouse.x - mouse.sx) * .06; mouse.sy += (mouse.y - mouse.sy) * .06;
  const ts = S.hero.s > S.tooth.s ? S.hero : S.tooth;
  place(holder.tooth, ts, (RM ? 0 : t * .35) + S.spin, t, 0);
  place(holder.imp, S.imp, (RM ? 0 : t * .25) + S.impSpin, t, 1.7);
  if (holder.tooth.visible || holder.imp.visible) { canvas.style.visibility = 'visible'; renderer.render(scene, camera); }
  else canvas.style.visibility = 'hidden';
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
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: self => {
    const y = self.scroll();
    gsap.set('.progress', { scaleX: self.progress });
    nav.classList.toggle('solid', y > 60);
    nav.classList.toggle('hide', y > lastY && y > 400);
    lastY = y;
  }
});

/* ---------------- loader + intro ---------------- */
const ldBar = $('.ld-bar i'), ldN = $('.ld-n');
const imgs = $$('img');
let done = 0; const total = imgs.length + 1;
const tick = () => { done++; const p = Math.min(1, done / total); gsap.to(ldBar, { scaleX: p, duration: .4 }); ldN.textContent = Math.round(p * 100) + '%'; };
const imgReady = Promise.all(imgs.map(im => (im.complete ? Promise.resolve() : new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); })).then(tick)));
modelsReady.then(tick);
const ready = Promise.race([Promise.all([imgReady, modelsReady]), new Promise(r => setTimeout(r, 6000))]);

const heroChars = $$('.hero h1 .wi');
gsap.set(heroChars, { yPercent: 115 });
gsap.set('.hero-copy .eyebrow, .hero-copy [data-reveal], .scroll-cue', { autoAlpha: 0, y: 30 });
gsap.set('.zoom-in', { scale: .35, rotate: -14, autoAlpha: 0 });
gsap.set('.zoom .sun', { scale: 0 });
gsap.set('.zoom .rays path', { strokeDasharray: 60, strokeDashoffset: 60 });
gsap.set('.ld-mark b', { yPercent: 110 });
gsap.to('.ld-mark b', { yPercent: 0, duration: 1, ease: 'expo.out', stagger: .12, delay: .1 });

ready.then(() => {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { lenis && lenis.start(); ScrollTrigger.refresh(); } });
  tl.to('.ld-mark b', { yPercent: -110, duration: .7, ease: 'expo.in', stagger: .08 }, .25)
    .to('.ld-bar, .ld-n', { autoAlpha: 0, duration: .3 }, .3)
    .to('#loader', { yPercent: -112, duration: 1.2, ease: 'expo.inOut' }, .8)
    .set('#loader', { display: 'none' })
    .to('.zoom-in', { scale: 1, rotate: 0, autoAlpha: 1, duration: 1.8, ease: 'elastic.out(1,.62)' }, 1.45)
    .to('.zoom .sun', { scale: 1, duration: 1.4 }, 1.6)
    .to('.zoom .rays path', { strokeDashoffset: 0, duration: .9, stagger: .1, ease: 'power3.out' }, 2.0)
    .to(heroChars, { yPercent: 0, duration: 1.2, stagger: .022 }, 1.5)
    .to('.hero-copy .eyebrow, .hero-copy [data-reveal], .scroll-cue', { autoAlpha: 1, y: 0, duration: 1.2, stagger: .12 }, 2.0)
    .to(S.hero, { s: isMobile() ? .15 : .34, duration: 1.8, ease: 'elastic.out(1,.6)' }, 2.1);
  if (!lenis) tl.call(() => document.documentElement.style.overflow = '');
});
if (!lenis) document.documentElement.style.overflow = 'hidden';

/* ---------------- hero portal ---------------- */
const zoom = $('.zoom');
const OX = .5615, OY = .4481, IR = 371 / 2000;
const zoomTarget = () => {
  const pin = $('.hero-pin');
  const hx = zoom.offsetLeft + zoom.offsetWidth * OX, hy = zoom.offsetTop + zoom.offsetHeight * OY;
  const rad = zoom.offsetWidth * IR;
  return { x: pin.clientWidth / 2 - hx, y: pin.clientHeight / 2 - hy, s: Math.hypot(innerWidth, innerHeight) / 2 / rad * 1.12 };
};
if (!RM) {
  const htl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: .8, invalidateOnRefresh: true } });
  htl.to('.hero h1 .l:nth-child(1)', { xPercent: -60, autoAlpha: 0, ease: 'power2.in', duration: .25 }, 0)
     .to('.hero h1 .l:nth-child(2)', { xPercent: 60, autoAlpha: 0, ease: 'power2.in', duration: .25 }, .02)
     .to('.hero h1 .l:nth-child(3)', { xPercent: -40, autoAlpha: 0, ease: 'power2.in', duration: .25 }, .04)
     .to('.hero-copy .eyebrow, .hero-copy .lede, .hero-copy .btns, .scroll-cue', { autoAlpha: 0, y: -40, duration: .15 }, 0)
     .to('.zoom .sun, .zoom .rays, .zoom .dots', { scale: 0, autoAlpha: 0, duration: .2 }, .05)
     .to(zoom, { x: () => zoomTarget().x, y: () => zoomTarget().y, scale: () => zoomTarget().s, ease: 'power3.in', duration: .62 }, .12)
     .to('.zoom .mouth', { autoAlpha: 0, duration: .2, ease: 'none' }, .42)
     .to(S.hero, { x: () => (zoomTarget().x + zoom.offsetLeft + zoom.offsetWidth * OX) / innerWidth * 2 - 1, y: 0, s: 0, ry: Math.PI * 2, duration: .45, ease: 'power2.in' }, .05)
     .from('.inside .eyebrow', { autoAlpha: 0, y: 30, duration: .1 }, .74)
     .from('.inside h2 .wi', { yPercent: 115, stagger: .015, duration: .16, ease: 'power3.out' }, .76)
     .to({}, { duration: .1 });
}

/* ---------------- generic reveals ---------------- */
$$('[data-split]').forEach(el => {
  gsap.from($$('.wi', el), { yPercent: 115, rotate: 3, duration: 1.2, ease: 'expo.out', stagger: .045, scrollTrigger: { trigger: el, start: 'top 85%' } });
});
$$('[data-reveal]').forEach(el => {
  if (el.closest('.hero-copy')) return;
  gsap.from(el, { y: 50, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
});
$$('[data-stagger]').forEach(el => {
  gsap.from(el.children, { y: 60, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: el, start: 'top 85%' } });
});
$$('[data-pop]').forEach(el => {
  gsap.from(el, { scale: 0, duration: 1.6, ease: 'elastic.out(1,.55)', scrollTrigger: { trigger: el, start: 'top 85%' } });
});
$$('section .rays').forEach(el => {
  gsap.fromTo($$('path', el), { strokeDasharray: 60, strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 80%' } });
});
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

/* ---------------- 3D zones ---------------- */
function zone(trigger, target, which = 'tooth', start = 'top 55%', end = 'bottom 45%') {
  const on = () => gsap.to(S[which], { ...target(), duration: 1.4, ease: 'expo.out', overwrite: 'auto' });
  const off = () => gsap.to(S[which], { s: 0, duration: .8, ease: 'expo.inOut', overwrite: 'auto' });
  ScrollTrigger.create({ trigger, start, end, onEnter: on, onEnterBack: on, onLeave: off, onLeaveBack: off, invalidateOnRefresh: true });
}
zone('.bp', () => isMobile() ? { x: .45, y: .05, s: 0, rx: .15 } : { x: .6, y: .05, s: .46, rx: .15 }, 'tooth', 'top 40%', 'bottom 60%');
zone('.implants', () => isMobile() ? { x: 0, y: -.62, s: .4, rx: .2 } : { x: .5, y: 0, s: .72, rx: .25 }, 'imp', 'top 45%', 'bottom 55%');
zone('.cta', () => isMobile() ? { x: .55, y: .45, s: .2, rx: .2 } : { x: -.08, y: .3, s: .26, rx: .2 }, 'tooth', 'top 50%', 'bottom 30%');

const mm = gsap.matchMedia();

/* ---------------- blueprint steps ---------------- */
const steps = $$('.step'), arts = $$('.bp-art'), rail = $$('.bp-rail span');
mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.set(steps, { autoAlpha: 0, y: 60 }); gsap.set(arts, { autoAlpha: 0, scale: .5, rotate: -20, x: 120 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.bp', start: 'top top', end: 'bottom bottom', scrub: .8,
    onUpdate: self => { const i = Math.min(2, Math.floor(self.progress * 3)); rail.forEach((r, k) => r.classList.toggle('on', k === i)); S.spin = self.progress * Math.PI * 4; } } });
  tl.from('.bp-big', { xPercent: 30, duration: 3, ease: 'none' }, 0);
  steps.forEach((s, i) => {
    const at = i;
    tl.to(s, { autoAlpha: 1, y: 0, duration: .3, ease: 'power3.out' }, at + .05)
      .to(arts[i], { autoAlpha: 1, scale: 1, rotate: 0, x: 0, duration: .35, ease: 'back.out(1.6)' }, at + .05);
    if (i < 2) tl.to(s, { autoAlpha: 0, y: -60, duration: .25, ease: 'power3.in' }, at + .78)
                 .to(arts[i], { autoAlpha: 0, scale: .6, rotate: 18, x: -120, duration: .25, ease: 'power3.in' }, at + .78);
  });
  tl.from('.bp-stage .ring.r', { scale: .4, duration: 3, ease: 'none' }, 0);
  return () => { gsap.set([steps, arts], { clearProps: 'all' }); S.spin = 0; };
});

/* ---------------- card fan ---------------- */
const cards = $$('.card');
mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
  const n = cards.length, mid = (n - 1) / 2;
  const fan = (i) => { const o = i - mid; const spread = Math.min(innerWidth * .86, 1500) / n; return { x: o * spread, y: Math.abs(o) ** 2 * 14 + 10, rotate: o * 4.5, rotationY: -o * 9, z: -Math.abs(o) * 40, scale: 1 }; };
  cards.forEach((c, i) => gsap.set(c, { x: 0, y: 140 + i * 4, rotate: (i - mid) * 3, rotationY: 0, z: 0, scale: .86, zIndex: n - Math.abs(Math.round(i - mid)) }));
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.care', start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true } });
  tl.from(cards, { y: () => innerHeight, rotate: () => gsap.utils.random(-30, 30), duration: .35, stagger: .03, ease: 'power3.out' }, 0);
  cards.forEach((c, i) => tl.to(c, { ...fan(i), x: () => fan(i).x, duration: .5, ease: 'power3.inOut' }, .42));
  tl.to({}, { duration: .2 });
  cards.forEach(c => {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); gsap.to(c, { rotationX: -(e.clientY - r.top - r.height / 2) / r.height * 14, duration: .5, overwrite: 'auto' }); });
    c.addEventListener('pointerleave', () => gsap.to(c, { rotationX: 0, duration: .8, ease: 'elastic.out(1,.5)' }));
  });
  return () => gsap.set(cards, { clearProps: 'all' });
});

/* ---------------- implants ---------------- */
mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.timeline({ scrollTrigger: { trigger: '.implants', start: 'top top', end: 'bottom bottom', scrub: 1, onUpdate: s => { S.impSpin = s.progress * Math.PI * 2.5; } } })
    .from('.imp-word', { xPercent: 40, duration: 1, ease: 'none' }, 0)
    .from('.imp-disc', { scale: .3, duration: .5, ease: 'power2.out' }, 0);
});

/* ---------------- doctor tear ---------------- */
gsap.timeline({ scrollTrigger: { trigger: '.frame', start: 'top 80%', end: 'top 25%', scrub: 1 } })
  .fromTo('.frame .tear', { scale: .12, rotate: -25 }, { scale: 1, rotate: 0, ease: 'power3.out' })
  .fromTo('.frame .photo', { scale: 1.4 }, { scale: 1, ease: 'power3.out' }, 0);
$$('[data-words]').forEach(el => {
  gsap.to($$('.qw', el), { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
});

/* ---------------- marquee ---------------- */
const track = $('.mq-track');
let mqX = 0, vel = 0;
gsap.ticker.add((t, dt) => {
  const half = track.scrollWidth / 2;
  const v = lenis ? lenis.velocity : 0;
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

addEventListener('resize', () => { resize(); });
addEventListener('load', () => ScrollTrigger.refresh());
}
