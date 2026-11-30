(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  window.__seek = y => { scrollTo(0, y); if (lenis) lenis.scrollTo(y, { immediate: true }); ScrollTrigger.update(); };
  window.__lenis = lenis;

  // nav
  const nav = $('#nav');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('solid', y > innerHeight * .6);
    nav.classList.toggle('hide', y > innerHeight * 1.2 && y > lastY + 4 && !$('.dd.open') && !$('#mmenu.open'));
    if (y < lastY - 4) nav.classList.remove('hide');
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // dropdown
  const dd = $('.dd'), ddb = $('.dd-btn');
  let t;
  const setDd = o => { dd.classList.toggle('open', o); ddb.setAttribute('aria-expanded', o); };
  dd.addEventListener('mouseenter', () => { clearTimeout(t); setDd(true); });
  dd.addEventListener('mouseleave', () => { t = setTimeout(() => setDd(false), 180); });
  ddb.addEventListener('click', () => setDd(!dd.classList.contains('open')));
  dd.addEventListener('focusout', e => { if (!dd.contains(e.relatedTarget)) setDd(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setDd(false); closeMenu(); } });

  // mobile menu
  const burger = $('.burger'), mm = $('#mmenu');
  const closeMenu = () => { mm.classList.remove('open'); burger.setAttribute('aria-expanded', false); mm.setAttribute('aria-hidden', true); };
  burger.addEventListener('click', () => {
    const o = !mm.classList.contains('open');
    mm.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); mm.setAttribute('aria-hidden', !o);
  });
  $$('#mmenu a').forEach(a => a.addEventListener('click', closeMenu));
  // anchors with lenis
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = $(id); if (!el) return; e.preventDefault();
    const y = el.getBoundingClientRect().top + scrollY - 40;
    lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo(0, y);
  }));

  // statement words
  const st = $('[data-words]');
  st.innerHTML = st.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  const words = $$('.w', st);
  ScrollTrigger.create({
    trigger: st, start: 'top 80%', end: 'bottom 55%', scrub: true,
    onUpdate: s => { const n = Math.round(s.progress * words.length); words.forEach((w, i) => w.classList.toggle('on', i < n)); }
  });
  if (reduced) words.forEach(w => w.classList.add('on'));

  // hero intro
  if (!reduced) {
    gsap.set('.hero h1 .ln>span', { yPercent: 110 });
    gsap.set('.hero-side,.hero-tag,.hero-foot', { opacity: 0, y: 16 });
    gsap.set('.hc', { opacity: 0, scale: .94 });
    gsap.timeline({ delay: .2 })
      .to('.hc', { opacity: 1, scale: 1, duration: 2, ease: 'expo.out', stagger: .2 }, 0)
      .to('.hero h1 .ln>span', { yPercent: 0, duration: 1.6, ease: 'expo.out', stagger: .12 }, .3)
      .to('.hero-side,.hero-tag,.hero-foot', { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .1 }, .9);
    // hero scroll
    gsap.to('.hero-copy', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 20%', scrub: true } });
    gsap.to('.hero-side', { yPercent: -20, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 30%', scrub: true } });
  }

  // collage float / zoom on scroll
  $$('[data-float]').forEach(el => {
    const d = parseFloat(el.dataset.float);
    const host = el.closest('section') || el;
    if (reduced) return;
    gsap.fromTo(el, { yPercent: -d * 1.2, scale: .94 }, { yPercent: d * 1.2, scale: 1.07, ease: 'none', scrollTrigger: { trigger: host, start: 'top bottom', end: 'bottom top', scrub: .8 } });
  });

  // reveals
  if (!reduced) {
    const rvSel = '.t-lead>*,.care-title>*,.bp-left>*,.recon-copy>*,.sh-row>*,.fcard,.pc,.doc-copy>*,.vs,.prep,.faq-l>*,details,.cta-top>*,.c-copy>*,.cform,.stats>div,.foot-grid>div';
    $$(rvSel).forEach(el => el.classList.add('rv'));
    ScrollTrigger.batch('.rv', {
      start: 'top 90%', once: true,
      onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .08, overwrite: true })
    });
    gsap.from('.t-portrait,.t-stat,.t-fee,.t-blueprint', { y: 60, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.bento', start: 'top 85%' } });
    gsap.from('.step', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .14, scrollTrigger: { trigger: '.bp-steps', start: 'top 80%' } });
    gsap.from('.giant', { yPercent: 30, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.giant', start: 'top 100%' } });
  }
  ScrollTrigger.create({ trigger: '.bento', start: 'top 80%', once: true, onEnter: () => $('.bento').classList.add('in') });
  if (reduced) $('.bento').classList.add('in');

  // care accordion
  const acc = $('#acc'), panels = $$('.panel', acc);
  const mobile = () => matchMedia('(max-width:820px)').matches;
  let cur = 0;
  const setActive = i => {
    cur = i;
    panels.forEach((p, k) => p.classList.toggle('is-active', k === i));
    if (!mobile()) acc.style.gridTemplateColumns = panels.map((_, k) => k === i ? '1fr' : '92px').join(' ');
    else acc.style.gridTemplateColumns = '';
  };
  setActive(0);
  panels.forEach((p, i) => {
    p.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches && !mobile() && i !== cur) setActive(i); });
    p.addEventListener('click', e => { if (e.target.closest('a')) return; setActive(i); });
    p.addEventListener('focus', () => setActive(i));
  });
  addEventListener('resize', () => setActive(cur));
  const mm2 = gsap.matchMedia();
  if (!reduced) mm2.add('(min-width: 821px) and (min-height: 700px)', () => {
    ScrollTrigger.create({
      trigger: '.care-pin', start: 'top top', end: '+=1500', pin: true, scrub: true,
      onUpdate: s => { const i = Math.min(3, Math.floor(s.progress * 4)); if (s.progress > 0.02 && i !== cur) setActive(i); }
    });
  });

  // perspectives filter
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    $$('.filters button').forEach(x => x.classList.toggle('on', x === b));
    const f = b.dataset.f;
    $$('.pc').forEach(c => c.classList.toggle('off', f !== 'all' && c.dataset.t !== f));
    ScrollTrigger.refresh();
  }));

  // form
  $('#cform').addEventListener('submit', e => { e.preventDefault(); $('#fnote').hidden = false; });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
