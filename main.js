/* Alex & Sam: motion layer (template).
   Content is visible without this file; everything here only animates it. */

// Optional: the date you got together, e.g. '2025-03-14'.
// Leave null and the day counter at the very end stays hidden.
const TOGETHER_SINCE = '2025-01-01'; // sample date — change me

// Password gate. Each hash is sha256('love-template:' + the word, lowercased, spaces/dots/dashes removed).
// Make one with:  node -e "const c=require('crypto');console.log(c.createHash('sha256').update('love-template:'+process.argv[1].toLowerCase().replace(/[\s.\-\/]/g,'')).digest('hex'))" 'your word'
// Any one of the hashes opens it. An empty list switches the gate off.
const GATE = {
  hashes: [
    'a034ee39e44a674ed874e387c965c99a88ef6558353425b408d04ff1b99c1e6c', // "demo" — change this
  ],
  hint: 'Type “demo” to look inside.',
};

(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  let openLightbox = () => {};
  // Every photo on the wall, in order: [file name, aspect ratio, alt text].
  // Add or remove entries freely — the grid re-flows, and the hero trail,
  // the burst effect and the lightbox all pick photos up from here.
  const WALL = [
    ['bench', 3 / 4, 'A bench at night'],
    ['puppy', 1206 / 1800, 'A playful selfie'],
    ['dog', 3 / 4, 'The dog asleep on a cushion'],
    ['elevator', 3 / 4, 'A selfie in an elevator'],
    ['asleep', 9 / 16, 'Asleep with a phone on the chest'],
    ['closet', 3 / 4, 'Sorting through a cupboard'],
    ['kitchen', 4 / 3, 'Cooking together in the kitchen'],
    ['mcd', 3 / 4, 'A doodled late-night selfie'],
    ['mirror', 3 / 4, 'A mirror selfie'],
    ['swap', 9 / 16, 'A face-swap filter'],
    ['pout', 3 / 4, 'A selfie with a pout'],
    ['us', 3 / 4, 'The two of us side by side'],
  ];
  // Photos outside the wall that still fly out of the closing burst.
  const BURST_EXTRA = ['little', 'sparkler', 'summer', 'autumn', 'winter', 'kiss'];
  const burstPhotos = [...new Set([...WALL.map(([n]) => n), ...BURST_EXTRA])];

  sinceCounter();
  const gateOpen = initGate();

  if (!window.gsap || !window.ScrollTrigger) {
    root.classList.remove('js');
    root.classList.add('no-js');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  // iOS: the address bar collapsing should not re-measure every pinned section mid-scroll
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- Helpers ---------- */
  function splitChars(el) {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = [...text]
      .map((c) => `<span class="ch" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`)
      .join('');
    return $$('.ch', el);
  }

  function splitWords(el) {
    const accent = $('[data-accent]', el);
    const accentText = accent ? accent.textContent.trim() : null;
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map((w, i) => {
        const isAccent = accentText && i === words.length - 1 && w === accentText;
        return `<span class="w${isAccent ? ' w--accent' : ''}">${w}</span>`;
      })
      .join(' ');
    return $$('.w', el);
  }

  $$('[data-split]').forEach(splitChars);

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const target = $(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis ? lenis.scrollTo(target, { duration: 1.6 }) : target.scrollIntoView();
    })
  );

  if (reduce) {
    $('.hero').style.setProperty('--p', 1);
    gsap.set('.hero__dedication', { opacity: 1 });
    gsap.set('.hero__line, .hero__hint', { opacity: 0 });
    $('.scrub__video').setAttribute('controls', '');
    $('.loader')?.remove();
    initShared();
    return;
  }

  /* ---------- Loader ---------- */
  const preload = ['us', ...WALL.map(([n]) => n).filter((n) => n !== 'us')]
    .slice(0, 10)
    .map((n) => `assets/img/${n}.jpg`);

  root.classList.add('is-loading');
  lenis?.stop();

  const count = $('[data-count]');
  const bar = $('.loader__bar i');
  const shown = { v: 0 };
  let loaded = 0;

  const loads = preload.map(
    (src) =>
      new Promise((res) => {
        const img = new Image();
        img.onload = img.onerror = () => {
          loaded++;
          gsap.to(shown, {
            v: (loaded / preload.length) * 100,
            duration: 0.6,
            ease: 'power2.out',
            onUpdate: () => {
              count.textContent = Math.round(shown.v);
              bar.style.transform = `scaleX(${shown.v / 100})`;
            },
          });
          res();
        };
        img.src = src;
      })
  );
  const minTime = new Promise((r) => setTimeout(r, 1300));
  const maxTime = new Promise((r) => setTimeout(r, 6000));
  Promise.race([Promise.all([...loads, minTime, document.fonts?.ready]), maxTime])
    .then(() => gateOpen)
    .then(intro);

  // The hero photo becomes a liquid WebGL surface when the browser allows it
  heroGL();

  // Hidden starting states for the intro
  gsap.set('.hero__name .ch', { yPercent: 110 });
  gsap.set('.hero__frame', { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set('.hero__frame img, .hero__gl', { scale: 1.5 });
  gsap.set('.hero__amp, .hero__line, .hero__hint', { opacity: 0 });

  function intro() {
    gsap.to(shown, { v: 100, duration: 0.3, onUpdate: () => (count.textContent = Math.round(shown.v)) });
    const tl = gsap.timeline({
      delay: 0.35,
      onComplete: () => {
        $('.loader')?.remove();
        root.classList.remove('is-loading');
        lenis?.start();
        ScrollTrigger.refresh();
      },
    });
    tl.to('.loader', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.15, ease: 'expo.inOut' })
      .to('.hero__frame', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut' }, 0.45)
      .to('.hero__frame img, .hero__gl', { scale: 1, duration: 1.8, ease: 'expo.out', clearProps: 'scale,transform' }, 0.6)
      .to('.hero__name--a .ch', { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.045 }, 0.85)
      .to('.hero__name--b .ch', { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.045 }, 0.98)
      .to('.hero__amp', { opacity: 1, duration: 1.2, ease: 'power2.out' }, 1.3)
      .to('.hero__line, .hero__hint', { opacity: 1, duration: 1, ease: 'power2.out' }, 1.5)
      .set('.hero__frame', { clearProps: 'clipPath' });
    initShared();
    initMotion();
  }

  /* ---------- Things that run with or without motion ---------- */
  function initShared() {
    initWall();
    initLightbox();
    initFilm();
    initChapter();
    initCursor();
    initNight();
    initSecret();
    initHold();
    initMagnetic();
    initSparks();
  }

  /* ---------- Scroll choreography ---------- */
  function initMotion() {
    /* Hero: the photo opens into the whole screen, the names drift apart */
    let heroP = 0;
    gsap
      .timeline({
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          onUpdate: (s) => (heroP = s.progress),
        },
      })
      .fromTo('.hero', { '--p': 0 }, { '--p': 1, ease: 'power1.inOut', duration: 0.7 }, 0)
      .to('.hero__name--a', { xPercent: -45, opacity: 0, ease: 'power1.in', duration: 0.5 }, 0)
      .to('.hero__name--b', { xPercent: 45, opacity: 0, ease: 'power1.in', duration: 0.5 }, 0)
      .to('.hero__amp', { opacity: 0, scale: 2.4, ease: 'power1.in', duration: 0.45 }, 0)
      .to('.hero__line, .hero__hint', { opacity: 0, duration: 0.15 }, 0)
      .fromTo('.hero__dedication', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' }, 0.72)
      .to({}, { duration: 0.1 });

    /* Hero: photos trail the cursor before you start scrolling */
    if (fine) heroTrail(() => heroP);

    /* Statement: words light up in reading order */
    const words = splitWords($('[data-words]'));
    gsap.fromTo(
      words,
      { opacity: 0.14 },
      {
        opacity: 1,
        ease: 'none',
        stagger: 0.12,
        scrollTrigger: { trigger: '.statement', start: 'top 20%', end: 'bottom bottom', scrub: true },
      }
    );

    /* Reel: horizontal, pinned, with parallax inside every frame */
    const track = $('.reel__track');
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const reel = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.reel',
        start: 'top top',
        end: () => '+=' + distance(),
        pin: '.reel__pin',
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
    $$('.reel__item').forEach((item) => {
      gsap.fromTo(
        $('img', item),
        { xPercent: 7 },
        {
          xPercent: -7,
          ease: 'none',
          scrollTrigger: { trigger: item, containerAnimation: reel, start: 'left right', end: 'right left', scrub: true },
        }
      );
    });
    gsap.from('.reel__title', {
      yPercent: 30,
      opacity: 0,
      duration: 1.2,
      ease: 'expo.out',
      scrollTrigger: { trigger: '.reel', start: 'top 70%' },
    });

    /* Reel: frames lean into the direction of travel, harder the faster you scroll */
    if (lenis) {
      const items = $$('.reel__item');
      let skew = 0;
      gsap.ticker.add(() => {
        if (!reel.scrollTrigger?.isActive && Math.abs(skew) < 0.01) return;
        const target = gsap.utils.clamp(-9, 9, -lenis.velocity * 0.22);
        skew += (target - skew) * 0.12;
        const s = skew.toFixed(3);
        items.forEach((it) => (it.style.transform = `skewX(${s}deg)`));
      });
    }

    /* Names: letters thin out as the cursor comes close (Geist is a variable font) */
    if (fine) {
      weightField($$('.hero__name .ch'), () => heroP < 0.25);
      weightField($$('.close__name .ch'), () => true);
    }

    /* Ten seconds: scroll is the playhead */
    scrubVideo();

    /* Seasons: each card settles back as the next one slides over it.
       Sticky cards confuse element-based triggers, so offsets come from the container. */
    const seasons = $$('.season');
    const at = (k, edge = 'top') => () => `top+=${k * window.innerHeight} ${edge}`;
    seasons.forEach((s, i) => {
      const inner = $('.season__inner', s);
      gsap.fromTo($('img', s), { scale: 1.18 }, {
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '.seasons', start: at(i, 'bottom'), end: at(i), scrub: true, invalidateOnRefresh: true },
      });
      gsap.from($$('.season__title .ch', s), {
        yPercent: 105,
        duration: 1.1,
        ease: 'expo.out',
        stagger: 0.035,
        scrollTrigger: { trigger: '.seasons', start: at(i, '45%'), toggleActions: 'play none none reverse', invalidateOnRefresh: true },
      });
      gsap.from($('.season__copy p', s), {
        opacity: 0,
        y: 16,
        duration: 1,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.seasons', start: at(i, '35%'), toggleActions: 'play none none reverse', invalidateOnRefresh: true },
      });
      if (seasons[i + 1]) {
        gsap.fromTo(inner, { scale: 1, borderRadius: 0, filter: 'brightness(1)' }, {
          scale: 0.9,
          borderRadius: 10,
          filter: 'brightness(0.35)',
          ease: 'none',
          scrollTrigger: { trigger: '.seasons', start: at(i + 1, 'bottom'), end: at(i + 1), scrub: true, invalidateOnRefresh: true },
        });
      }
    });

    /* Before: two childhood photographs develop like film */
    const undeveloped = 'grayscale(1) sepia(0.35) blur(16px) brightness(1.7) contrast(0.55)';
    const developed = 'grayscale(0) sepia(0) blur(0px) brightness(1) contrast(1)';
    gsap.fromTo('.before img', { filter: undeveloped, scale: 1.12 }, {
      filter: developed,
      scale: 1,
      ease: 'none',
      stagger: 0.35,
      scrollTrigger: { trigger: '.before', start: 'top 55%', end: '55% bottom', scrub: true },
    });
    gsap.fromTo('.before__a', { y: 120 }, { y: -40, ease: 'none', scrollTrigger: { trigger: '.before', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.before__b', { y: -60 }, { y: 80, ease: 'none', scrollTrigger: { trigger: '.before', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.before__copy > *', {
      opacity: 0,
      y: 30,
      duration: 1.2,
      stagger: 0.15,
      ease: 'expo.out',
      scrollTrigger: { trigger: '.before', start: 'top 30%' },
    });

    /* Wall label and close */
    gsap.from('.wall__label > *', {
      opacity: 0, y: 30, duration: 1.2, stagger: 0.12, ease: 'expo.out',
      scrollTrigger: { trigger: '.wall', start: 'top 55%' },
    });
    gsap.from('.close__name .ch', {
      yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.04,
      scrollTrigger: { trigger: '.close', start: 'top 60%' },
    });
    gsap.from('.close__amp, .close__line, .close__since', {
      opacity: 0, duration: 1.4, stagger: 0.2, ease: 'power2.out',
      scrollTrigger: { trigger: '.close', start: 'top 45%' },
    });

    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* ---------- Hero image trail ---------- */
  function heroTrail(getProgress) {
    const box = $('.hero__trail');
    const sticky = $('.hero__sticky');
    const srcs = WALL.map(([n]) => n).slice(0, 10);
    const pool = srcs.map((n) => {
      const img = new Image();
      img.src = `assets/img/${n}.jpg`;
      img.alt = '';
      img.decoding = 'async';
      box.appendChild(img);
      return img;
    });
    let i = 0, z = 1, last = null;
    sticky.addEventListener('pointermove', (e) => {
      if (getProgress() > 0.03 || root.classList.contains('is-loading')) return;
      const r = sticky.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (last && Math.hypot(x - last.x, y - last.y) < 110) return;
      last = { x, y };
      const img = pool[i++ % pool.length];
      const w = img.offsetWidth || 180, h = img.offsetHeight || 240;
      gsap.killTweensOf(img);
      gsap.set(img, { x: x - w / 2, y: y - h / 2, opacity: 1, scale: 0.6, zIndex: z++ });
      gsap
        .timeline()
        .to(img, { scale: 1, duration: 0.7, ease: 'expo.out' })
        .to(img, { opacity: 0, scale: 0.85, y: `+=${60}`, duration: 0.9, ease: 'power2.in' }, 0.6);
    });
  }

  /* ---------- Video scrub ---------- */
  function scrubVideo() {
    const v = $('.scrub__video');
    const beats = $$('.scrub__beats li');
    const meter = $('.scrub__meter i');
    let target = 0, cur = 0, armed = false;

    // Load the clip into memory so seeking works on any host, even ones without range requests
    fetch(v.currentSrc || v.src)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => {
        v.src = URL.createObjectURL(b);
        v.load();
      })
      .catch(() => {});

    // iOS needs one play() before seeking paints frames
    const arm = () => {
      if (armed) return;
      armed = true;
      v.play().then(() => v.pause()).catch(() => {});
    };
    window.addEventListener('touchstart', arm, { once: true, passive: true });
    window.addEventListener('pointerdown', arm, { once: true });

    ScrollTrigger.create({
      trigger: '.scrub',
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (s) => {
        const p = s.progress;
        target = p * ((v.duration || 11) - 0.05);
        meter.style.transform = `scaleY(${p})`;
        const idx = p < 0.42 ? 0 : p < 0.78 ? 1 : 2;
        beats.forEach((b, i) => b.classList.toggle('is-on', i === idx));
      },
    });
    gsap.fromTo('.scrub__frame', { scale: 0.82, borderRadius: 24 }, {
      scale: 1, borderRadius: 10, ease: 'none',
      scrollTrigger: { trigger: '.scrub', start: 'top bottom', end: 'top top', scrub: true },
    });
    gsap.from('.scrub__copy > *', {
      opacity: 0, y: 30, duration: 1.1, stagger: 0.1, ease: 'expo.out',
      scrollTrigger: { trigger: '.scrub', start: 'top 40%' },
    });
    gsap.ticker.add(() => {
      if (v.readyState < 1) return;
      cur += (target - cur) * 0.14;
      if (Math.abs(v.currentTime - cur) > 0.015 && !v.seeking) v.currentTime = cur;
    });
  }

  /* ---------- Endless wall ---------- */
  function initWall() {
    const viewport = $('.wall__viewport');
    const plane = $('.wall__plane');
    const photos = WALL;
    // Grid grows with the list: 12 photos → 4×3, 20 → 6×4, and so on.
    const cols = Math.max(3, Math.round(Math.sqrt(photos.length * 1.6)));
    const rows = Math.ceil(photos.length / cols);
    let cellW, cellH, BW, BH, M;
    const tiles = photos.map(([name, ar, alt], k) => {
      const el = document.createElement('figure');
      el.className = 'wall__tile';
      el.dataset.full = `assets/img/${name}.jpg`;
      el.dataset.alt = alt;
      el.innerHTML = `<img src="assets/img/${name}.jpg" alt="${alt}" loading="lazy" decoding="async">`;
      plane.appendChild(el);
      // deterministic scatter inside its cell
      const jx = ((k * 37) % 11) / 11, jy = ((k * 53) % 13) / 13, sz = 0.72 + ((k * 29) % 7) / 20;
      return { el, ar, k, jx, jy, sz, x: 0, y: 0, w: 0, h: 0 };
    });

    function layout() {
      const vw = viewport.clientWidth, vh = viewport.clientHeight;
      const base = Math.max(170, Math.min(300, vw * 0.2));
      M = base * 1.6;
      cellW = Math.max(base * 1.45, (vw + M) / cols);
      cellH = Math.max(base * 1.6, (vh + M) / rows);
      BW = cellW * cols;
      BH = cellH * rows;
      tiles.forEach((t) => {
        const c = t.k % cols, r = Math.floor(t.k / cols);
        t.w = base * t.sz * (t.ar > 1 ? 1.35 : 1);
        t.h = t.w / t.ar;
        t.x = c * cellW + t.jx * Math.max(0, cellW - t.w);
        t.y = r * cellH + t.jy * Math.max(0, cellH - t.h) + (c % 2 ? cellH * 0.25 : 0);
        t.el.style.width = t.w + 'px';
        t.el.style.height = t.h + 'px';
      });
    }
    layout();
    window.addEventListener('resize', layout);

    const mod = (a, n) => ((a % n) + n) % n;
    let ox = 0, oy = 0, vx = 0, vy = 0, dragging = false, moved = 0, lx = 0, ly = 0, visible = false;
    const drift = reduce ? 0 : -0.35;

    function render() {
      tiles.forEach((t) => {
        const x = mod(t.x + ox + M, BW) - M;
        const y = mod(t.y + oy + M, BH) - M;
        t.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
    }
    render();

    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(viewport);
    gsap.ticker.add(() => {
      if (!visible) return;
      if (!dragging) {
        vx *= 0.93; vy *= 0.93;
        ox += vx + drift; oy += vy;
      }
      render();
    });

    viewport.addEventListener('pointerdown', (e) => {
      dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; vx = vy = 0;
      viewport.setPointerCapture?.(e.pointerId);
    });
    viewport.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lx, dy = e.pointerType === 'touch' ? 0 : e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      ox += dx; oy += dy; vx = dx; vy = dy;
      moved += Math.abs(dx) + Math.abs(dy);
    });
    const end = (e) => {
      if (!dragging) return;
      dragging = false;
      if (moved < 6 && e.type === 'pointerup') {
        // a tap, not a drag: open what is under the pointer
        const hit = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList?.contains('wall__tile'));
        if (hit) openLightbox(hit.dataset.full, hit.dataset.alt);
      }
    };
    viewport.addEventListener('pointerup', end);
    viewport.addEventListener('pointercancel', end);
    viewport.addEventListener('keydown', (e) => {
      const step = 60;
      const map = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      if (!map[e.key]) return;
      e.preventDefault();
      vx += map[e.key][0] * 0.2; vy += map[e.key][1] * 0.2;
    });
  }

  /* ---------- Lightbox ---------- */
  function initLightbox() {
    const dlg = $('.lightbox');
    const img = $('img', dlg);
    openLightbox = (src, alt) => {
      img.src = src;
      img.alt = alt || '';
      dlg.showModal();
      lenis?.stop();
    };
    dlg.addEventListener('click', () => dlg.close());
    dlg.addEventListener('close', () => lenis?.start());
    $$('.reel__item').forEach((f) => {
      f.addEventListener('click', () => {
        const i = $('img', f);
        openLightbox(i.currentSrc || i.src, i.alt);
      });
    });
  }

  /* ---------- Film with sound ---------- */
  function initFilm() {
    const dlg = $('.film');
    const v = $('video', dlg);
    $('[data-sound]').addEventListener('click', () => {
      dlg.showModal();
      lenis?.stop();
      v.currentTime = 0;
      v.play().catch(() => {});
    });
    $('.film__close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());
    dlg.addEventListener('close', () => {
      v.pause();
      lenis?.start();
    });
  }

  /* ---------- Chapter name in the nav ---------- */
  function initChapter() {
    const label = $('[data-chapter-label]');
    const sections = $$('[data-chapter]');
    let current = label.textContent;
    let frame = 0;
    gsap.ticker.add(() => {
      if (++frame % 8) return;
      const mid = window.innerHeight / 2;
      const s = sections.find((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= mid && r.bottom > mid;
      });
      const name = s?.dataset.chapter;
      if (!name || name === current) return;
      current = name;
      if (reduce) return void (label.textContent = name);
      scramble(label, name);
    });
  }

  function scramble(el, text) {
    const pool = 'abcdefghijklmnopqrstuvwxyz&';
    let f = 0;
    const id = ++scramble.id;
    const step = () => {
      if (id !== scramble.id) return;
      f++;
      el.textContent = [...text]
        .map((c, i) => (c === ' ' || f > i * 1.6 + 5 ? c : pool[(Math.random() * pool.length) | 0]))
        .join('');
      if (f < text.length * 1.6 + 6) requestAnimationFrame(step);
      else el.textContent = text;
    };
    step();
  }
  scramble.id = 0;

  /* ---------- Cursor ---------- */
  function initCursor() {
    if (!fine || reduce) return;
    const c = $('.cursor');
    const label = $('.cursor__label');
    root.classList.add('has-cursor');
    const xTo = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' });
    const yTo = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      c.classList.add('is-visible');
      xTo(e.clientX);
      yTo(e.clientY);
    });
    document.addEventListener('pointerleave', () => c.classList.remove('is-visible'));
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest?.('[data-cursor], a, button');
      if (t?.dataset.cursor) {
        label.textContent = t.dataset.cursor;
        c.classList.add('is-big');
      } else {
        c.classList.remove('is-big');
      }
    });
  }

  /* ---------- Hero: liquid photo (WebGL) ---------- */
  function heroGL() {
    const frame = $('.hero__frame');
    const canvas = document.createElement('canvas');
    canvas.className = 'hero__gl';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.visibility = 'hidden';
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;
    frame.appendChild(canvas);

    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, `
      attribute vec2 p; varying vec2 v;
      void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`);
    const fs = shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec2 v;
      uniform sampler2D t;
      uniform vec2 res, img, mouse;
      uniform float amp, time, scroll;
      // object-fit: cover; object-position: 50% 40%
      vec2 cover(vec2 uv) {
        float ra = res.x / res.y, ia = img.x / img.y;
        vec2 s = ra > ia ? vec2(1., ia / ra) : vec2(ra / ia, 1.);
        float top = .4 * (1. - s.y);
        return vec2((uv.x - .5) * s.x + .5, (uv.y - .5) * s.y + 1. - (top + s.y * .5));
      }
      void main() {
        vec2 uv = v;
        vec2 d = uv - mouse; d.x *= res.x / res.y;
        float dist = length(d);
        float wave = sin(dist * 38. - time * 5.) * exp(-dist * 5.5) * amp;
        vec2 off = (dist > .0001 ? d / dist : vec2(0.)) * wave * .022;
        off.y += sin(uv.x * 7. + time * 1.6) * scroll * .0016;
        off.x += sin(uv.y * 9. + time * 1.3) * scroll * .0008;
        float split = amp * .006 + abs(scroll) * .0004;
        float r = texture2D(t, cover(uv + off * 1.3) + vec2(split, 0.)).r;
        float g = texture2D(t, cover(uv + off)).g;
        float b = texture2D(t, cover(uv + off * .7) - vec2(split, 0.)).b;
        gl_FragColor = vec4(r, g, b, 1.);
      }`);
    if (!vs || !fs) return canvas.remove();
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return canvas.remove();
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(prog, n);
    const uRes = u('res'), uImg = u('img'), uMouse = u('mouse'), uAmp = u('amp'), uTime = u('time'), uScroll = u('scroll');

    let ready = false;
    const pic = new Image();
    pic.onload = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform2f(uImg, pic.naturalWidth, pic.naturalHeight);
      ready = true;
      canvas.style.visibility = '';
    };
    pic.src = $('img', frame).getAttribute('src');

    let mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, amp = 0, kick = 0, lx = null, ly = null, visible = true;
    window.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const nx = (e.clientX - r.left) / r.width, ny = 1 - (e.clientY - r.top) / r.height;
      if (lx !== null && nx > -0.15 && nx < 1.15 && ny > -0.15 && ny < 1.15) {
        kick = Math.min(1, kick + Math.hypot(e.clientX - lx, e.clientY - ly) / 110);
      }
      lx = e.clientX; ly = e.clientY; tmx = nx; tmy = ny;
    }, { passive: true });
    new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(frame);

    gsap.ticker.add((time) => {
      if (!visible || !ready) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(frame.clientWidth * dpr)), h = Math.max(1, Math.round(frame.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      mx += (tmx - mx) * 0.12; my += (tmy - my) * 0.12;
      kick *= 0.94;
      amp += (kick - amp) * 0.1;
      gl.uniform2f(uRes, w, h);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uAmp, amp);
      gl.uniform1f(uTime, time);
      gl.uniform1f(uScroll, gsap.utils.clamp(-60, 60, lenis?.velocity || 0));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }

  /* ---------- Variable weight that follows the cursor ---------- */
  function weightField(chars, isActive) {
    if (!chars.length) return;
    let mx = -1e4, my = -1e4;
    window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    const cur = chars.map(() => 500);
    gsap.ticker.add(() => {
      const box = chars[0].parentElement.getBoundingClientRect();
      if (box.bottom < -200 || box.top > window.innerHeight + 200) return;
      const on = isActive();
      chars.forEach((c, i) => {
        let target = 500;
        if (on) {
          const r = c.getBoundingClientRect();
          const d = Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2));
          target = 500 - 230 * Math.max(0, 1 - d / 340);
        }
        if (Math.abs(target - cur[i]) < 0.5) return;
        cur[i] += (target - cur[i]) * 0.14;
        c.style.fontWeight = cur[i].toFixed(0);
      });
    });
  }

  /* ---------- Late nights: flashlight ---------- */
  function initNight() {
    const stage = $('.night__stage');
    if (!stage) return;
    if (reduce) return stage.style.setProperty('--r', '4000px');
    const state = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45, r: 0, flick: 1 };
    let target = 0, visible = false, lastMove = 0, wander = 0;
    const radius = () => Math.max(150, Math.min(300, window.innerWidth * 0.19));
    const point = (cx, cy) => {
      const b = stage.getBoundingClientRect();
      state.tx = (cx - b.left) / b.width;
      state.ty = (cy - b.top) / b.height;
      lastMove = performance.now();
    };
    stage.addEventListener('pointermove', (e) => point(e.clientX, e.clientY));
    stage.addEventListener('pointerdown', (e) => point(e.clientX, e.clientY));
    stage.addEventListener('touchmove', (e) => point(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

    new IntersectionObserver(([en]) => {
      const was = visible;
      visible = en.isIntersecting;
      target = visible ? radius() : 0;
      if (visible && !was) {
        // the torch clicks on, a little unsure of itself
        gsap.timeline()
          .set(state, { flick: 0 })
          .to(state, { flick: 0.7, duration: 0.06 }, 0.25)
          .to(state, { flick: 0.1, duration: 0.05 })
          .to(state, { flick: 1, duration: 0.08 }, '+=0.12')
          .to(state, { flick: 0.6, duration: 0.04 }, '+=0.2')
          .to(state, { flick: 1, duration: 0.1 });
      }
    }, { threshold: 0.4 }).observe(stage);
    window.addEventListener('resize', () => visible && (target = radius()));

    gsap.ticker.add(() => {
      if (!visible && state.r < 1) return;
      if (performance.now() - lastMove > 2200) {
        wander += 0.007;
        state.tx = 0.5 + 0.3 * Math.sin(wander * 1.3);
        state.ty = 0.48 + 0.2 * Math.sin(wander * 2.1 + 1);
      }
      state.x += (state.tx - state.x) * 0.08;
      state.y += (state.ty - state.y) * 0.08;
      state.r += (target - state.r) * 0.06;
      stage.style.setProperty('--x', (state.x * 100).toFixed(2) + '%');
      stage.style.setProperty('--y', (state.y * 100).toFixed(2) + '%');
      stage.style.setProperty('--r', (state.r * state.flick).toFixed(1) + 'px');
    });
  }

  /* ---------- One more thing: scratch card ---------- */
  function initSecret() {
    const sec = $('.secret');
    if (!sec) return;
    const card = $('.secret__card', sec), cv = $('.secret__foil', sec), glare = $('.secret__glare', sec);
    const lines = $$('.secret__message p', sec);
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    let done = false, down = false, last = null, strokes = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function paint() {
      if (done) return;
      const w = card.clientWidth, h = card.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#2b2440');
      g.addColorStop(0.32, '#b9a5ef');
      g.addColorStop(0.5, '#efe6f7');
      g.addColorStop(0.68, '#9fcfe4');
      g.addColorStop(1, '#2b2440');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(20, 17, 15, .5)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255, 255, 255, .07)';
      ctx.lineWidth = 1;
      for (let k = -h; k < w; k += 5) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + h, h); ctx.stroke(); }
      for (let i = 0; i < (w * h) / 70; i++) {
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.09})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      }
      ctx.fillStyle = 'rgba(242, 236, 229, .94)';
      ctx.font = `500 ${Math.round(w * 0.13)}px Geist, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Scratch', w / 2, h / 2 - w * 0.075);
      ctx.fillText('me.', w / 2, h / 2 + w * 0.075);
      strokes = 0;
    }
    paint();
    document.fonts?.ready.then(() => strokes === 0 && paint());
    let rz;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(paint, 200); });

    const pos = (e) => {
      const b = cv.getBoundingClientRect();
      return { x: (e.clientX - b.left) * (card.clientWidth / b.width), y: (e.clientY - b.top) * (card.clientHeight / b.height) };
    };
    const scratch = (p) => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = '#000';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(42, card.clientWidth * 0.14);
      ctx.beginPath();
      ctx.moveTo((last || p).x, (last || p).y);
      ctx.lineTo(p.x + 0.01, p.y);
      ctx.stroke();
      last = p;
      if (++strokes % 10 === 0) measure();
    };
    const measure = () => {
      const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 29) { total++; if (data[i] < 50) clear++; }
      if (clear / total > 0.42) reveal();
    };

    cv.addEventListener('pointerdown', (e) => {
      if (done) return;
      down = true; last = null;
      cv.setPointerCapture?.(e.pointerId);
      scratch(pos(e));
    });
    cv.addEventListener('pointermove', (e) => {
      const b = card.getBoundingClientRect();
      glare.style.setProperty('--gx', e.clientX - b.left + 'px');
      glare.style.setProperty('--gy', e.clientY - b.top + 'px');
      if (down && !done) scratch(pos(e));
    });
    const up = () => { if (down && !done) measure(); down = false; last = null; };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    $('.secret__skip', sec).addEventListener('click', reveal);

    function reveal() {
      if (done) return;
      done = true;
      sec.classList.add('is-open');
      gsap.to(cv, { opacity: 0, duration: reduce ? 0 : 0.9, ease: 'power2.out', onComplete: () => (cv.style.pointerEvents = 'none') });
      gsap.to($('.secret__skip', sec), { opacity: 0, duration: 0.4, onComplete: (el) => $('.secret__skip', sec).setAttribute('hidden', '') });
      if (reduce) return gsap.set(lines, { opacity: 1 });
      gsap.fromTo(lines, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.28, ease: 'expo.out', delay: 0.3 });
      gsap.fromTo($('img', card), { scale: 1.12 }, { scale: 1, duration: 2, ease: 'expo.out' });
      const b = card.getBoundingClientRect();
      burst(b.left + b.width / 2, b.top + b.height / 2, { dots: 36, sparks: 18, dist: 0.45 });
    }
  }

  /* ---------- Close: press and hold the & ---------- */
  function initHold() {
    const btn = $('.close__amp');
    const hint = $('[data-hold-hint]');
    if (!btn) return;
    const prog = { v: 0 };
    let tween = null, holding = false;
    const draw = () => {
      btn.style.setProperty('--ring', (1 - prog.v).toFixed(4));
      btn.style.setProperty('--beat', (1.8 - prog.v * 1.5).toFixed(2) + 's');
      const j = prog.v * 2.2;
      btn.style.transform = `translate(${(Math.random() - 0.5) * j}px, ${(Math.random() - 0.5) * j}px) scale(${1 + prog.v * 0.28})`;
    };
    const start = (e) => {
      if (holding) return;
      e?.preventDefault?.();
      holding = true;
      tween?.kill();
      tween = gsap.to(prog, { v: 1, duration: 1.5 * (1 - prog.v), ease: 'none', onUpdate: draw, onComplete: fire });
    };
    const stop = () => {
      if (!holding) return;
      holding = false;
      tween?.kill();
      tween = gsap.to(prog, { v: 0, duration: 0.5, ease: 'power2.out', onUpdate: draw });
    };
    function fire() {
      holding = false;
      const b = btn.getBoundingClientRect();
      burst(b.left + b.width / 2, b.top + b.height / 2, { photos: reduce ? 0 : 16, dots: 60, sparks: 22, dist: 0.6 });
      hint.textContent = 'Again, if you like.';
      prog.v = 0;
      draw();
      btn.style.transform = '';
      gsap.fromTo(btn, { scale: 1.7 }, { scale: 1, duration: 1.4, ease: 'elastic.out(1, 0.35)', clearProps: 'scale' });
    }
    btn.addEventListener('pointerdown', start);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e);
    });
    btn.addEventListener('keyup', (e) => (e.key === ' ' || e.key === 'Enter') && stop());
    btn.addEventListener('blur', stop);
  }

  /* ---------- Particles, sparks and photographs flying out of a point ---------- */
  function burst(x, y, { photos = 0, dots = 20, sparks = 10, dist = 0.3 } = {}) {
    const fx = $('.fx');
    if (!fx) return;
    const span = Math.min(window.innerWidth, window.innerHeight) * dist;
    const add = (el) => (fx.appendChild(el), el);
    const pick = [...burstPhotos].sort(() => Math.random() - 0.5);

    for (let i = 0; i < photos; i++) {
      const img = add(new Image());
      img.className = 'fx__photo';
      img.alt = '';
      img.src = `assets/img/${pick[i % pick.length]}.jpg`;
      const a = (i / photos) * Math.PI * 2 + Math.random() * 0.5;
      const d = span * (0.7 + Math.random() * 0.8);
      gsap.set(img, { xPercent: -50, yPercent: -50, x, y, scale: 0.1, rotation: 0 });
      gsap.timeline({ onComplete: () => img.remove() })
        .to(img, { x: x + Math.cos(a) * d * 1.5, y: y + Math.sin(a) * d, scale: 0.75 + Math.random() * 0.5, rotation: (Math.random() - 0.5) * 36, duration: 1.2 + Math.random() * 0.4, ease: 'expo.out' })
        .to(img, { y: `+=${window.innerHeight * 0.5}`, rotation: `+=${(Math.random() - 0.5) * 40}`, opacity: 0, duration: 1.6, ease: 'power2.in' }, 1.6 + Math.random() * 0.6);
    }
    for (let i = 0; i < dots; i++) {
      const dot = add(document.createElement('i'));
      dot.className = 'fx__dot';
      const s = 3 + Math.random() * 7;
      dot.style.width = dot.style.height = s + 'px';
      if (Math.random() < 0.35) dot.style.background = 'var(--ink)';
      const a = Math.random() * Math.PI * 2, d = span * (0.2 + Math.random());
      gsap.set(dot, { x: x - s / 2, y: y - s / 2 });
      gsap.timeline({ onComplete: () => dot.remove() })
        .to(dot, { x: `+=${Math.cos(a) * d}`, y: `+=${Math.sin(a) * d}`, duration: 0.9 + Math.random() * 0.5, ease: 'expo.out' })
        .to(dot, { y: `+=${80 + Math.random() * 160}`, opacity: 0, duration: 1.1, ease: 'power1.in' }, 0.5 + Math.random() * 0.4);
    }
    for (let i = 0; i < sparks; i++) {
      const sp = add(document.createElement('i'));
      sp.className = 'fx__spark';
      const a = (i / sparks) * 360 + Math.random() * 12;
      const rad = (a * Math.PI) / 180, d = span * 0.35 * (0.6 + Math.random() * 0.6);
      gsap.set(sp, { x, y, rotation: a, scaleX: 0 });
      gsap.timeline({ onComplete: () => sp.remove() })
        .to(sp, { x: x + Math.cos(rad) * d, y: y + Math.sin(rad) * d, scaleX: 1, duration: 0.45, ease: 'expo.out' })
        .to(sp, { scaleX: 0, opacity: 0, duration: 0.35, ease: 'power2.in' }, 0.25);
    }
  }

  /* ---------- A small spark wherever you click ---------- */
  function initSparks() {
    if (reduce) return;
    document.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('.wall__viewport, .secret__foil, .close__amp, dialog, .night__stage')) return;
      burst(e.clientX, e.clientY, { dots: 0, sparks: 9, dist: 0.12 });
    });
  }

  /* ---------- Magnetic buttons ---------- */
  function initMagnetic() {
    if (!fine || reduce) return;
    $$('.btn, .nav__mark').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.35);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.45);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Password gate ---------- */
  function initGate() {
    const el = $('.gate');
    if (!GATE.hashes?.length || !el) {
      el?.remove();
      return Promise.resolve();
    }
    const KEY = 'love-gate';
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (GATE.hashes.includes(saved)) {
      el.remove();
      return Promise.resolve();
    }
    const form = $('.gate__form', el), input = $('.gate__input', el), err = $('.gate__error', el);
    $('[data-gate-hint]', el).textContent = GATE.hint;
    el.classList.add('is-on');
    root.classList.add('is-gated');
    if (fine) setTimeout(() => input.focus(), 50);
    return new Promise((resolve) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const word = input.value.toLowerCase().replace(/[\s.\-\/]/g, '');
        const h = word && sha256('love-template:' + word);
        if (h && GATE.hashes.includes(h)) {
          try { localStorage.setItem(KEY, h); } catch (e) {}
          input.blur();
          err.textContent = '';
          el.classList.add('is-leaving');
          root.classList.remove('is-gated');
          setTimeout(() => el.remove(), reduce ? 0 : 1100);
          resolve();
        } else {
          err.textContent = 'Not quite. Try again.';
          input.classList.remove('is-wrong');
          void input.offsetWidth;
          input.classList.add('is-wrong');
          input.select();
        }
      });
    });
  }

  // Small SHA-256 so the gate also works over plain http (crypto.subtle needs https)
  function sha256(str) {
    const ascii = unescape(encodeURIComponent(str));
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const max = 2 ** 32;
    let hash = [], k = [], n = 0, s = ascii;
    const comp = {};
    for (let c = 2; n < 64; c++) {
      if (!comp[c]) {
        for (let i = 0; i < 313; i += c) comp[i] = c;
        hash[n] = (c ** 0.5 * max) | 0;
        k[n++] = (c ** (1 / 3) * max) | 0;
      }
    }
    hash = hash.slice(0, 8);
    const bits = s.length * 8;
    s += '\x80';
    while ((s.length % 64) - 56) s += '\x00';
    const w = [];
    for (let i = 0; i < s.length; i++) w[i >> 2] |= s.charCodeAt(i) << (((3 - i) % 4) * 8);
    w[w.length] = (bits / max) | 0;
    w[w.length] = bits;
    for (let j = 0; j < w.length; ) {
      const m = w.slice(j, (j += 16));
      const old = hash;
      hash = hash.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = m[i - 15], w2 = m[i - 2], a = hash[0], e = hash[4];
        const t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
          (m[i] = i < 16 ? m[i] : (m[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + m[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    let out = '';
    for (let i = 0; i < 8; i++) for (let j = 3; j + 1; j--) { const b = (hash[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
    return out;
  }

  /* ---------- Days together (optional) ---------- */
  function sinceCounter() {
    if (!TOGETHER_SINCE) return;
    const el = document.querySelector('[data-since]');
    const start = new Date(TOGETHER_SINCE + 'T00:00:00');
    if (isNaN(start)) return;
    // count calendar days, so daylight-saving changes can't add or drop one
    const now = new Date();
    const days = Math.round(
      (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
        Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 864e5
    );
    el.textContent = `${days.toLocaleString('en')} days, and counting.`;
    el.hidden = false;
  }
})();
