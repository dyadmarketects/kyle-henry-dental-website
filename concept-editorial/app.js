(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('js-ready');

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!RM) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  window.__seek = (y) => {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
    ScrollTrigger.update();
  };
  const scrollToEl = (el) => {
    const y = el.getBoundingClientRect().top + window.scrollY - 72;
    if (lenis) lenis.scrollTo(y, { duration: 1.4, easing: t => 1 - Math.pow(1 - t, 4) }); else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  /* ---------- hero mosaic reveal ---------- */
  const canvas = $('#heroCanvas'), img = $('#heroImg'), art = $('#heroArt');
  let mosaic = null;
  function prepMosaic() {
    const dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 860 ? 1.25 : 1.5);
    const W = Math.round(art.clientWidth * dpr), H = Math.round(art.clientHeight * dpr);
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const levels = [Math.round(W / 9), Math.round(W / 18), Math.round(W / 36), Math.round(W / 72), Math.round(W / 140), 0];
    const layers = levels.map(L => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d');
      if (!L) { x.drawImage(img, 0, 0, W, H); return c; }
      const sw = Math.max(1, Math.ceil(W / L)), sh = Math.max(1, Math.ceil(H / L));
      const s = document.createElement('canvas'); s.width = sw; s.height = sh;
      s.getContext('2d').drawImage(img, 0, 0, sw, sh);
      x.imageSmoothingEnabled = false;
      x.drawImage(s, 0, 0, sw, sh, 0, 0, sw * L, sh * L);
      return c;
    });
    const T = Math.round(W / 12), cols = Math.ceil(W / T), rows = Math.ceil(H / T);
    const tiles = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tiles.push({ x: c * T, y: r * T, d: Math.random() * 0.55 + (c / cols) * 0.12 });
    mosaic = { ctx, layers, tiles, T, W, H };
  }
  function drawMosaic(p) { // p 0..1
    const { ctx, layers, tiles, T, W, H } = mosaic;
    ctx.clearRect(0, 0, W, H);
    const n = layers.length;
    for (const t of tiles) {
      const k = (p - t.d) / 0.42;
      if (k <= 0) continue;
      const li = Math.min(n - 1, Math.floor(k * n));
      ctx.drawImage(layers[li], t.x, t.y, T, T, t.x, t.y, T, T);
    }
  }
  function startHero() {
    const tl = gsap.timeline();
    if (mosaic) {
      const o = { p: 0 };
      tl.to(o, { p: 1.1, duration: 1.5, ease: 'none', onUpdate: () => drawMosaic(Math.min(o.p, 1.1)), onComplete: () => { mosaic.ctx.clearRect(0, 0, mosaic.W, mosaic.H); mosaic.ctx.drawImage(mosaic.layers[mosaic.layers.length - 1], 0, 0); } }, 0);
    }
    tl.from('.hero-h1 .ln>span', { yPercent: 115, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.05)
      .from('.hero-kick,.hero-script,.hero-lede,.hero-btns,.hero-meta span,.scroll-cue', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07 }, 0.25);
  }

  /* ---------- loader ---------- */
  const loader = $('#loader'), countEl = $('#count');
  let done = false;
  function release() {
    body.classList.remove('is-loading');
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
  }
  function finishLoader(fast) {
    if (done) return; done = true;
    gsap.to(loader, { yPercent: -100, duration: fast ? 0.4 : 0.65, ease: 'expo.inOut', onComplete: () => { loader.remove(); release(); } });
    gsap.delayedCall(fast ? 0.1 : 0.2, startHero);
  }
  const init = () => {
    if (RM) { loader.remove(); body.classList.remove('is-loading'); if (mosaic) { mosaic.ctx.drawImage(mosaic.layers[mosaic.layers.length - 1], 0, 0); } return; }
    if (lenis) lenis.stop();
    const o = { v: 0 };
    gsap.to(o, { v: 100, duration: 1.05, ease: 'power2.inOut', onUpdate: () => { countEl.textContent = Math.round(o.v); }, onComplete: () => finishLoader(false) });
    $('#skip').addEventListener('click', () => { countEl.textContent = '100'; finishLoader(true); });
  };
  const ready = () => { try { prepMosaic(); } catch (e) { } init(); };
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready, { once: true });
  setTimeout(() => { if (!mosaic) ready(); }, 2500);

  /* ---------- nav ---------- */
  const nav = $('#nav'), hasDd = $('.has-dd'), ddBtn = $('.dd-btn');
  const setDd = (o) => { hasDd.classList.toggle('open', o); ddBtn.setAttribute('aria-expanded', o); };
  ddBtn.addEventListener('click', () => { if (!matchMedia('(hover:hover)').matches) setDd(!hasDd.classList.contains('open')); });
  ddBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDd(!hasDd.classList.contains('open')); } });
  hasDd.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) setDd(true); });
  nav.addEventListener('mouseleave', () => setDd(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setDd(false); setMenu(false); } });
  document.addEventListener('click', e => { if (!e.target.closest('.has-dd')) setDd(false); });
  const burger = $('#burger'), mobile = $('#mobile');
  function setMenu(o) {
    mobile.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); mobile.setAttribute('aria-hidden', !o);
    nav.classList.remove('hide');
    if (lenis) o ? lenis.stop() : (!body.classList.contains('is-loading') && lenis.start());
    else body.style.overflow = o ? 'hidden' : '';
  }
  burger.addEventListener('click', () => setMenu(!mobile.classList.contains('open')));
  $('.m-acc').addEventListener('click', e => { const b = e.currentTarget, o = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', o); b.nextElementSibling.classList.toggle('open', o); });
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    if (!mobile.classList.contains('open')) nav.classList.toggle('hide', y > lastY && y > 400);
    lastY = y;
  };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = $(id); if (!t) return;
    e.preventDefault(); setMenu(false); setDd(false);
    if (id === '#top') { lenis ? lenis.scrollTo(0, { duration: 1.4 }) : scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setTimeout(() => scrollToEl(t), 60);
  }));

  /* ---------- statement word reveal ---------- */
  const st = $('#statement');
  (function split(node) {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(' '));
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; frag.appendChild(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) split(n);
    });
  })(st);
  if (!RM) {
    gsap.to('#statement .w', { opacity: 1, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: st, start: 'top 82%', end: 'bottom 52%', scrub: 0.5 } });
  } else $$('#statement .w').forEach(w => w.style.opacity = 1);

  /* ---------- accordions ---------- */
  const acc = $$('#careAcc .acc-item');
  acc.forEach(item => {
    const head = $('.acc-head', item);
    head.addEventListener('click', () => {
      const open = item.classList.contains('open');
      acc.forEach(i => { i.classList.remove('open'); $('.acc-head', i).setAttribute('aria-expanded', 'false'); });
      if (!open) { item.classList.add('open'); head.setAttribute('aria-expanded', 'true'); }
      clearTimeout(window.__rf); window.__rf = setTimeout(() => ScrollTrigger.refresh(), 650);
    });
  });
  const qs = $$('#faqList .q');
  qs.forEach(q => $('button', q).addEventListener('click', () => {
    const open = q.classList.contains('open');
    qs.forEach(x => { x.classList.remove('open'); $('button', x).setAttribute('aria-expanded', 'false'); });
    if (!open) { q.classList.add('open'); $('button', q).setAttribute('aria-expanded', 'true'); }
    clearTimeout(window.__rf); window.__rf = setTimeout(() => ScrollTrigger.refresh(), 600);
  }));

  /* ---------- scroll scenes ---------- */
  if (!RM) {
    // generic reveals
    $$('.kicker:not(.hero-kick), .h2-xl, .h2-lg, .cta-h, .sec-sub, .welcome-copy>*, .pay-i, .rows li, .doc-copy>*, .ins>*, .fmr-copy>*, .stats li, .care-cta>*, .bp-foot>*, .foot-top>*').forEach(el => {
      gsap.from(el, { y: 36, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    // blueprint words
    $$('.bp-w').forEach(w => {
      const d = +w.dataset.dir;
      gsap.fromTo($('span', w), { x: () => d * -innerWidth * 0.035 }, { x: () => d * innerWidth * 0.045, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    });
    gsap.from('.bp-stairs', { y: 120, rotation: 6, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.bp-words', start: 'top 70%', once: true } });
    // doctor photo unveil
    gsap.fromTo('#docPhoto .doc-frame', { '--cover': 1 }, { '--cover': 0, duration: 1.3, ease: 'power3.inOut', scrollTrigger: { trigger: '#docPhoto', start: 'top 78%', once: true } });
    gsap.from('#docPhoto img', { scale: 1.25, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: '#docPhoto', start: 'top 78%', once: true } });
    // hero parallax
    gsap.to('.hero-art', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-copy', { yPercent: -10, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center top', end: 'bottom top', scrub: true } });
    // side cut-outs parallax
    [['.wa-1', -50], ['.wa-2', 60], ['.acc-img', -30], ['.faq-img', -40], ['.cta-img', -14], ['.fmr-art img', -60]].forEach(([s, y]) => $$(s).forEach(el => gsap.fromTo(el, { y: -y }, { y, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })));

    const mm = gsap.matchMedia();
    mm.add('(min-width: 861px)', () => {
      const strip = $('#strip');
      const dist = () => Math.max(0, strip.scrollWidth - innerWidth + 0);
      gsap.to(strip, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#firstPin', pin: true, start: 'top top', end: () => '+=' + dist(), scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } });
    });

    // deck
    const cards = $$('#deck .pcard'), n = cards.length, nowEl = $('#ansNow');
    const st0 = (j, k) => { const o = j - k; return { y: o * 18, scale: 1 - o * 0.045, rotation: (o % 2 ? 1 : -1) * Math.min(o, 3) * 1.4, opacity: o > 3 ? 0 : 1 }; };
    cards.forEach((c, j) => gsap.set(c, { ...st0(j, 0), zIndex: n - j, transformOrigin: '50% 100%' }));
    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: { trigger: '#ansPin', pin: true, start: 'top top', end: () => '+=' + (n - 1) * innerHeight * 0.75, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: s => { nowEl.textContent = String(Math.min(n, Math.floor(s.progress * (n - 1) + 0.5) + 1)).padStart(2, '0'); } }
    });
    for (let k = 0; k < n - 1; k++) {
      tl.to(cards[k], { yPercent: -45, x: (k % 2 ? 1 : -1) * innerWidth * 0.12, rotation: (k % 2 ? 1 : -1) * 14, duration: 1 }, k);
      tl.to(cards[k], { opacity: 0, duration: 0.4, ease: 'power1.in' }, k + 0.6);
      for (let j = k + 1; j < n; j++) tl.to(cards[j], { ...st0(j, k + 1), duration: 1 }, k);
    }

    // footer collage pieces slide in between the letters
    const pcs = $$('.gp');
    pcs.forEach((p, i) => {
      const r = parseFloat(getComputedStyle(p).getPropertyValue('--r')) || 0;
      gsap.fromTo(p, { yPercent: 135, rotation: r + (i % 2 ? 28 : -28), opacity: 0 }, { yPercent: 0, rotation: r, opacity: 1, ease: 'back.out(1.4)', duration: 1,
        scrollTrigger: { trigger: '#giant', start: 'top 92%', end: 'top 45%', scrub: 0.7 }, delay: 0 });
    });
    gsap.from('.gt', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.15, scrollTrigger: { trigger: '#giant', start: 'top 95%', once: true } });
  } else {
    $$('.gp').forEach(p => p.style.transform = 'rotate(' + (parseFloat(getComputedStyle(p).getPropertyValue('--r')) || 0) + 'deg)');
  }

  /* ---------- form ---------- */
  $('#form').addEventListener('submit', e => { e.preventDefault(); const n = $('#formNote'); n.hidden = false; n.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); });

  addEventListener('resize', () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => ScrollTrigger.refresh(), 250); });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
