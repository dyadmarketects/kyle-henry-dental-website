/* KHDW · "Bold Motion" · blend motion x live-site bold red look */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const isMob = () => window.innerWidth < 761;
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const sm = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const KH = window.__KH = { bp: { p: 0, step: 0 }, pano: { p: 0 } };
  if (reduced) doc.classList.add('rm');

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (hasGsap) { gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); }
  if (!reduced && window.Lenis && hasGsap) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  window.__lenis = lenis;
  window.__seek = y => {
    window.scrollTo(0, y);
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    if (hasGsap) ScrollTrigger.update();
  };
  const scrollToEl = (el) => {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };

  /* ---------------- nav ---------------- */
  const nav = $('#nav');
  const layers = $$('main > section, .foot');
  let navBg = '';
  function navTheme() {
    const y = (nav.offsetHeight || 70) / 2;
    let dark = false;
    for (let i = layers.length - 1; i >= 0; i--) {
      const r = layers[i].getBoundingClientRect();
      if (r.top <= y && r.bottom >= y) {
        dark = layers[i].getAttribute('data-nav') === 'dark';
        const bg = getComputedStyle(layers[i]).backgroundColor;
        if (bg && bg !== navBg && bg !== 'rgba(0, 0, 0, 0)') { navBg = bg; nav.style.setProperty('--navbg', bg); }
        break;
      }
    }
    nav.classList.toggle('on-dark', dark);
    nav.classList.toggle('is-solid', (lenis ? lenis.scroll : window.scrollY) > 30);
  }
  if (lenis) lenis.on('scroll', navTheme); else window.addEventListener('scroll', navTheme, { passive: true });
  window.addEventListener('resize', navTheme);
  navTheme();

  const dd = $('[data-dd]'), ddBtn = $('.dd__btn', dd);
  let ddTimer;
  const setDD = (on) => { dd.classList.toggle('open', on); ddBtn.setAttribute('aria-expanded', on); };
  ddBtn.addEventListener('click', e => { e.stopPropagation(); setDD(!dd.classList.contains('open')); });
  dd.addEventListener('mouseenter', () => { if (window.matchMedia('(hover:hover)').matches) { clearTimeout(ddTimer); setDD(true); } });
  dd.addEventListener('mouseleave', () => { if (window.matchMedia('(hover:hover)').matches) ddTimer = setTimeout(() => setDD(false), 220); });
  document.addEventListener('click', e => { if (!dd.contains(e.target)) setDD(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setDD(false); setMenu(false); } });

  const burger = $('.burger'), mnav = $('#mnav');
  function setMenu(on) {
    document.body.classList.toggle('menu-open', on);
    burger.setAttribute('aria-expanded', on);
    burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    mnav.setAttribute('aria-hidden', !on);
    if (lenis) on ? lenis.stop() : lenis.start();
  }
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    setMenu(false); setDD(false);
    scrollToEl(t);
  }));

  /* ---------------- accordions / fees / carousel / form ---------------- */
  let refreshT;
  const lateRefresh = () => { if (!hasGsap) return; clearTimeout(refreshT); refreshT = setTimeout(() => ScrollTrigger.refresh(), 600); };
  $$('.acc__btn').forEach(b => b.addEventListener('click', () => {
    const item = b.closest('.acc__item');
    const on = !item.classList.contains('open');
    item.classList.toggle('open', on); b.setAttribute('aria-expanded', on); lateRefresh();
  }));
  $$('.acc__morebtn').forEach(b => b.addEventListener('click', () => { b.closest('.acc').classList.add('show-all'); b.setAttribute('aria-expanded', true); lateRefresh(); }));
  $$('.fee__row').forEach(b => b.addEventListener('click', () => {
    const f = b.closest('.fee'); const on = !f.classList.contains('open');
    f.classList.toggle('open', on); b.setAttribute('aria-expanded', on); lateRefresh();
  }));
  const swPaths = $$('.bp__swirl path').map(p => ({ el: p, u0: +p.dataset.u0, u1: +p.dataset.u1 }));
  if (swPaths.length) gsap.ticker.add(() => {
    const host = $('.bp__tooth'); if (host && host.classList.contains('gl-live')) return;
    const f = Math.min(1, ((window.__KH && __KH.bp.p) || 0) * 1.12);
    swPaths.forEach(s => { const k = Math.max(0, Math.min(1, (f - s.u0) / Math.max(1e-4, s.u1 - s.u0))); s.el.style.strokeDashoffset = (1 - k).toFixed(4); });
  });
  /* ---- auto-scrolling carousels: slow constant drift, arrows nudge one card, pause on hover/touch/focus ---- */
  $$('[data-car]').forEach(car => {
    const track = $('.car__track', car);
    const items = [...track.children];
    items.forEach(el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('a,button').forEach(a => a.tabIndex = -1); if (c.tabIndex !== undefined && c.matches('a')) c.tabIndex = -1; track.appendChild(c); });
    const gap = () => parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 20;
    const loopW = () => items[items.length - 1].offsetLeft + items[items.length - 1].offsetWidth + gap() - items[0].offsetLeft;
    const step = () => items[0].getBoundingClientRect().width + gap();
    const SPEED = innerWidth < 761 ? 22 : 30;   // px per second, calm
    let paused = 0, hover = false, inView = false, nudge = null, last = performance.now(), pos = 0;
    const wrap = () => { const L = loopW(); if (pos >= L) pos -= L; if (pos < 0) pos += L; };
    const hold = (ms = 2200) => { paused = performance.now() + ms; };
    car.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    car.addEventListener('pointerleave', () => { hover = false; });
    track.addEventListener('pointerdown', () => hold(3000));
    track.addEventListener('focusin', () => hold(6000));
    track.addEventListener('scroll', () => { if (!nudge && Math.abs(track.scrollLeft - pos) > 2) { pos = track.scrollLeft; hold(2500); } }, { passive: true });
    $$('.car__btn', car).forEach(b => b.addEventListener('click', () => {
      hold(2600);
      const from = pos, to = pos + step() * +b.dataset.dir, t0 = performance.now(), d = 650;
      nudge = { from, to, t0, d };
    }));
    new IntersectionObserver(es => { inView = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(car);
    const tick = now => {
      requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!inView) return;
      if (nudge) {
        const k = Math.min(1, (now - nudge.t0) / nudge.d), e = 1 - Math.pow(1 - k, 3);
        pos = nudge.from + (nudge.to - nudge.from) * e;
        if (k >= 1) nudge = null;
      } else if (!reduced && !hover && now > paused) {
        pos += SPEED * dt;
      } else return;
      wrap(); track.scrollLeft = pos;
    };
    requestAnimationFrame(tick);
  });
  const form = $('#form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const msg = $('.form__msg', form); msg.hidden = false;
    if (hasGsap && !reduced) gsap.from(msg, { y: 10, opacity: 0, duration: .6, ease: 'expo.out' });
  });

  /* ---------------- text splits ---------------- */
  const belief = $('.belief');
  belief.innerHTML = belief.textContent.trim().split(/\s+/).map(w => `<span class="bw">${w}</span>`).join(' ');
  const words = $$('.bw', belief);
  // the washout line stays ONE editable string in the HTML; we only wrap its words here
  const line = $('.light__line');
  const lineText = line.textContent.trim().replace(/\s+/g, ' ');
  line.setAttribute('aria-label', lineText);
  line.innerHTML = Array.from(line.childNodes).map(n => n.textContent.trim().split(/\s+/).filter(Boolean)
    .map(w => `<span class="lw${n.nodeType === 1 ? ' lw--em' : ''}" aria-hidden="true">${w}</span>`).join(' ')).filter(Boolean).join(' ');
  const lineWords = $$('.lw', line);
  const ask = $('.light__ask'); const askText = ask.textContent.trim().replace(/\s+/g, ' '); ask.setAttribute('aria-label', askText);
  ask.innerHTML = Array.from(ask.childNodes).map(n => n.textContent.trim().split(/\s+/).filter(Boolean)
    .map(w => `<span class="aw${n.nodeType === 1 ? ' aw--em' : ''}" aria-hidden="true">${w}</span>`).join(' ')).filter(Boolean).join(' ');
  const askWords = $$('.aw', ask);

  /* ---------------- torn circle for the blueprint disc ---------------- */
  (function tearCircle(el, jag = 2.2, n = 96) {
    if (!el) return; const pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = 49.5 - Math.random() * jag; pts.push(`${(50 + rr * Math.cos(a)).toFixed(2)}% ${(50 + rr * Math.sin(a)).toFixed(2)}%`); }
    el.style.clipPath = `polygon(${pts.join(',')})`;
  })($('.bp__disc'));

  /* ---------------- scene geometry (inside the torn hole) ---------------- */
  const stage = $('.inside');
  const svgF = $('.scene__svg--far'), svgN = $('.scene__svg--near');
  const walker = $('.walker--scene'), rocks = $('.scene__rocks'), stones = $('.scene__stones'), mountain = $('.scene__mountain');
  const G = { W: 0, H: 0, P: null };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const bez = (t, P) => { const u = 1 - t; return [u*u*u*P[0][0] + 3*u*u*t*P[1][0] + 3*u*t*t*P[2][0] + t*t*t*P[3][0], u*u*u*P[0][1] + 3*u*u*t*P[1][1] + 3*u*t*t*P[2][1] + t*t*t*P[3][1]]; };
  function yAt(x) { const P = G.P; let a = 0, b = 1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (bez(m, P)[0] < x) a = m; else b = m; } return bez((a + b) / 2, P)[1]; }
  const torn = (fn, x0, x1, step, jit, close) => {
    let d = ''; seed = Math.floor(x0 * 7 + 991 + step * 13);
    for (let x = x0; x <= x1 + step; x += step * (0.6 + rnd() * 0.8)) { const y = fn(x) + (rnd() - 0.5) * jit; d += (d ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); }
    return d + close;
  };
  const setD = (sel, root, d) => $$(sel, root).forEach(p => p.setAttribute('d', d));
  function buildScene() {
    const W = stage.clientWidth, H = stage.clientHeight, mob = W < 761;
    G.W = W; G.H = H; G.mob = mob;
    svgF.setAttribute('viewBox', `0 0 ${W} ${H}`); svgN.setAttribute('viewBox', `0 0 ${W} ${H}`);
    G.P = mob ? [[-0.12 * W, 0.60 * H], [0.22 * W, 0.725 * H], [0.74 * W, 0.725 * H], [1.12 * W, 0.56 * H]]
              : [[-0.06 * W, 0.56 * H], [0.28 * W, 0.885 * H], [0.70 * W, 0.885 * H], [1.06 * W, 0.47 * H]];
    const close = ` L${W + 80},${H + 20} L-80,${H + 20} Z`;
    const hd = torn(x => yAt(x), -80, W + 80, mob ? 6 : 9, 3.2, close);
    setD('.hill', svgN, hd);
    $('.hill-core', svgN).setAttribute('d', torn(x => yAt(x) - 5, -80, W + 80, mob ? 5 : 7, 4.5, close));
    const ridge = x => {
      const u = Math.min(1.05, Math.max(0, x / W)); const base = mob ? 0.57 : 0.62, crest = mob ? 0.495 : 0.525; let y;
      if (u < 0.64) y = base - (base - crest) * Math.pow(u / 0.64, 1.6); else y = crest + (base + 0.06 - crest) * Math.min(1, (u - 0.64) / 0.16);
      return (y + Math.sin(u * 40) * 0.004 + Math.sin(u * 93) * 0.0025) * H;
    };
    const rclose = ` L${W + 60},${H} L-60,${H} Z`;
    setD('.ridge', svgF, torn(ridge, -60, W + 60, 8, 2.2, rclose));
    $('.ridge-core', svgF).setAttribute('d', torn(x => ridge(x) - 3.5, -60, W + 60, 7, 3, rclose));
    const mx0 = (mob ? 0.60 : 0.56) * W, mx1 = (mob ? 1.06 : 0.86) * W, top = (mob ? 0.565 : 0.585) * H, bottom = (mob ? 0.70 : 0.74) * H;
    const sl = (mx1 - mx0) * 0.16;
    const mesa = x => { if (x < mx0 + sl) return bottom - (bottom - top) * Math.pow(Math.max(0, (x - mx0) / sl), 0.7); if (x > mx1 - sl) return bottom - (bottom - top) * Math.pow(Math.max(0, (mx1 - x) / sl), 0.7); return top + Math.sin(x * 0.05) * 1.2; };
    const mclose = ` L${mx1},${H} L${mx0},${H} Z`;
    setD('.mesa', svgN, torn(mesa, mx0, mx1, 6, 2, mclose));
    $('.mesa-core', svgN).setAttribute('d', torn(x => mesa(x) - 3.5, mx0, mx1, 5, 2.6, mclose));
    let bands = '';
    [0.05, 0.1, 0.135].forEach((f, bi) => {
      const yb = top + f * H, th = [7, 4, 3][bi]; const k = Math.pow((bottom - yb) / (bottom - top), 1 / 0.7);
      const xa = mx0 + sl * k + 2, xb = mx1 - sl * k - 2; if (xb - xa < 20) return;
      const up = torn(() => yb, xa, xb, 9, 2.4, ''); let lo = ''; seed = Math.floor(yb * 3);
      for (let x = xb; x >= xa; x -= 9) lo += ' L' + x.toFixed(1) + ',' + (yb + th + (rnd() - .5) * 2.4).toFixed(1);
      bands += up + lo + ' Z ';
    });
    $('.mesa-band', svgN).setAttribute('d', bands);
    if (!hasGsap) return;
    const mxc = (mob ? 0.2 : 0.215) * W; const mwReal = mountain.offsetWidth, mhReal = mwReal * 500 / 760;
    let yMax = 0; for (let k = 0; k <= 10; k++) yMax = Math.max(yMax, yAt(mxc - mwReal * 0.42 + mwReal * 0.84 * k / 10));
    gsap.set(mountain, { x: mxc - mwReal / 2, y: yMax - mhReal + 4 });
    const rx = (mob ? 0.08 : 0.075) * W; const rw = rocks.offsetWidth, rh = rw * 294 / 560, sw = stones.offsetWidth, sh = sw * 665 / 417;
    gsap.set(rocks, { x: rx - rw / 2, y: yAt(rx) - rh * 0.72 });
    const sx = W - sw * 0.62; gsap.set(stones, { x: sx - sw / 2, y: yAt(sx) - sh * 0.9 });
    placeWalker(G.p || 0);
  }
  function placeWalker(p) {
    G.p = p; if (!G.P || !hasGsap) return;
    const W = G.W, wh = walker.offsetHeight, ww = wh * 338 / 461;
    const x = 0.035 * W + p * 1.06 * W, y = yAt(x);
    const slope = (yAt(x + 6) - yAt(x - 6)) / 12;
    const lift = Math.abs(Math.sin(p * Math.PI * (G.mob ? 12 : 18))) * (G.mob ? 5 : 8);
    gsap.set(walker, { x: x - ww / 2, y: y - wh + wh * 0.035 - lift, rotation: Math.atan(slope) * 180 / Math.PI * 0.55 });
  }

  /* ---------------- blueprint step state ---------------- */
  const bpSteps = $$('.bp__steps li'), bpCaps = $$('.bp__cap'), bpNum = $('.bp__num');
  let bpCur = -1;
  function setStep(i) {
    if (i === bpCur) return; bpCur = i; KH.bp.step = i;
    [bpSteps, bpCaps].forEach(list => list.forEach((el, k) => el.classList.toggle('on', k === i)));
    bpNum.textContent = '0' + (i + 1);
  }
  setStep(0);

  if (!hasGsap) {
    $$('[data-reveal]').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
    words.forEach(w => w.style.opacity = 1);
    return;
  }

  buildScene();
  ScrollTrigger.addEventListener('refreshInit', buildScene);
  const mm = gsap.matchMedia();
  const vh = () => window.innerHeight;
  const vw = () => window.innerWidth;

  /* ================= DOVES ================= */
  // dove flights are tweens inside scrubbed timelines; scaleX < 0 = flying left
  function doveFlight(tl, el, at, dur, from, to, fade = [.18, .25]) {
    gsap.set(el, { xPercent: -50, yPercent: -50 });
    tl.fromTo(el, { x: from.x, y: from.y, scaleX: from.s * (to.x() < from.x() ? -1 : 1), scaleY: from.s, rotation: from.r || 0 },
      { x: to.x, y: to.y, scaleX: () => to.s * (to.x() < from.x() ? -1 : 1), scaleY: to.s, rotation: to.r || 0, duration: dur, ease: to.ease || 'power1.in', immediateRender: false }, at)
      .fromTo(el, { opacity: 0 }, { opacity: 1, duration: dur * fade[0], ease: 'none', immediateRender: false }, at)
      .to(el, { opacity: 0, duration: dur * fade[1], ease: 'none' }, at + dur * (1 - fade[1]));
  }
  const fx = v => () => v * vw(), fy = v => () => v * vh();

  /* ================= 1 · PORTAL ================= */
  const pin = $('.portal__pin'), zoom = $('.portal__zoom');
  const OX = .5615, OY = .4481, IR = 371 / 2000;
  const zoomTarget = (z, host) => {
    const hx = z.offsetLeft + z.offsetWidth * OX, hy = z.offsetTop + z.offsetHeight * OY;
    return { x: host.clientWidth / 2 - hx, y: host.clientHeight / 2 - hy, s: Math.hypot(host.clientWidth, host.clientHeight) / 2 / (z.offsetWidth * IR) * 1.16, hx, hy };
  };
  // intro
  const heroIntro = () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo('.portal__zoom .zoom-in', { scale: .4, rotation: -14, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: reduced ? .01 : 1.8, ease: 'elastic.out(1,.62)' }, 0)
      .from('.portal .zoom__sun', { scale: 0, duration: 1.2 }, .3)
      .from('.portal .hero__title .w', { yPercent: 115, duration: 1.3, stagger: .08 }, .15)
      .from('.portal [data-hero-in]', { y: 24, opacity: 0, duration: 1.1, stagger: .1 }, .45)
      .fromTo('.scrib--hero path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, .95)
      .from('.note--hero', { opacity: 0, scale: .6, rotation: -14, duration: .9, ease: 'back.out(2)' }, 1.3);
  };
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(heroIntro);

  const portalLen = () => Math.round(vh() * (isMob() ? 2.7 : 3.4));
  const pdoves = $$('.flock--portal .dove');
  const ptl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
    trigger: '.portal', start: 'top top', end: () => '+=' + portalLen(), pin: true, scrub: .7, invalidateOnRefresh: true,
    onUpdate: self => {
      const p = self.progress;
      const wp = clamp01((p - 0.42) / 0.56);
      placeWalker(wp);
      const bw = clamp01((p - 0.4) / 0.3) * words.length;
      for (let i = 0; i < words.length; i++) words[i].style.opacity = (0.28 + 0.72 * clamp01(bw - i)).toFixed(3);
      gsap.set('.cloud--a', { x: p * 120 }); gsap.set('.cloud--b', { x: -p * 80 });
    }
  } });
  ptl.to('.portal__copyin', { y: -90, autoAlpha: 0, duration: .12, ease: 'power2.in' }, .01)
     .to('.portal .hero__tag, .portal .hero__scroll', { autoAlpha: 0, duration: .05 }, 0)
     .to(zoom, reduced ? { autoAlpha: 0, duration: .25 } : { x: () => zoomTarget(zoom, pin).x, y: () => zoomTarget(zoom, pin).y, scale: () => zoomTarget(zoom, pin).s, ease: 'power3.in', duration: .3 }, .05)
     .to('.portal .mouth', { autoAlpha: 0, duration: .07 }, .2)
     .to('.portal__grain', { autoAlpha: 0, duration: .12 }, .2)
     .set(zoom, { autoAlpha: 0 }, .36)
     .fromTo('.inside', { scale: 1.35 }, { scale: 1, duration: .34, ease: 'power2.out' }, .06)
     .fromTo('.inside .lyr--ridge', { y: 60 }, { y: 0, duration: .3, ease: 'power2.out' }, .1)
     .fromTo('.inside .lyr--mesa', { y: 110 }, { y: 0, duration: .3, ease: 'power2.out' }, .1)
     .fromTo('.inside .lyr--hill', { y: 170 }, { y: 0, duration: .3, ease: 'power2.out' }, .1)
     .fromTo('.scene__text', { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .14, ease: 'power2.out' }, .3)
     .fromTo(['.scene__rocks', '.scene__stones', '.pillars'], { autoAlpha: 0 }, { autoAlpha: 1, duration: .1 }, .4)
     .fromTo('.walker--scene', { autoAlpha: 0 }, { autoAlpha: 1, duration: .05 }, .4)
     .fromTo('.scene__svg--far', { x: 0 }, { x: -30, duration: .6 }, .4)
     .to({}, { duration: .02 }, .98);
  // doves burst out of the hole toward the camera, then two glide across the sky
  if (!reduced) {
    const cx = fx(.5), cy = fy(.5);
    const out = [[-.62, -.42, 2.6], [-.3, -.62, 2.1], [.12, -.66, 2.4], [.66, -.36, 2.8], [.58, .1, 2.2]];
    pdoves.forEach((d, i) => doveFlight(ptl, d, .17 + i * .012, .2, { x: cx, y: cy, s: .12 }, { x: fx(.5 + out[i][0]), y: fy(.5 + out[i][1]), s: out[i][2], ease: 'power2.in' }, [.2, .3]));
    doveFlight(ptl, pdoves[1], .5, .46, { x: fx(-.08), y: fy(.2), s: .5 }, { x: fx(1.1), y: fy(.12), s: .62, ease: 'none' }, [.08, .08]);
    doveFlight(ptl, pdoves[3], .56, .42, { x: fx(-.1), y: fy(.27), s: .38 }, { x: fx(1.08), y: fy(.17), s: .46, ease: 'none' }, [.08, .08]);
  }

  /* ================= 2 · CARE PANORAMA ================= */
  const pano = $('.pano'), ppin = $('.pano__pin'), ptrk = $('.pano__track'), pintro = $('.pano__intro');
  const landF = $('.pano__land--far'), landN = $('.pano__land--near'), pwalker = $('.walker--pano');
  const rooms = $$('.room'), pdots = $$('.pano__dots li');
  let panoST = null, curRoom = -1;
  const PL = { TW: 0, H: 0 };
  const landY = x => PL.H * (0.845 + 0.028 * Math.sin(x / PL.W * Math.PI * 1.25 + .5) + 0.012 * Math.sin(x / PL.W * 4.3 + 1.2));
  const farY = x => PL.H * (0.7 + 0.05 * Math.sin(x / PL.W * Math.PI * .9 + 2.1) + 0.02 * Math.sin(x / PL.W * 3.1));
  const trackW = () => { const e = $('.pano__end'); return e.offsetLeft + e.offsetWidth; };
  function buildLand() {
    PL.TW = trackW(); PL.H = ppin.clientHeight; PL.W = vw();
    const TW = PL.TW + PL.W, H = PL.H;
    [landF, landN].forEach(s => { s.setAttribute('width', TW); s.setAttribute('viewBox', `0 0 ${TW} ${H}`); s.style.width = TW + 'px'; });
    const close = ` L${TW + 40},${H + 20} L-40,${H + 20} Z`;
    setD('.pl-far', landF, torn(farY, -40, TW + 40, 10, 3, close));
    setD('.pl-near', landN, torn(landY, -40, TW + 40, 9, 3.2, close));
    $('.pl-core', landN).setAttribute('d', torn(x => landY(x) - 5, -40, TW + 40, 7, 4.5, close));
  }
  function panoUpdate(trackX) {
    const W = vw();
    const wx = 0.085 * W, worldX = wx - trackX;
    const wh = pwalker.offsetHeight, ww = wh * 338 / 461;
    const y = landY(worldX), slope = (landY(worldX + 6) - landY(worldX - 6)) / 12;
    const lift = Math.abs(Math.sin(worldX / 70)) * 7;
    gsap.set(pwalker, { x: wx - ww / 2, y: y - wh + wh * 0.035 - lift, rotation: Math.atan(slope) * 180 / Math.PI * 0.55 });
    gsap.set(landF, { x: -trackX * 0.35 });
    let on = -1, best = 9;
    rooms.forEach((room, i) => {
      const r = room.getBoundingClientRect(); const off = (r.left + r.width / 2 - W / 2) / W;
      if (Math.abs(off) < best) { best = Math.abs(off); on = i; }
      if (Math.abs(off) > 1.6) return;
      $$('[data-depth]', room).forEach(el => {
        const d = +el.dataset.depth;
        const rush = el.classList.contains('room__front') || el.classList.contains('room__cloud') ? Math.max(0, -off - .12) : 0;
        gsap.set(el, { x: -off * d * 170 - rush * 260, scale: 1 + rush * 1.5 - (el.classList.contains('room__main') ? Math.abs(off) * .14 : 0), opacity: 1 - clamp01(rush * 1.6 - .2) });
      });
      const copy = $('.room__copy', room);
      gsap.set(copy, { x: -off * 60, opacity: 1 - clamp01(Math.abs(off) * 1.6 - .5) });
    });
    curRoom = best < .5 ? on : (trackX > -W * .3 ? -1 : (best < .9 ? on : rooms.length));
    pdots.forEach((d, i) => d.classList.toggle('on', i === on && best < .5));
    updArrows();
  }
  /* --- room navigation: big side arrows + clickable tabs, jump without scrolling the whole way --- */
  const arrows = { prev: [$('.pano__arrow--prev'), $('.pano__step--prev')], next: [$('.pano__arrow--next'), $('.pano__step--next')] };
  function goRoom(i) {
    if (panoST) {                       // desktop: scroll the page to the point where room i is centred
      const dist = panoST.end - panoST.start, W = vw();
      let p;
      if (i < 0) p = 0; else if (i >= rooms.length) p = 1;
      else { const r = rooms[i]; const tx = r.offsetLeft + r.offsetWidth / 2 - W / 2; p = clamp01(tx / Math.max(1, trackW() - W)); }
      const y = panoST.start + dist * p;
      if (lenis) lenis.scrollTo(y, { duration: 1.4, easing: t => 1 - Math.pow(1 - t, 4) }); else window.scrollTo({ top: y, behavior: 'smooth' });
    } else {                            // mobile: slide the swipe strip
      const r = rooms[Math.max(0, Math.min(rooms.length - 1, i))];
      ptrk.scrollTo({ left: r.offsetLeft - (ptrk.clientWidth - r.offsetWidth) / 2, behavior: 'smooth' });
      curRoom = Math.max(0, Math.min(rooms.length - 1, i)); pdots.forEach((d, k) => d.classList.toggle('on', k === curRoom)); updArrows();
    }
  }
  function updArrows() {
    const mob = !panoST, lo = mob ? 0 : -1, hi = mob ? rooms.length - 1 : rooms.length;
    arrows.prev.forEach(b => b && (b.disabled = curRoom <= lo));
    arrows.next.forEach(b => b && (b.disabled = curRoom >= hi));
  }
  arrows.prev.forEach(b => b && b.addEventListener('click', () => goRoom(curRoom - 1)));
  arrows.next.forEach(b => b && b.addEventListener('click', () => goRoom(curRoom + 1)));
  $$('.pano__dots button').forEach(b => b.addEventListener('click', () => goRoom(+b.dataset.room)));
  ptrk.addEventListener('scroll', () => {   // keep tabs in sync when swiping on mobile
    if (panoST) return;
    const mid = ptrk.scrollLeft + ptrk.clientWidth / 2; let on = 0, best = 1e9;
    rooms.forEach((r, i) => { const d = Math.abs(r.offsetLeft + r.offsetWidth / 2 - mid); if (d < best) { best = d; on = i; } });
    curRoom = on; pdots.forEach((d, k) => d.classList.toggle('on', k === on)); updArrows();
  }, { passive: true });
  addEventListener('keydown', e => {
    if (!panoST || !panoST.isActive || e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goRoom(curRoom + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goRoom(curRoom - 1); }
  });

  mm.add('(min-width: 761px)', () => {
    if (pintro.parentNode !== ptrk) ptrk.insertBefore(pintro, ptrk.firstChild);
    const dist = () => trackW() - vw();
    buildLand();
    const onRef = () => buildLand();
    ScrollTrigger.addEventListener('refreshInit', onRef);
    const tw = gsap.to(ptrk, { x: () => -dist(), ease: 'none', scrollTrigger: {
      trigger: pano, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: true, invalidateOnRefresh: true,
      onUpdate: self => { KH.pano.p = self.progress; panoUpdate(gsap.getProperty(ptrk, 'x')); },
      onRefresh: () => panoUpdate(gsap.getProperty(ptrk, 'x'))
    } });
    panoST = tw.scrollTrigger;
    panoUpdate(0);
    return () => { panoST = null; ScrollTrigger.removeEventListener('refreshInit', onRef); tw.scrollTrigger && tw.scrollTrigger.kill(); gsap.set(ptrk, { clearProps: 'transform' }); };
  });
  mm.add('(max-width: 760px)', () => {
    curRoom = 0; updArrows(); pdots[0] && pdots[0].classList.add('on');
    ppin.insertBefore(pintro, ptrk);
    gsap.from('.room', { x: 80, opacity: 0, stagger: .08, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: ptrk, start: 'top 85%' } });
    return () => { ptrk.insertBefore(pintro, ptrk.firstChild); };
  });

  /* ================= 3 · TREATMENTS ================= */
  ScrollTrigger.batch('[data-reveal]', { start: 'top 88%', once: true, onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .12, ease: 'expo.out', overwrite: true }) });
  $$('.sec-head, .fees__head, .persp__head, .dr__copy, .contact__copy').forEach(h => {
    gsap.from(h.querySelectorAll('.eyebrow, .h2, .lede, .dr__sub, .dr__quote'), { y: 30, opacity: 0, duration: 1.1, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 82%' } });
  });
  if (!reduced) {
    $$('.card__pop, [data-float], .visit__hello, .contact__phone').forEach((el, i) => gsap.to(el, { y: -10 - (i % 3) * 3, rotation: i % 2 ? 2.2 : -2.2, duration: 3.2 + (i % 4) * .5, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * .3 }));
    $$('.card__pop').forEach(el => gsap.from(el, { scale: .4, opacity: 0, rotation: -14, duration: 1.3, ease: 'back.out(1.6)', scrollTrigger: { trigger: el.parentElement, start: 'top 80%' } }));
  }

  /* ================= 4 · BLUEPRINT ================= */
  const bpLen = () => Math.round(vh() * (isMob() ? 2.1 : 2.6));
  const center = $('.bp__center'), pcs = $$('.bp__pc'), bits = $$('.bp__bit');
  const toC = (el) => ({ x: () => center.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2), y: () => center.clientHeight / 2 - (el.offsetTop + el.offsetHeight / 2) });
  const rushDir = [[-1, .7], [1, -.8], [1, .9]];
  const bptl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
    trigger: '.bp', start: 'top top', end: () => '+=' + bpLen(), pin: true, scrub: .6, invalidateOnRefresh: true,
    onUpdate: self => { KH.bp.p = self.progress; setStep(Math.min(2, Math.floor(self.progress * 3 * 0.999))); }
  } });
  bptl.fromTo('.bp__disc', { scale: .55, rotation: -30 }, { scale: 1, rotation: 0, duration: .5, ease: 'back.out(1.4)' }, 0)
      .fromTo('.bp__disc', { rotation: 0 }, { rotation: 40, duration: 2.5, immediateRender: false }, .5)
      .fromTo('.bp__ring', { scale: .7, rotation: 0 }, { scale: 1.05, rotation: -60, duration: 3 }, 0)
      .fromTo('.bp__cloud--a', { x: 0 }, { x: () => vw() * .12, duration: 3 }, 0)
      .fromTo('.bp__cloud--b', { x: 0 }, { x: () => -vw() * .1, duration: 3 }, 0);
  pcs.forEach((pc, i) => {
    const c = toC(pc), rot = [-7, 6, -4][i];
    bptl.fromTo(pc, { x: c.x, y: c.y, scale: .15, rotation: rot * 4, opacity: 0 }, { x: 0, y: 0, scale: 1, rotation: rot, opacity: 1, duration: .42, ease: 'power2.out' }, i + .06);
    if (i < 2) bptl.to(pc, { x: () => rushDir[i][0] * vw() * .45, y: () => rushDir[i][1] * vh() * .5, scale: 3.2, rotation: rot * 3, opacity: 0, duration: .32, ease: 'power2.in' }, i + .8);
  });
  bits.forEach((b, i) => {
    bptl.fromTo(b, { scale: .2, opacity: 0, y: 40 }, { scale: 1, opacity: 1, y: 0, duration: .35, ease: 'back.out(1.6)' }, i + .2);
    if (i < 2) bptl.to(b, { scale: 2.6, opacity: 0, x: () => -vw() * .3, y: () => -vh() * .25, duration: .3, ease: 'power2.in' }, i + .76);
  });
  bptl.to({}, { duration: .05 }, 2.95);
  $$('.bp__steps button').forEach(b => b.addEventListener('click', () => {
    const st = bptl.scrollTrigger, i = +b.dataset.step;
    const y = st.start + (st.end - st.start) * ((i + 0.55) / 3);
    if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else window.scrollTo(0, y);
  }));
  if (!reduced) gsap.to('.bp__spark', { rotation: 90, scale: .7, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });

  /* ---- still-image twin of the travelling 3D tooth, for browsers where the 3D view can't run (or before it loads) ---- */
  (() => {
    const care = $('.care'), bp = $('.bp'), host = $('.bp__tooth');
    if (!care || !bp || !host) return;
    const layer = document.createElement('div');
    layer.className = 'toothfx toothfx--still'; layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<img src="img/tooth-still.webp" alt="" width="800" height="800"><span class="tspin"><span class="tspin__b"></span></span>';
    const img = layer.firstChild, spin = layer.lastChild, hostSpin = $('.bp__spin', host);
    let acc = 0, lastT = 0, waitT = 0;
    const pos = f => `${(f % 12) / 11 * 100}% ${Math.floor(f / 12) / 5 * 100}%`;
    // two stacked frames cross-faded by the fractional angle, so 72 frames read as a smooth turn
    const setFrame = (el, ang) => {
      const n = 72, x = ((ang / (Math.PI * 2) * n) % n + n) % n, f0 = Math.floor(x), f1 = (f0 + 1) % n, k = x - f0;
      el.style.backgroundPosition = pos(f0);
      const b = el.firstChild; if (b) { b.style.backgroundPosition = pos(f1); b.style.opacity = k.toFixed(3); }
    };
    const anchor = bp.parentElement && bp.parentElement.classList.contains('pin-spacer') ? bp.parentElement : bp;
    anchor.after(layer);
    const clamp01 = v => Math.max(0, Math.min(1, v)), lerp = (a, b, k) => a + (b - a) * k;
    const ease = v => v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
    const careRect = () => {
      const W = innerWidth, H = innerHeight;
      if (isMob()) { const S = Math.min(W * 1.5, H * 1.05); return { l: W * .5 - S / 2, t: H * .52 - S / 2, s: S }; }
      const S = Math.min(H * 1.55, W * .95); return { l: W * .7 - S / 2, t: H * .55 - S / 2, s: S };
    };
    let shown = false;
    const hide = () => { if (shown) { layer.style.visibility = 'hidden'; host.classList.remove('fx-travel'); shown = false; } };
    gsap.ticker.add(time => {
      const dt = Math.min(.05, time - lastT); lastT = time;
      const live = host.classList.contains('gl-live');
      // no 3D after a few seconds on screen: switch the still tooth for the pre-rendered spinning one
      const near = (() => { const r1 = care.getBoundingClientRect(), r2 = bp.getBoundingClientRect(); return (r1.bottom > 0 && r1.top < innerHeight) || (r2.bottom > 0 && r2.top < innerHeight); })();
      if (live) { waitT = 0; document.documentElement.classList.remove('no3d'); }
      else if (near && (waitT += dt) > 2.5) document.documentElement.classList.add('no3d');
      if (!reduced) acc += dt * (shown ? .4 : .22);
      if (!live && hostSpin) setFrame(hostSpin, acc + ((window.__KH && __KH.bp.p) || 0) * Math.PI * 1.6);
      if (live) return hide();
      const H = innerHeight, cr = care.getBoundingClientRect(), br = bp.getBoundingClientRect();
      const bpLive = br.top <= 1 && br.bottom > 0;
      const travel = !bpLive && ((cr.bottom > 0 && cr.top < H) || (br.top > 1 && br.top < H));
      if (!travel) return hide();
      const hr = host.getBoundingClientRect(), c = careRect();
      const k = ease(clamp01((H * .95 - br.top) / (H * .95))), f = 1 - k;
      const s = lerp(c.s, hr.width, k), l = lerp(c.l, hr.left, k), t = lerp(c.t, hr.top, k);
      const bob = reduced ? 0 : Math.sin(time * .9) * 14 * f, sway = reduced ? 0 : Math.sin(time * .5) * 7 * f;
      img.style.width = img.style.height = s + 'px';
      img.style.transform = `translate3d(${l}px,${t + bob}px,0) rotate(${sway - 8 * f}deg)`;
      const ss = s * .625; spin.style.width = spin.style.height = ss + 'px';
      spin.style.transform = `translate3d(${l + (s - ss) / 2}px,${t + (s - ss) / 2 + bob}px,0) rotate(${sway * .6}deg)`;
      setFrame(spin, acc);
      layer.style.clipPath = cr.top > 0 ? `inset(${cr.top}px 0 0 0)` : 'none';
      if (!shown) { layer.style.visibility = 'visible'; host.classList.add('fx-travel'); shown = true; }
    });
  })();

  /* ================= 5 · LIGHTS ON ================= */
  const lsec = $('.light'), cv = $('.light__cv'), ctx = cv.getContext('2d');
  const glowEl = $('.light__glow'), washEl = $('.light__wash'), kick = $('.light__kicker'), lcta = $('.light__cta'), tint = $('.light__tint');
  const NF = 145, frames = new Array(NF), FW = 1280, FH = 720;
  const LAMPS = [[.391, .616], [.72, .653]];
  let fStarted = false, fCur = 0, fTarget = 0, fDrawn = -1, cvW = 0, cvH = 0, cvDpr = 1, coverT = { s: 1, dx: 0, dy: 0 }, fitT = null, off = null, offc = null;
  const pad = n => String(n).padStart(3, '0');
  function loadFrames() {
    if (fStarted) return; fStarted = true;
    const order = [0]; for (let i = 1; i < NF; i += 8) order.push(i); for (let i = 1; i < NF; i++) if (!order.includes(i)) order.push(i);
    order.forEach(i => { const im = new Image(); im.decoding = 'async'; im.onload = () => { frames[i] = im; if (fDrawn < 0 || Math.abs(i - fCur) < Math.abs(fDrawn - fCur)) drawFrame(true); }; im.src = `light/f_${pad(i + 1)}.webp`; });
  }
  function sizeCanvas() {
    cvDpr = Math.min(window.devicePixelRatio || 1, isMob() ? 1.5 : 1.75);
    const w = lsec.querySelector('.light__pin').clientWidth, h = vh();
    cvW = Math.round(w * cvDpr); cvH = Math.round(h * cvDpr);
    if (cv.width !== cvW || cv.height !== cvH) { cv.width = cvW; cv.height = cvH; fDrawn = -1; }
    const s = Math.max(cvW / FW, cvH / FH); coverT = { s, dx: (cvW - FW * s) / 2, dy: (cvH - FH * s) / 2 };
    // portrait screens: keep both lamps in view (sharp frame fitted to the lamp housing over a soft full-bleed copy)
    fitT = null;
    if (cvW / cvH < 0.9) { const s2 = cvW / (FW * 0.68); fitT = { s: s2, dx: cvW / 2 - 0.555 * FW * s2, dy: cvH * 0.47 - FH * s2 * 0.6 }; }
    const T = fitT || coverT;
    LAMPS.forEach((L, k) => {
      glowEl.style.setProperty(`--l${k + 1}x`, ((T.dx + L[0] * FW * T.s) / cvW * 100).toFixed(2) + '%');
      glowEl.style.setProperty(`--l${k + 1}y`, ((T.dy + L[1] * FH * T.s) / cvH * 100).toFixed(2) + '%');
    });
    drawFrame(true);
  }
  function drawFrame(force) {
    let i = Math.round(fCur);
    if (!frames[i]) { let best = -1; for (let d = 1; d < NF; d++) { if (frames[i - d]) { best = i - d; break; } if (frames[i + d]) { best = i + d; break; } } if (best < 0) return; i = best; }
    if (!force && i === fDrawn) return;
    fDrawn = i;
    if (!fitT) { ctx.drawImage(frames[i], coverT.dx, coverT.dy, FW * coverT.s, FH * coverT.s); return; }
    ctx.filter = 'blur(18px)'; ctx.drawImage(frames[i], coverT.dx - 40, coverT.dy - 40, FW * coverT.s + 80, FH * coverT.s + 80); ctx.filter = 'none';
    const fw = Math.round(FW * fitT.s), fh = Math.round(FH * fitT.s);
    if (!off) { off = document.createElement('canvas'); offc = off.getContext('2d'); }
    if (off.width !== fw || off.height !== fh) { off.width = fw; off.height = fh; }
    offc.globalCompositeOperation = 'source-over'; offc.clearRect(0, 0, fw, fh);
    offc.drawImage(frames[i], 0, 0, fw, fh);
    const g = offc.createLinearGradient(0, 0, 0, fh);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.16, '#000'); g.addColorStop(.84, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    offc.globalCompositeOperation = 'destination-in'; offc.fillStyle = g; offc.fillRect(0, 0, fw, fh);
    ctx.drawImage(off, fitT.dx, fitT.dy);
  }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { loadFrames(); io.disconnect(); } }), { rootMargin: '200% 0px 200% 0px' });
  io.observe(lsec);
  sizeCanvas();
  window.addEventListener('resize', () => sizeCanvas());
  gsap.ticker.add(() => { if (Math.abs(fTarget - fCur) > .01) { fCur += (fTarget - fCur) * .2; drawFrame(false); } });
  const ldoves = $$('.flock--light .dove');
  const lightLen = () => Math.round(vh() * (isMob() ? 2.5 : 3.1));
  function lightState(p) {
    fTarget = clamp01(p / 0.56) * (NF - 1);
    const lit = sm(.16, .23, p), boost = sm(.28, .72, p);
    cv.style.filter = `brightness(${(.42 + .5 * lit + .55 * boost).toFixed(3)}) contrast(${(1.08 - .1 * boost).toFixed(3)}) saturate(.9)`;
    const md = Math.max(vw(), vh());
    glowEl.style.setProperty('--gr', Math.round(md * (.07 + .2 * lit + 1.1 * boost)) + 'px');
    glowEl.style.opacity = (lit * .9).toFixed(3);
    tint.style.opacity = (.16 * (1 - boost)).toFixed(3);
    washEl.style.opacity = sm(.52, .8, p).toFixed(3);
    kick.style.opacity = (1 - sm(.1, .2, p)).toFixed(3);
    lineWords.forEach((w, i) => {
      const t = sm(.7 + i * .018, .8 + i * .018, p);
      w.style.opacity = t.toFixed(3); w.style.filter = t < .999 ? `blur(${((1 - t) * 14).toFixed(1)}px)` : 'none';
      w.style.transform = `translateY(${((1 - t) * 26).toFixed(1)}px) scale(${(1 + (1 - t) * .08).toFixed(3)})`;
    });
    // "Are you ready?" arrives as the lights switch on, then dissolves into the glare before the washout
    const askOut = sm(.44, .52, p);
    ask.style.opacity = (1 - askOut).toFixed(3);
    askWords.forEach((w, i) => {
      const t = sm(.2 + i * .025, .3 + i * .025, p);
      w.style.opacity = t.toFixed(3); w.style.filter = (t < .999 || askOut > 0) ? `blur(${((1 - t) * 12 + askOut * 16).toFixed(1)}px)` : 'none';
      w.style.transform = `translateY(${((1 - t) * 24).toFixed(1)}px) scale(${(1 + askOut * .12).toFixed(3)})`;
    });
    const ct = sm(.86, .93, p); lcta.style.opacity = ct.toFixed(3); lcta.style.transform = `translateY(${((1 - ct) * 16).toFixed(1)}px)`;
  }
  lightState(0);
  const ltl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
    trigger: lsec, start: 'top top', end: () => '+=' + lightLen(), pin: true, scrub: true, invalidateOnRefresh: true,
    onUpdate: self => lightState(self.progress), onRefresh: self => { sizeCanvas(); lightState(self.progress); }
  } });
  ltl.to({}, { duration: 1 }, 0);
  if (!reduced) {
    doveFlight(ltl, ldoves[0], .62, .3, { x: fx(.46), y: fy(.6), s: .2 }, { x: fx(-.1), y: fy(.08), s: 1.6, ease: 'power1.in' }, [.25, .3]);
    doveFlight(ltl, ldoves[1], .66, .28, { x: fx(.62), y: fy(.62), s: .2 }, { x: fx(1.12), y: fy(.1), s: 1.9, ease: 'power1.in' }, [.25, .3]);
    doveFlight(ltl, ldoves[2], .74, .26, { x: fx(.55), y: fy(.66), s: .15 }, { x: fx(1.1), y: fy(.5), s: 1.3, ease: 'power1.in' }, [.25, .3]);
  }

  /* ================= 6 · DR HENRY torn reveal ================= */
  gsap.timeline({ scrollTrigger: { trigger: '.dr__frame', start: 'top 92%', end: 'center 42%', scrub: reduced ? true : 1 } })
    .fromTo('.dr__tear', { scale: .15, rotation: -18 }, { scale: 1, rotation: 0, duration: .45, ease: 'back.out(1.4)' }, 0)
    .fromTo('.dr__sun', { scale: 0 }, { scale: 1, duration: .4, ease: 'back.out(1.8)' }, .2)
    .fromTo('.dr__kyle', { yPercent: 65 }, { yPercent: 0, duration: .5, ease: 'back.out(1.5)' }, .4)
    .fromTo('.dr .sticker', { scale: 0, rotation: -40 }, { scale: 1, rotation: -8, duration: .3, ease: 'back.out(2.4)' }, .62);
  if (!reduced) gsap.to('.sticker', { rotation: 4, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });

  /* ================= 7 · PEOPLE: polaroids settle, then one grows into the next scene ================= */
  const pols = $$('.pols .pol'), grow = $('.pol--grow'), people = $('.people'), ppl = $('.people__pin');
  mm.add('(min-width: 761px)', () => {
    const g = () => { const s = Math.max(ppl.clientWidth / grow.offsetWidth, ppl.clientHeight / grow.offsetHeight) * 1.14; return { x: ppl.clientWidth / 2 - (grow.offsetLeft + grow.offsetWidth / 2), y: ppl.clientHeight / 2 - (grow.offsetTop + grow.offsetHeight / 2), s }; };
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top top', end: () => '+=' + Math.round(vh() * 2.2), pin: true, scrub: .6, invalidateOnRefresh: true } });
    pols.forEach((el, i) => {
      const left = parseFloat(el.style.getPropertyValue('--x')) < 50, topRow = parseFloat(el.style.getPropertyValue('--y')) < 30;
      const r = parseFloat(el.style.getPropertyValue('--r'));
      tl.fromTo(el, { x: (left ? -1 : 1) * (180 + (i % 4) * 40), y: 140 + (i % 3) * 40, rotation: r * 3, opacity: 0 }, { x: 0, y: 0, rotation: r, opacity: 1, duration: .24, ease: 'power2.out' }, i * .018);
      tl.to(el, { x: () => (left ? -1 : 1) * vw() * .5, y: () => (topRow ? -1 : 1) * vh() * .45, scale: 2.4, rotation: r * 4, opacity: 0, duration: .26, ease: 'power2.in' }, .56 + (i % 4) * .015);
    });
    tl.fromTo('.people__head > *', { y: 36, opacity: 0 }, { y: 0, opacity: 1, stagger: .03, duration: .14, ease: 'power2.out' }, .04)
      .fromTo(grow, { y: 220, rotation: 14, opacity: 0 }, { y: 0, rotation: 3, opacity: 1, duration: .2, ease: 'power2.out' }, .2)
      .to('.people__head', { scale: .8, opacity: 0, duration: .16, ease: 'power2.in' }, .56)
      .to(grow, { x: () => g().x, y: () => g().y, scale: () => g().s, rotation: 0, duration: .4, ease: 'power1.inOut' }, .56)
      .to('.pol--grow figcaption', { opacity: 0, duration: .06 }, .62)
      .to('.pol--grow img', { opacity: 0, duration: .14 }, .7)
      .to({}, { duration: .04 }, .96);
    return () => gsap.set([pols, grow, '.people__head'], { clearProps: 'all' });
  });
  mm.add('(max-width: 760px)', () => {
    gsap.from('.pols .pol', { y: 60, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.pols', start: 'top 90%' } });
  });

  /* ================= 8-10 · visit / fees / persp ================= */
  if (!reduced) {
    gsap.from('.visit__hello', { xPercent: 60, rotation: 14, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.visit', start: 'top 60%' } });
    gsap.from('.persp__speech', { scale: .5, opacity: 0, rotation: -10, duration: 1.2, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.persp', start: 'top 60%' } });
  }
  gsap.fromTo('.steps__line', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none', scrollTrigger: { trigger: '.steps-wrap', start: 'top 80%', end: 'top 40%', scrub: true } });
  gsap.from('.persp__track > .pv:not([aria-hidden])', { y: 60, opacity: 0, stagger: .08, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.persp__track', start: 'top 85%' } });
  if (!reduced) {
    const rt = gsap.timeline({ scrollTrigger: { trigger: '.rev', start: 'top 62%' } });
    rt.from('.rev__arch', { yPercent: 30, opacity: 0, duration: 1.1, ease: 'expo.out' })
      .from('.rev__sun', { scale: 0, duration: 1.1, ease: 'back.out(1.6)' }, '<.1')
      .from('.rev__lady', { yPercent: 45, rotation: -6, duration: 1.3, ease: 'back.out(1.3)' }, '<.15')
      .from('.rev__badge', { scale: 0, rotation: -60, duration: .9, ease: 'back.out(2.2)' }, '<.4')
      .from('.rev__note', { opacity: 0, y: 20, rotation: -14, duration: .8, ease: 'back.out(2)' }, '<.2');
    gsap.to('.rev__badge', { rotation: 4, y: -8, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    gsap.from('.rev__track > :not([aria-hidden])', { x: 140, opacity: 0, stagger: .08, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.rev__track', start: 'top 88%' } });
    gsap.from('.map', { y: 80, rotation: -8, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.rev__visit', start: 'top 80%' } });
    gsap.from('.map__pin', { y: -120, opacity: 0, duration: 1, ease: 'bounce.out', delay: .5, scrollTrigger: { trigger: '.rev__visit', start: 'top 80%' } });
  }
  gsap.from('.fee', { y: 40, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.fees__list', start: 'top 85%' } });

  /* ================= 11 · FINALE: pull back out through the torn paper ================= */
  // white floss ties a heart around the final CTA (the live site's heart, as a light SVG drawn on with scroll)
  const floss = $('.floss'), fbtn = $('.fin .hero__ctas .btn--accent');
  function buildFloss() {
    if (!floss || !fbtn) return;
    const row = fbtn.parentElement, w = fbtn.offsetWidth, h = fbtn.offsetHeight, x0 = fbtn.offsetLeft + row.offsetLeft, y0 = fbtn.offsetTop + row.offsetTop;
    if (!w) return;
    const mob = isMob(), sx = (w / 2 + (mob ? 16 : 44)) / 16, sy = sx * (mob ? .6 : .66), cx = w / 2, cy = h / 2 - 2 * sy;
    const P = [];
    for (let i = 0; i <= 72; i++) {
      const t = Math.PI + i / 72 * Math.PI * 2, hx = 16 * Math.pow(Math.sin(t), 3), hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      P.push([cx + hx * sx, cy - hy * sy]);
    }
    const [tx, ty] = P[0], L = vw();
    let d = `M${(-x0 - 160).toFixed(0)} ${(ty + h * 2.4).toFixed(0)} C${(-x0 * .35).toFixed(0)} ${(ty + h * 2.9).toFixed(0)} ${(tx - w * .8).toFixed(0)} ${(ty + h * 1.3).toFixed(0)} ${(tx - 30).toFixed(0)} ${(ty + 26).toFixed(0)} S${tx.toFixed(1)} ${(ty + 2).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)} `;
    d += P.slice(1).map(p => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    d += ` C${(tx + 22).toFixed(0)} ${(ty + 34).toFixed(0)} ${(tx + w * .9).toFixed(0)} ${(ty + h * 1.3).toFixed(0)} ${(tx + w * 1.5).toFixed(0)} ${(ty + h * 2.4).toFixed(0)} S${(mob ? L - x0 - 10 : L * .55).toFixed(0)} ${(ty + h * (mob ? 2.6 : 6)).toFixed(0)} ${(mob ? L - x0 + 80 : L * .7).toFixed(0)} ${(ty + h * (mob ? 2.2 : 9)).toFixed(0)}`;
    floss.style.left = x0 + 'px'; floss.style.top = y0 + 'px';
    floss.setAttribute('width', w); floss.setAttribute('height', h); floss.setAttribute('viewBox', `0 0 ${w} ${h}`);
    $$('path', floss).forEach(p => p.setAttribute('d', d));
  }
  buildFloss();
  ScrollTrigger.addEventListener('refreshInit', buildFloss);
  if (document.fonts) document.fonts.ready.then(buildFloss);

  const fpin = $('.fin__pin'), fzoom = $('.fin__zoom'), fdoves = $$('.flock--fin .dove');
  const ftl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.fin', start: 'top top', end: () => '+=' + Math.round(vh() * (isMob() ? 1.6 : 1.9)), pin: true, scrub: .6, invalidateOnRefresh: true } });
  if (!reduced) ftl.fromTo(fzoom, { x: () => zoomTarget(fzoom, fpin).x, y: () => zoomTarget(fzoom, fpin).y, scale: () => zoomTarget(fzoom, fpin).s }, { x: 0, y: 0, scale: 1, duration: .55, ease: 'power3.out' }, 0);
  ftl.fromTo('.fin .zoom__sun', { scale: 0 }, { scale: 1, duration: .15, ease: 'back.out(1.6)' }, .42)
     .fromTo('.fin__copyin > :not(.floss)', { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: .04, duration: .16, ease: 'power2.out' }, .42)
     .fromTo('.floss path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .36, ease: 'power1.inOut' }, .54)
     .to({}, { duration: .1 }, .9);
  if (!reduced) {
    const hole = () => { const t = zoomTarget(fzoom, fpin); return t; };
    const fo = [[-.35, -.15, 1.1], [-.15, -.32, .9], [.08, -.4, 1], [.25, -.2, .8]];
    fdoves.forEach((d, i) => doveFlight(ftl, d, .4 + i * .05, .45, { x: () => hole().hx + fzoom.offsetLeft * 0, y: () => hole().hy, s: .15 }, { x: () => hole().hx + fo[i][0] * vw(), y: () => hole().hy + fo[i][1] * vh() - vh() * .25, s: fo[i][2], ease: 'power1.out' }, [.15, .3]));
  }

  window.addEventListener('load', () => { window.scrollTo(0, 0); if (lenis) lenis.scrollTo(0, { immediate: true }); ScrollTrigger.refresh(); });
  window.addEventListener('pageshow', e => { if (e.persisted) { window.scrollTo(0, 0); if (lenis) lenis.scrollTo(0, { immediate: true }); } });
})();
