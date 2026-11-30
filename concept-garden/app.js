/* KHDW · Concept 1 · Sunlit Garden */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const isMob = () => window.innerWidth < 760;

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }
  if (!reduced && window.Lenis && hasGsap) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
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
  function navTheme() {
    const y = (nav.offsetHeight || 70) / 2;
    let dark = false;
    for (let i = layers.length - 1; i >= 0; i--) {
      const r = layers[i].getBoundingClientRect();
      if (r.top <= y && r.bottom >= y) { dark = layers[i].hasAttribute('data-nav') || layers[i].classList.contains('foot'); break; }
    }
    nav.classList.toggle('on-dark', dark);
    nav.classList.toggle('is-solid', (lenis ? lenis.scroll : window.scrollY) > 30);
  }
  if (lenis) lenis.on('scroll', navTheme); else window.addEventListener('scroll', navTheme, { passive: true });
  window.addEventListener('resize', navTheme);
  navTheme();

  // dropdown
  const dd = $('[data-dd]');
  const ddBtn = $('.dd__btn', dd);
  let ddTimer;
  const setDD = (on) => { dd.classList.toggle('open', on); ddBtn.setAttribute('aria-expanded', on); };
  ddBtn.addEventListener('click', e => { e.stopPropagation(); setDD(!dd.classList.contains('open')); });
  dd.addEventListener('mouseenter', () => { if (window.matchMedia('(hover:hover)').matches) { clearTimeout(ddTimer); setDD(true); } });
  dd.addEventListener('mouseleave', () => { if (window.matchMedia('(hover:hover)').matches) ddTimer = setTimeout(() => setDD(false), 220); });
  document.addEventListener('click', e => { if (!dd.contains(e.target)) setDD(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setDD(false); setMenu(false); } });

  // mobile menu
  const burger = $('.burger'), mnav = $('#mnav');
  function setMenu(on) {
    document.body.classList.toggle('menu-open', on);
    burger.setAttribute('aria-expanded', on);
    burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    mnav.setAttribute('aria-hidden', !on);
    if (lenis) on ? lenis.stop() : lenis.start();
  }
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));

  // in-page anchors
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    setMenu(false); setDD(false);
    scrollToEl(t);
  }));

  /* ---------------- accordions ---------------- */
  let refreshT;
  const lateRefresh = () => { if (!hasGsap) return; clearTimeout(refreshT); refreshT = setTimeout(() => ScrollTrigger.refresh(), 600); };
  $$('.acc__btn').forEach(b => b.addEventListener('click', () => {
    const item = b.closest('.acc__item');
    const on = !item.classList.contains('open');
    item.classList.toggle('open', on);
    b.setAttribute('aria-expanded', on);
    lateRefresh();
  }));
  $$('.acc__morebtn').forEach(b => b.addEventListener('click', () => { b.closest('.acc').classList.add('show-all'); b.setAttribute('aria-expanded', true); lateRefresh(); }));
  $$('.fee__row').forEach(b => b.addEventListener('click', () => {
    const f = b.closest('.fee');
    const on = !f.classList.contains('open');
    f.classList.toggle('open', on);
    b.setAttribute('aria-expanded', on);
    lateRefresh();
  }));

  /* ---------------- carousel ---------------- */
  const track = $('.persp__track');
  $$('.persp__arrows .arrow').forEach(b => b.addEventListener('click', () => {
    const card = $('.pc', track);
    const step = card ? card.getBoundingClientRect().width + 20 : 340;
    track.scrollBy({ left: step * +b.dataset.dir, behavior: 'smooth' });
  }));

  /* ---------------- form ---------------- */
  const form = $('#form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const msg = $('.form__msg', form);
    msg.hidden = false;
    if (hasGsap && !reduced) gsap.from(msg, { y: 10, opacity: 0, duration: .6, ease: 'expo.out' });
  });

  /* ---------------- belief words ---------------- */
  const belief = $('.belief');
  belief.innerHTML = belief.textContent.trim().split(/\s+/).map(w => `<span class="bw">${w}</span>`).join(' ');
  const words = $$('.bw', belief);

  /* ---------------- scene geometry ---------------- */
  const stage = $('.scene__stage');
  const svgF = $('.scene__svg--far'), svgN = $('.scene__svg--near');
  const walker = $('.walker'), rocks = $('.scene__rocks'), stones = $('.scene__stones'), mountain = $('.scene__mountain');
  const G = { W: 0, H: 0, P: null };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const bez = (t, P) => {
    const u = 1 - t;
    return [u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
            u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]];
  };
  function yAt(x) {
    const P = G.P; let a = 0, b = 1;
    for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (bez(m, P)[0] < x) a = m; else b = m; }
    return bez((a + b) / 2, P)[1];
  }
  const torn = (fn, x0, x1, step, jit, close) => {
    let d = ''; seed = Math.floor(x0 * 7 + 991 + step * 13);
    for (let x = x0; x <= x1 + step; x += step * (0.6 + rnd() * 0.8)) {
      const y = fn(x) + (rnd() - 0.5) * jit;
      d += (d ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }
    return d + close;
  };
  function buildScene() {
    const W = stage.clientWidth, H = stage.clientHeight, mob = W < 760;
    G.W = W; G.H = H; G.mob = mob;
    svgF.setAttribute('viewBox', `0 0 ${W} ${H}`); svgN.setAttribute('viewBox', `0 0 ${W} ${H}`);
    G.P = mob
      ? [[-0.12 * W, 0.60 * H], [0.22 * W, 0.725 * H], [0.74 * W, 0.725 * H], [1.12 * W, 0.56 * H]]
      : [[-0.06 * W, 0.56 * H], [0.28 * W, 0.885 * H], [0.70 * W, 0.885 * H], [1.06 * W, 0.47 * H]];
    const close = ` L${W + 80},${H + 20} L-80,${H + 20} Z`;
    $('.hill', svgN).setAttribute('d', torn(x => yAt(x), -80, W + 80, mob ? 6 : 9, 3.2, close));
    $('.hill-core', svgN).setAttribute('d', torn(x => yAt(x) - 5, -80, W + 80, mob ? 5 : 7, 4.5, close));
    // Sandia-like ridge (mauve)
    const ridge = x => {
      const u = Math.min(1.05, Math.max(0, x / W));
      const base = mob ? 0.57 : 0.62;
      const crest = mob ? 0.495 : 0.525;
      let y;
      if (u < 0.64) y = base - (base - crest) * Math.pow(u / 0.64, 1.6);
      else y = crest + (base + 0.06 - crest) * Math.min(1, (u - 0.64) / 0.16);
      return (y + Math.sin(u * 40) * 0.004 + Math.sin(u * 93) * 0.0025) * H;
    };
    const rclose = ` L${W + 60},${H} L-60,${H} Z`;
    $('.ridge', svgF).setAttribute('d', torn(ridge, -60, W + 60, 8, 2.2, rclose));
    $('.ridge-core', svgF).setAttribute('d', torn(x => ridge(x) - 3.5, -60, W + 60, 7, 3, rclose));
    // mesa (dusty rose), flat-topped
    const mx0 = (mob ? 0.60 : 0.56) * W, mx1 = (mob ? 1.06 : 0.86) * W, top = (mob ? 0.565 : 0.585) * H, bottom = (mob ? 0.70 : 0.74) * H;
    const sl = (mx1 - mx0) * 0.16;
    const mesa = x => {
      if (x < mx0 + sl) return bottom - (bottom - top) * Math.pow(Math.max(0, (x - mx0) / sl), 0.7);
      if (x > mx1 - sl) return bottom - (bottom - top) * Math.pow(Math.max(0, (mx1 - x) / sl), 0.7);
      return top + Math.sin(x * 0.05) * 1.2;
    };
    const mclose = ` L${mx1},${H} L${mx0},${H} Z`;
    $('.mesa', svgN).setAttribute('d', torn(mesa, mx0, mx1, 6, 2, mclose));
    $('.mesa-core', svgN).setAttribute('d', torn(x => mesa(x) - 3.5, mx0, mx1, 5, 2.6, mclose));
    let bands = '';
    [0.05, 0.1, 0.135].forEach((f, bi) => {
      const yb = top + f * H, th = [7, 4, 3][bi];
      const k = Math.pow((bottom - yb) / (bottom - top), 1 / 0.7);
      const xa = mx0 + sl * k + 2, xb = mx1 - sl * k - 2;
      if (xb - xa < 20) return;
      const up = torn(() => yb, xa, xb, 9, 2.4, '');
      let lo = ''; seed = Math.floor(yb * 3);
      for (let x = xb; x >= xa; x -= 9) lo += ' L' + x.toFixed(1) + ',' + (yb + th + (rnd() - .5) * 2.4).toFixed(1);
      bands += up + lo + ' Z ';
    });
    $('.mesa-band', svgN).setAttribute('d', bands);
    // mountain (photo cut-out with sun) on the left, sunk behind the hill
    const mxc = (mob ? 0.2 : 0.215) * W;
    const mwReal = mountain.offsetWidth, mhReal = mwReal * 500 / 760;
    let yMax = 0; for (let k = 0; k <= 10; k++) yMax = Math.max(yMax, yAt(mxc - mwReal * 0.42 + mwReal * 0.84 * k / 10));
    gsap.set(mountain, { x: mxc - mwReal / 2, y: yMax - mhReal + 4 });
    // rocks + stones sit on the curve
    const rx = (mob ? 0.08 : 0.075) * W;
    const rw = rocks.offsetWidth, rh = rw * 294 / 560, sw = stones.offsetWidth, sh = sw * 399 / 420;
    G.rocks = [rx - rw / 2, yAt(rx) - rh * 0.72];
    const sx = W - sw * 0.62; G.stones = [sx - sw / 2, yAt(sx) - sh * 0.9];
    gsap.set(rocks, { x: G.rocks[0], y: G.rocks[1] });
    gsap.set(stones, { x: G.stones[0], y: G.stones[1] });
    placeWalker(G.p || 0);
  }
  function placeWalker(p) {
    G.p = p;
    if (!G.P) return;
    const W = G.W, wh = walker.offsetHeight, ww = wh * 338 / 461;
    const x = 0.035 * W + p * 1.06 * W;
    const y = yAt(x);
    const slope = (yAt(x + 6) - yAt(x - 6)) / 12;
    const lift = Math.abs(Math.sin(p * Math.PI * (G.mob ? 12 : 18))) * (G.mob ? 5 : 8);
    gsap.set(walker, { x: x - ww / 2, y: y - wh + wh * 0.035 - lift, rotation: Math.atan(slope) * 180 / Math.PI * 0.55 });
  }

  /* ---------------- blueprint step state ---------------- */
  const bpSteps = $$('.bp__steps li'), bpImgs = $$('.bp__photo img'), bpBlur = $$('.bp__blur img'), bpCaps = $$('.bp__cap');
  const bpNum = $('.bp__num'), bpFrame = $('.bp__frame');
  let bpCur = -1;
  function setStep(i) {
    if (i === bpCur) return;
    bpCur = i;
    [bpSteps, bpImgs, bpBlur, bpCaps].forEach(list => list.forEach((el, k) => el.classList.toggle('on', k === i)));
    bpNum.textContent = '0' + (i + 1);
    if (hasGsap && !reduced) gsap.to(bpFrame, { rotation: [-1.2, 1.3, -0.5][i], duration: 1, ease: 'expo.out' });
  }
  setStep(0);

  /* ---------------- no-animation fallback ---------------- */
  if (!hasGsap) {
    $$('[data-reveal]').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
    words.forEach(w => w.style.opacity = 1);
    return;
  }

  buildScene();
  ScrollTrigger.addEventListener('refreshInit', buildScene);

  if (reduced) {
    gsap.set('[data-reveal]', { opacity: 1, y: 0 });
    words.forEach(w => w.style.opacity = 1);
    placeWalker(0.56);
    let bpST = null;
    $$('.bp__steps button').forEach(b => b.addEventListener('click', () => setStep(+b.dataset.step)));
    return;
  }

  /* ================= MOTION ================= */
  const mm = gsap.matchMedia();

  // ---- hero intro
  const heroIntro = () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero:not(.hero--finale) .hero__woman', { yPercent: 10, scale: 1.04, opacity: 0, duration: 1.6 }, 0)
      .from('.hero:not(.hero--finale) .hero__title .w', { yPercent: 115, duration: 1.3, stagger: .08 }, .15)
      .from('.hero:not(.hero--finale) [data-hero-in]', { y: 24, opacity: 0, duration: 1.1, stagger: .1 }, .45)
      .from('.hero:not(.hero--finale) .avatars li', { scale: .4, opacity: 0, duration: .8, stagger: .07, ease: 'back.out(2)' }, .55)
      .from('.hero .spark--a, .hero .spark--b', { scale: 0, rotation: -90, duration: 1, stagger: .15, ease: 'back.out(2)' }, .9)
      .from('.mascot', { scale: 0, duration: .8, ease: 'back.out(2.4)' }, 1.2)
      .from('.hero:not(.hero--finale) .hero__tag, .hero__scroll', { opacity: 0, y: 12, duration: .8 }, 1);
    return tl;
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(heroIntro);

  // sparkles twinkle
  $$('.spark').forEach((s, i) => gsap.to(s, { rotation: 90, scale: .7, duration: 2.6 + i * .6, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * .4 }));

  // ---- mascot wander (chattering teeth hop around the hero)
  const mascot = $('.mascot');
  const hero = $('.hero');
  function mascotLoop() {
    const W = hero.clientWidth, H = hero.clientHeight;
    const pts = isMob()
      ? [[0.78, 0.50], [0.06, 0.86], [0.70, 0.60], [0.12, 0.93]]
      : [[0.50, 0.24], [0.47, 0.74], [0.60, 0.90], [0.92, 0.42], [0.86, 0.80]];
    const mw = mascot.offsetWidth;
    const tl = gsap.timeline({ repeat: -1, delay: 2.2 });
    let prevX = pts[0][0] * W;
    gsap.set(mascot, { left: 0, top: 0, x: pts[0][0] * W - mw / 2, y: pts[0][1] * H });
    pts.concat([pts[0]]).slice(1).forEach(p => {
      const nx = p[0] * W - mw / 2, ny = p[1] * H;
      const flip = nx < prevX ? -1 : 1; prevX = nx;
      tl.set(mascot, { scaleX: flip })
        .to(mascot, { x: nx, y: ny, duration: 2.1, ease: 'sine.inOut' })
        .to(mascot, { rotation: 8, duration: .12, yoyo: true, repeat: 13, ease: 'sine.inOut' }, '<')
        .to({}, { duration: 2.8 });
    });
    return tl;
  }
  let mTl = mascotLoop();
  ScrollTrigger.addEventListener('refreshInit', () => { mTl.kill(); gsap.set(mascot, { rotation: 0 }); mTl = mascotLoop(); });

  // ---- hero pinned under the scene (scene slides over like a sheet of paper)
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: () => '+=' + ($('.hero').offsetHeight + 40), pin: true, pinSpacing: false });
  gsap.timeline({ scrollTrigger: { trigger: '.scene', start: 'top bottom', end: 'top top', scrub: true } })
    .to('.hero:not(.hero--finale) .hero__inner', { y: -90, opacity: .2, ease: 'none' }, 0)
    .to('.hero:not(.hero--finale) .hero__subject', { y: -70, scale: .96, ease: 'none' }, 0)
    .to('.hero__shade', { opacity: .55, ease: 'none' }, 0)
    .fromTo('.scene .lyr--ridge', { y: 90 }, { y: 0, ease: 'none' }, 0)
    .fromTo('.scene .lyr--mesa', { y: 140 }, { y: 0, ease: 'none' }, 0)
    .fromTo('.scene .lyr--hill', { y: 200 }, { y: 0, ease: 'none' }, 0)
    .fromTo('.scene__mountain', { yPercent: 40 }, { yPercent: 0, ease: 'none' }, 0)
    .fromTo('.scene__text', { y: 90 }, { y: 0, ease: 'none' }, 0)
    .fromTo(['.scene__rocks', '.scene__stones', '.pillars'], { opacity: 0 }, { opacity: 1, ease: 'none' }, .5);

  // ---- scene pin: walker crosses the smile-shaped hill; belief reads in word by word
  const nW = words.length;
  ScrollTrigger.create({
    trigger: '.scene', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * (isMob() ? 1.3 : 1.7)), pin: true, scrub: true,
    onUpdate: self => {
      const p = self.progress;
      placeWalker(gsap.utils.clamp(0, 1, (p - 0.02) / 0.96));
      const wp = gsap.utils.clamp(0, 1, p / 0.55) * nW;
      for (let i = 0; i < nW; i++) words[i].style.opacity = (0.28 + 0.72 * gsap.utils.clamp(0, 1, wp - i)).toFixed(3);
      gsap.set('.cloud--a', { x: p * 90 });
      gsap.set('.cloud--b', { x: -p * 60 });
      gsap.set('.scene__svg--far', { x: -p * 24 });
      gsap.set('.scene__mountain', { xPercent: p * 6 });
    }
  });
  placeWalker(0);

  // ---- polaroids fly in and settle
  mm.add('(min-width: 761px)', () => {
    $$('.pol').forEach((el, i) => {
      const left = parseFloat(el.style.getPropertyValue('--x')) < 50;
      const r = parseFloat(el.style.getPropertyValue('--r'));
      gsap.fromTo(el, { x: (left ? -1 : 1) * (160 + (i % 4) * 40), y: 120 + (i % 3) * 40, rotation: r * 3, opacity: 0 },
        { x: 0, y: 0, rotation: r, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: '.smiles', start: 'top 85%', end: 'center 55%', scrub: 1 } });
    });
    gsap.from('.smiles__head > *', { y: 30, opacity: 0, stagger: .1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.smiles', start: 'top 45%' } });
  });
  mm.add('(max-width: 760px)', () => {
    gsap.from('.pol', { y: 60, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.pols', start: 'top 90%' } });
    gsap.from('.smiles__head > *', { y: 24, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.smiles', start: 'top 70%' } });
  });

  // ---- blueprint pin: one framed picture, three calm steps
  const bpST = ScrollTrigger.create({
    trigger: '.bp', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 2.1), pin: true,
    onUpdate: self => setStep(Math.min(2, Math.floor(self.progress * 3 * 0.999)))
  });
  $$('.bp__steps button').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.step;
    const y = bpST.start + (bpST.end - bpST.start) * ((i + 0.5) / 3);
    if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else window.scrollTo(0, y);
  }));
  gsap.from('.bp__frame', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.bp', start: 'top 60%' } });

  // ---- generic reveals
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%', once: true,
    onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .12, ease: 'expo.out', overwrite: true })
  });
  $$('.sec-head, .fees__head, .persp__head, .dr__copy, .contact__copy').forEach(h => {
    gsap.from(h.querySelectorAll('.eyebrow, .h2, .lede, .dr__sub, .dr__quote'), { y: 30, opacity: 0, duration: 1.1, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 82%' } });
  });

  // floating collage pieces
  $$('.card__pop, [data-float], .visit__hello').forEach((el, i) => {
    gsap.to(el, { y: -10 - (i % 3) * 3, rotation: i % 2 ? 2.2 : -2.2, duration: 3.2 + (i % 4) * .5, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * .3 });
  });
  $$('.card__pop').forEach(el => gsap.from(el, { scale: .6, opacity: 0, rotation: -12, duration: 1.2, ease: 'back.out(1.6)', scrollTrigger: { trigger: el.parentElement, start: 'top 80%' } }));
  gsap.from('.visit__hello', { xPercent: 60, rotation: 14, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.visit', start: 'top 60%' } });
  gsap.from('.persp__speech', { scale: .5, opacity: 0, rotation: -10, duration: 1.2, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.persp', start: 'top 60%' } });
  gsap.to('.sticker', { rotation: 4, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  gsap.from('.dr__disc', { scale: .6, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.dr', start: 'top 65%' } });
  gsap.fromTo('.dr__paper', { rotation: -8, y: 40 }, { rotation: -2.5, y: 0, ease: 'none', scrollTrigger: { trigger: '.dr', start: 'top bottom', end: 'center center', scrub: true } });

  // persp cards drift in
  gsap.from('.pc', { x: 120, opacity: 0, stagger: .07, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.persp__track', start: 'top 85%' } });

  // fee rows
  gsap.from('.fee', { y: 40, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.fees__list', start: 'top 85%' } });

  // first-visit dashed line draws
  gsap.fromTo('.steps__line', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none', scrollTrigger: { trigger: '.steps-wrap', start: 'top 80%', end: 'top 40%', scrub: true } });

  // finale: the hero returns
  gsap.timeline({ scrollTrigger: { trigger: '.hero--finale', start: 'top bottom', end: 'center center', scrub: true } })
    .fromTo('.hero--finale .hero__woman', { yPercent: 22, scale: .92 }, { yPercent: 0, scale: 1, ease: 'none' }, 0)
    .fromTo('.hero--finale .hero__copy', { y: 60, opacity: 0 }, { y: 0, opacity: 1, ease: 'none' }, .2);

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
