/* ============================================================
   ANIMACIONES AL HACER SCROLL — GSAP 3.12.5 + ScrollTrigger
   Interruptor: pon false para desactivar todo (la invitación queda
   estática y completa, como antes).
   ============================================================ */
const ANIMACIONES_ACTIVAS = true;

(function () {
  'use strict';
  // Cualquier salida temprana también quita la pantalla de apertura (js/escenas.js)
  const FX = window.XVFx || null;
  const bail = () => { if (FX) FX.skipIntro(); };
  if (!ANIMACIONES_ACTIVAS) return bail();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return bail();   // todo visible, sin animar
  if (!window.gsap || !window.ScrollTrigger) return bail();                           // CDN caído: sin animaciones
  if (performance.now() > 6000) return bail();                                        // CDN llegó tarde: no re-animar

  const root = document.documentElement;
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  const conn = navigator.connection || {};
  const lowEnd = !!conn.saveData ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  const lite = mobile || lowEnd;
  const D = mobile ? 0.72 : 1;               // duraciones más cortas en celular

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const touched = new Set();                 // para restaurar todo si algo falla

  /* Anima elementos (desde -> hasta) al entrar en pantalla, una sola vez.
     El estado inicial oculto lo pone GSAP (inline), nunca el CSS. */
  const CLEAR = 'transform,opacity,willChange,filter,clipPath,--d';
  function reveal(targets, from, to, trigger, opts) {
    const els = gsap.utils.toArray(targets);
    if (!els.length) return null;
    opts = opts || {};
    els.forEach(e => { touched.add(e); e.style.transition = 'none'; });
    return gsap.fromTo(els, from, Object.assign({
      duration: 0.9 * D, ease: 'power3.out', overwrite: 'auto'
    }, to, {
      scrollTrigger: { trigger: trigger || els[0], start: opts.start || 'top 86%', once: true },
      onStart() { els.forEach(e => { e.style.willChange = 'transform, opacity'; }); },
      onComplete() {
        gsap.set(els, { clearProps: CLEAR });
        els.forEach(e => { e.style.transition = ''; });
      }
    }));
  }

  /* Ornamento: líneas que se dibujan + iconos que aparecen */
  function orn(el) {
    if (!el) return;
    reveal(el, { opacity: 0, '--d': 0 }, { opacity: 1, '--d': 1, duration: 1.1 * D, ease: 'power2.out' }, el, { start: 'top 90%' });
    if (!el.classList.contains('orn--feather')) {
      reveal($$('svg', el), { scale: 0.2, rotation: -30, opacity: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: 0.8 * D, stagger: 0.12, ease: 'back.out(2)' }, el, { start: 'top 90%' });
    }
  }

  function bar(el, trigger) {
    reveal(el, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.8 * D, ease: 'power2.out' }, trigger || el, { start: 'top 92%' });
  }

  function header(sec) {
    const h = $('.section-header', sec);
    if (!h) return;
    orn($('.orn', h));
    reveal($('.s-pre', h), { y: 18, opacity: 0 }, { y: 0, opacity: 1, delay: 0.1 }, h);
    const t = $('.s-title', h);
    if (!(FX && FX.title(t, h))) {     // revelado por palabras (escenas.js); si está apagado, el de siempre
      const tFrom = { y: 26, opacity: 0, scale: 0.94 };
      const tTo   = { y: 0, opacity: 1, scale: 1, duration: 1.1 * D, delay: 0.2 };
      if (!lite) { tFrom.filter = 'blur(5px)'; tTo.filter = 'blur(0px)'; }   // desenfoque solo en títulos, solo en escritorio
      reveal(t, tFrom, tTo, h);
    }
    bar($('.gold-bar', h), h);
  }

  /* Dibuja los trazos de un SVG (stroke-dashoffset) */
  function drawStrokes(shapes, trigger, duration) {
    const items = shapes.filter(s => s.getTotalLength && s.getTotalLength() > 0);
    if (!items.length) return;
    items.forEach(s => {
      const len = Math.ceil(s.getTotalLength());
      s.style.strokeDasharray = len;
      s.style.strokeDashoffset = len;
      touched.add(s);
    });
    gsap.to(items, {
      strokeDashoffset: 0, duration: duration * D, ease: 'power2.inOut', stagger: 0.08,
      scrollTrigger: { trigger, start: 'top 86%', once: true },
      onComplete() { gsap.set(items, { clearProps: 'strokeDasharray,strokeDashoffset' }); }
    });
  }

  /* ---------- Portada ---------- */
  function splitChars(el) {
    const chars = [];
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    text.split(' ').forEach((w, i, arr) => {
      const word = document.createElement('span');
      word.className = 'sp-word';
      Array.from(w.normalize('NFC')).forEach(c => {
        const s = document.createElement('span');
        s.className = 'sp-char';
        s.textContent = c;
        word.appendChild(s);
        chars.push(s);
      });
      el.appendChild(word);
      if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return chars;
  }

  function hero() {
    const pre = $('.hero-pre'), xv = $('.hero-xv'), name = $('.hero-name');
    const sep = $('.hero-sep'), lines = $$('.hero-sep-line'), icon = $('.hero-sep-icon');
    const date = $('.hero-date'), cta = $('.hero-cta'), cds = $$('.cd-item');
    if (!name) return;

    name.setAttribute('aria-label', name.textContent.replace(/\s+/g, ' ').trim());
    const chars = $$('[data-xv]', name).reduce((a, s) => a.concat(splitChars(s)), []);
    const glint = document.createElement('span');
    glint.className = 'hero-glint';
    glint.setAttribute('aria-hidden', 'true');
    glint.textContent = '✦';
    name.appendChild(glint);

    const all = [pre, xv, sep, date, cta].concat(chars, lines, cds, [icon, glint]).filter(Boolean);
    all.forEach(e => touched.add(e));
    [pre, xv, sep, date, cta].forEach(e => { if (e) e.style.transition = 'none'; });

    // Si hay pantalla de apertura, la entrada de la portada espera a que el sobre se abra
    const wait = !!(FX && FX.introPending());
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.1, paused: wait });
    if (wait) FX.whenOpen(() => tl.play());
    tl.fromTo(pre, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 * D }, 0.1)
      .fromTo(xv, { y: 30, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 1.1 * D }, 0.3)
      .fromTo(chars, { y: 18, opacity: 0, scale: 0.85, rotation: 3 },
        { y: 0, opacity: 1, scale: 1, rotation: 0, duration: 0.7 * D, stagger: (mobile ? 0.03 : 0.045) }, 0.8 * D);

    const nameEnd = 0.8 * D + chars.length * (mobile ? 0.03 : 0.045);
    const w = name.clientWidth;
    tl.fromTo(glint, { x: w * 0.12, opacity: 0, scale: 0.4, rotation: 0 },
      { x: w * 0.88, opacity: 1, scale: 1.1, rotation: 180, duration: 0.9 * D, ease: 'power1.inOut' }, nameEnd - 0.2)
      .to(glint, { opacity: 0, scale: 0.3, duration: 0.35 * D, ease: 'power1.in' }, '>-0.25')
      .fromTo(sep, { opacity: 0 }, { opacity: 1, duration: 0.4 * D }, nameEnd - 0.1)
      .fromTo(lines, { scaleX: 0 }, { scaleX: 1, duration: 0.8 * D }, '<')
      .fromTo(icon, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.7 * D, ease: 'back.out(2.4)' }, '<0.1')
      .fromTo(date, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 * D }, '>-0.2')
      .fromTo(cta, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 * D, onComplete() { cta.style.transition = ''; } }, '>-0.3')
      .fromTo(cds, { y: 22, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.7 * D, stagger: 0.1,
        onComplete() { gsap.set(cds, { clearProps: 'transform,opacity' }); } }, '<0.1');
    tl.eventCallback('onComplete', () => { [pre, xv, sep, date].forEach(x => { x.style.transition = ''; }); });
    petals();
  }

  /* Pétalos: muy pocos, en pausa cuando la portada no se ve */
  function petals() {
    if (lowEnd) return;
    const hero = $('#hero');
    const n = mobile ? 4 : 7;
    const box = document.createElement('div');
    box.className = 'petals';
    box.setAttribute('aria-hidden', 'true');
    const tweens = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'petal p' + (i % 3);
      p.style.left = rnd(4, 94) + '%';
      const s = rnd(0.7, 1.25);
      box.appendChild(p);
      gsap.set(p, { y: '-6vh', rotation: rnd(0, 360), scale: s });
      const fall = gsap.to(p, { y: '108vh', duration: rnd(10, 16), ease: 'none', repeat: -1, paused: true });
      fall.progress(Math.random());
      tweens.push(fall,
        gsap.to(p, { x: rnd(-34, 34), duration: rnd(2.5, 4), ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true }),
        gsap.to(p, { rotation: '+=360', duration: rnd(6, 10), ease: 'none', repeat: -1, paused: true }));
    }
    hero.insertBefore(box, $('.hero-content'));
    const fin = gsap.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 2, delay: 2.2, paused: !!(FX && FX.introPending()) });
    if (FX) FX.whenOpen(() => fin.play());
    const set = on => {
      tweens.forEach(t => on ? t.resume() : t.pause());
      $$('.petal', box).forEach(p => { p.style.willChange = on ? 'transform' : ''; });
    };
    ScrollTrigger.create({
      // activos mientras la portada se ve (incluida la escena fijada, que alarga su permanencia)
      trigger: hero, start: 0,
      end: () => { const p = ScrollTrigger.getAll().find(t => t.pin === hero); return (p ? p.end : 0) + hero.offsetHeight; },
      onToggle: s => set(s.isActive),
      onRefresh: s => set(s.isActive)
    });
  }

  /* ---------- Secciones ---------- */
  function frase() {
    const sec = $('#frase'); if (!sec) return;
    orn($('.orn', sec));
    const q = $('.quote-block', sec);
    reveal(q, { y: 34, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1.2 * D }, q, { start: 'top 82%' });
    reveal($$('.quote-mark', q), { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8 * D, stagger: 0.5, delay: 0.3, ease: 'back.out(2)' }, q, { start: 'top 82%' });
    reveal($('.quote-text', q), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 1 * D, delay: 0.35 }, q, { start: 'top 82%' });
  }

  function padres() {
    const sec = $('#padres'); if (!sec) return;
    const blk = $('.padres-block', sec);
    orn($('.orn', sec));
    reveal($('.padres-intro', sec), { y: 22, opacity: 0 }, { y: 0, opacity: 1, delay: 0.1 }, blk, { start: 'top 80%' });
    reveal($$('.padres-nombre', sec), { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.18, delay: 0.3 }, blk, { start: 'top 75%' });
  }

  function cuenta() {
    const sec = $('#cuenta-regresiva'); if (!sec) return;
    orn($('.orn', sec));
    reveal($('.cr-fecha', sec), { y: 18, opacity: 0 }, { y: 0, opacity: 1, delay: 0.1 }, sec, { start: 'top 70%' });
    reveal($$('.cr-item', sec), { y: 30, opacity: 0, scale: 0.8, rotation: -6 },
      { y: 0, opacity: 1, scale: 1, rotation: 0, stagger: 0.12, duration: 0.9 * D, ease: 'back.out(1.7)', delay: 0.25 }, $('.cr-circles', sec), { start: 'top 88%' });

    // Si el flip de escenas.js está activo, él se encarga de voltear los dígitos
    if (FX && FX.flipOn) return;
    // Giro corto de cada cifra al cambiar (solo mientras la sección está en pantalla)
    let visible = false;
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: s => { visible = s.isActive; } });
    ['cr-days', 'cr-hours', 'cr-minutes', 'cr-seconds'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      let prev = el.textContent;
      new MutationObserver(() => {
        const v = el.textContent;
        if (v === prev) return;
        prev = v;
        if (!visible) return;
        gsap.fromTo(el, { rotationX: -90, opacity: 0, transformPerspective: 400 },
          { rotationX: 0, opacity: 1, duration: 0.45 * D, ease: 'back.out(1.8)', overwrite: true,
            onComplete() { gsap.set(el, { clearProps: 'transform,opacity' }); } });
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  function detalles() {
    const sec = $('#detalles'); if (!sec) return;
    $$('.event-card', sec).forEach((card, i) => {
      const sign = i % 2 ? 1 : -1;
      reveal(card, { y: 56, opacity: 0, rotation: 1.6 * sign, scale: 0.97 },
        { y: 0, opacity: 1, rotation: 0, scale: 1, duration: 1.05 * D }, card, { start: 'top 85%' });
      const own = FX && FX.title($('.event-card-title', card), card);
      reveal($$((own ? '' : '.event-card-title, ') + '.event-card-date, .event-card-time, .event-card-venue, .event-card-address, .btn-outline-pill', card),
        { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.7 * D, delay: 0.3 }, card, { start: 'top 80%' });
      const svg = $('.event-card-icon svg', card);
      if (svg) {
        reveal(svg, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.3 }, card, { start: 'top 80%' });
        drawStrokes($$('path, line, rect', svg), card, 1.6);
      }
      bar($('.event-card-sep', card), card);
    });
  }

  function galeria() {
    const sec = $('#galeria'); if (!sec) return;
    header(sec);
    $$('.gallery-item', sec).forEach((it, i) => {
      const d = (i % 2) * 0.12;
      reveal(it, { y: 46, opacity: 0, scale: 0.93 }, { y: 0, opacity: 1, scale: 1, duration: 1 * D, delay: d }, it, { start: 'top 88%' });
      const img = $('img', it);
      if (img) reveal(img, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3 * D, ease: 'power3.inOut', delay: d + 0.1 }, it, { start: 'top 88%' });
    });
  }

  function itinerario() {
    const sec = $('#itinerario'); if (!sec) return;
    header(sec);
    const tl = $('.timeline', sec);
    if (tl) {
      const line = document.createElement('div');
      line.className = 'tl-line';
      line.setAttribute('aria-hidden', 'true');
      tl.insertBefore(line, tl.firstChild);
      gsap.fromTo(line, { scaleY: 0, xPercent: -50 }, {
        scaleY: 1, xPercent: -50, ease: 'none',
        scrollTrigger: {
          trigger: tl, start: 'top 70%', end: 'bottom 65%', scrub: 0.6,
          onToggle: s => { line.style.willChange = s.isActive ? 'transform' : ''; }
        }
      });
    }
    $$('.tl-item', sec).forEach((it, i) => {
      const dx = mobile ? 0 : (i % 2 === 0 ? -30 : 30);
      reveal(it, { opacity: 0, x: dx, y: mobile ? 22 : 12 }, { opacity: 1, x: 0, y: 0, duration: 0.9 * D }, it, { start: 'top 86%' });
      reveal($('.tl-dot', it), { scale: 0, rotation: -90 }, { scale: 1, rotation: 45, duration: 0.8 * D, ease: 'back.out(2.2)', delay: 0.1 }, it, { start: 'top 86%' });
    });
  }

  function ola() {
    const w = $('.wave-sep'); if (!w) return;
    reveal($('svg', w), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2 * D }, w, { start: 'top 95%' });
    const paths = $$('path', w);
    drawStrokes(paths.slice(2), w, 2.2);
  }

  function confirmar() {
    const sec = $('#confirmar'); if (!sec) return;
    header(sec);
    reveal($('.confirm-text', sec), { y: 18, opacity: 0 }, { y: 0, opacity: 1, delay: 0.15 }, $('.confirm-text', sec), { start: 'top 90%' });
    const btns = $$('.btn-calendar, .btn-share, .btn-pink', sec);
    reveal(btns, { y: 22, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, stagger: 0.12, duration: 0.8 * D, delay: 0.2 }, btns[0], { start: 'top 92%' });

    const wa = $('.btn-pink', sec);
    if (wa) {
      ScrollTrigger.create({
        trigger: wa, start: 'top bottom', end: 'bottom top',
        onToggle: s => wa.classList.toggle('is-pulsing', s.isActive)
      });
      // Destellos al tocar "Confirmar por WhatsApp" (no interfiere con el enlace)
      let layer = null;
      wa.addEventListener('click', e => {
        if (FX && FX.canConfetti) {          // confeti en canvas (escenas.js): no toca el enlace
          const r = wa.getBoundingClientRect();
          FX.burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, 'wa');
          return;
        }
        if (lowEnd) return;
        if (!layer) {
          layer = document.createElement('div');
          layer.className = 'fx-layer';
          layer.setAttribute('aria-hidden', 'true');
          document.body.appendChild(layer);
        }
        const r = wa.getBoundingClientRect();
        const cx = e.clientX || r.left + r.width / 2, cy = e.clientY || r.top + r.height / 2;
        const n = mobile ? 9 : 16;
        for (let i = 0; i < n; i++) {
          const b = document.createElement('span');
          b.className = 'fx-bit c' + (1 + (i % 3)) + (i % 4 === 3 ? ' petal' : '');
          if (!b.classList.contains('petal')) b.textContent = '✦';
          b.style.left = cx + 'px'; b.style.top = cy + 'px';
          layer.appendChild(b);
          const a = Math.random() * Math.PI * 2, dist = 50 + Math.random() * (mobile ? 70 : 110);
          const t = gsap.timeline({ onComplete: () => b.remove() });
          t.fromTo(b, { x: 0, y: 0, scale: 0.3, opacity: 1, rotation: 0 },
            { x: Math.cos(a) * dist, y: Math.sin(a) * dist - 20, scale: 0.8 + Math.random() * 0.9, rotation: Math.random() * 360, duration: 0.6, ease: 'power2.out' })
           .to(b, { y: '+=80', opacity: 0, duration: 0.9, ease: 'power1.in' }, '-=0.1');
        }
      });
    }
  }

  function pie() {
    const f = $('footer'); if (!f) return;
    reveal($$('.footer-name, .footer-date, .footer-tagline', f), { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.15, duration: 0.9 * D }, f, { start: 'top 92%' });
  }

  /* ---------- Arranque con red de seguridad ---------- */
  /* Recalcula ScrollTrigger (agrupado) tras cargar imágenes/fuentes y al girar o redimensionar.
     Los bloques de escenas.js usan gsap.matchMedia: se reconstruyen solos al cambiar la orientación. */
  let rt = 0;
  const queueRefresh = ms => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), ms || 150); };
  let lastW = innerWidth;
  const onSize = () => { if (innerWidth !== lastW) { lastW = innerWidth; queueRefresh(250); } };   // ignora la barra de URL del celular (solo cambia el alto)

  root.classList.add('anim-on');
  try {
    const ctx = { gsap, ScrollTrigger, mobile, lowEnd, lite, D, queueRefresh };
    if (FX) FX.init(ctx);                        // apertura (sobre), flip y confeti
    hero(); frase(); padres(); cuenta(); detalles(); galeria(); itinerario(); ola(); confirmar(); pie();
    if (FX) FX.scroll(ctx);                      // escena fijada, parallax, separadores, galería con profundidad
    if (document.readyState === 'complete') queueRefresh(100);
    else window.addEventListener('load', () => queueRefresh(100), { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => queueRefresh(50));
    $$('img').forEach(i => { if (!i.complete) i.addEventListener('load', () => queueRefresh(200), { once: true }); });
    window.addEventListener('resize', onSize, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(onSize, 350), { passive: true });
  } catch (err) {
    // Si algo falla: se deshace todo y vuelve el sistema anterior (CSS), con todo visible.
    window.removeEventListener('resize', onSize);
    if (FX) { try { FX.destroy(); } catch (e) { /* ignora */ } }
    root.classList.remove('anim-on');
    ScrollTrigger.getAll().forEach(t => t.kill());
    gsap.globalTimeline.clear();
    touched.forEach(e => {
      gsap.set(e, { clearProps: CLEAR + ',strokeDasharray,strokeDashoffset' });
      e.style.transition = '';
    });
    $$('.petals, .hero-glint, .tl-line').forEach(e => e.remove());
    console.warn('[animaciones] desactivadas por error:', err);
  }
})();
