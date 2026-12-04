/* ============================================================
   ESCENAS — apertura, escena fijada, parallax, flip, confeti
   y transiciones. Un interruptor por bloque: pon false para
   apagarlo (el resto sigue funcionando y la invitación queda completa).
   Lo arranca js/animaciones.js (después de GSAP) llamando a XVFx.
   ============================================================ */
const APERTURA     = true;   // pantalla de apertura con sobre
const ESCENAS      = true;   // portada fijada con scroll (pin + scrub)
const PARALLAX     = true;   // flores/hojas/destellos al fondo de las secciones
const FLIP         = true;   // cuenta regresiva tipo tablero
const CONFETI      = true;   // confeti y destellos en canvas
const TRANSICIONES = true;   // títulos por palabras, separadores florales, galería con profundidad

(function () {
  'use strict';
  const root = document.documentElement;
  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const noMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = navigator.connection || {};
  const lowEnd = !!conn.saveData ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);

  let C = null;                       // contexto que entrega animaciones.js
  const cleanups = [];                // deshacer todo si algo falla
  const openCbs = [];
  let introActive = false, introOpen = false;

  const api = window.XVFx = {
    flipOn: false,
    canConfetti: CONFETI && !noMotion,
    introPending() { return introActive && !introOpen; },
    whenOpen(fn) { if (introOpen || !introActive) fn(); else openCbs.push(fn); },
    skipIntro, init, scroll, title, burst, destroy
  };

  function fireOpen() {
    introOpen = true;
    openCbs.splice(0).forEach(f => { try { f(); } catch (e) { /* ignora */ } });
  }

  /* Quita el bloqueo y la pantalla de apertura (sin animar): para cualquier salida de emergencia */
  function skipIntro() {
    window.__xvNoIntro = 1;
    root.classList.remove('intro-on');
    const el = $('#intro');
    if (el) el.remove();
    $$('body > [inert]').forEach(n => n.removeAttribute('inert'));
    introActive = false;
    fireOpen();
  }
  if (!APERTURA || noMotion) skipIntro();

  /* ========================================================
     1. APERTURA
     ======================================================== */
  function intro() {
    const el = $('#intro');
    if (!APERTURA || noMotion || window.__xvNoIntro || !el || !root.classList.contains('intro-on')) { skipIntro(); return; }
    const g = C.gsap, btn = $('#intro-btn', el);
    window.__xvIntro = true;            // avisa al vigilante del <head> que todo va bien
    introActive = true;

    const siblings = $$('body > *').filter(n => n !== el && n.tagName !== 'SCRIPT');
    siblings.forEach(n => n.setAttribute('inert', ''));

    const ready = () => {
      if (!btn.disabled) return;
      btn.disabled = false;
      el.classList.add('is-ready');
      try { btn.focus({ preventScroll: true }); } catch (e) { /* ignora */ }
    };
    // El botón se habilita al terminar de cargar (así main.js ya escucha el primer toque y arranca la música)
    if (document.readyState === 'complete') ready();
    else { addEventListener('load', ready, { once: true }); setTimeout(ready, 3000); }

    // Un solo elemento enfocable: el Tab no escapa a la página de fondo
    const trap = e => { if (e.key === 'Tab') { e.preventDefault(); if (!btn.disabled) btn.focus(); } };
    document.addEventListener('keydown', trap);

    let done = false, opened = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', trap);
      fireOpen();
      siblings.forEach(n => n.removeAttribute('inert'));
      el.remove();
      root.classList.remove('intro-on');
      introActive = false;
      try { C.ScrollTrigger.refresh(); } catch (e) { /* ignora */ }
      const h = $('.hero-xv');
      if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }
    };
    cleanups.push(finish);

    btn.addEventListener('click', () => {
      if (opened || btn.disabled) return;
      opened = true;
      el.classList.add('is-opening');
      btn.setAttribute('aria-disabled', 'true');
      const failsafe = setTimeout(finish, 7000);
      try {
        const q = s => $(s, el);
        const flap = q('.env-flap'), seal = q('.env-seal'), letter = q('.env-letter');
        const body = q('.intro-body'), tap = q('.intro-tap'), head = $$('.intro-pre, .intro-xv, .intro-name', el);
        const tl = g.timeline({ defaults: { ease: 'power2.out' }, onComplete() { clearTimeout(failsafe); finish(); } });
        tl.to(tap, { opacity: 0, y: 10, duration: 0.3 }, 0)
          .to(head, { opacity: 0, y: -14, duration: 0.45, stagger: 0.04, ease: 'power1.in' }, 0)
          .to(seal, { scale: 0.5, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0)
          .to(flap, { rotationX: 180, duration: 0.9, ease: 'power2.inOut' }, 0.15)
          .set(flap, { zIndex: 1 }, 0.6)
          .call(() => {
            const r = (q('.env') || el).getBoundingClientRect();
            burst(r.left + r.width / 2, r.top + r.height * 0.4, 'open');
          }, null, 0.85)
          .to(letter, { yPercent: -72, duration: 0.95, ease: 'power3.out' }, 0.8)
          .call(fireOpen, null, 1.85)
          .to(body, { scale: 1.6, duration: 1.1, ease: 'power2.in' }, 1.7)
          .to(el, { opacity: 0, duration: 0.85, ease: 'power1.inOut' }, 1.95);
      } catch (e) { clearTimeout(failsafe); finish(); }
    });
  }

  /* ========================================================
     5. CONFETI — canvas propio, se detiene al terminar
     ======================================================== */
  const cf = { cv: null, cx: null, parts: [], raf: 0, last: 0, dpr: 1, cols: null };
  const mobileMQ = matchMedia('(max-width: 768px)');

  function cfColors() {
    if (!cf.cols) {
      const s = getComputedStyle(root);
      cf.cols = ['--mint', '--mint-deep', '--champagne', '--champagne-lt', '--white', '--mint-soft']
        .map(k => s.getPropertyValue(k).trim() || 'white');
    }
    return cf.cols;
  }
  function cfStop() {
    cancelAnimationFrame(cf.raf); cf.raf = 0; cf.parts.length = 0;
    if (cf.cv) { cf.cv.remove(); cf.cv = null; cf.cx = null; }
  }
  function cfStep(t) {
    const dt = Math.min(0.05, (t - cf.last) / 1000 || 0.016);
    cf.last = t;
    const cx = cf.cx, d = cf.dpr;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cf.cv.width, cf.cv.height);
    const k = Math.exp(-1.5 * dt);
    for (let i = cf.parts.length - 1; i >= 0; i--) {
      const p = cf.parts[i];
      p.age += dt;
      if (p.age >= p.life || p.y > cf.cv.height / d + 40) { cf.parts.splice(i, 1); continue; }
      p.vx *= k; p.vy = (p.vy + p.g * dt) * k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.wob += p.ws * dt;
      const fade = p.age > p.life * 0.7 ? 1 - (p.age - p.life * 0.7) / (p.life * 0.3) : 1;
      const c = Math.cos(p.rot) * d, s = Math.sin(p.rot) * d;
      cx.setTransform(c, s, -s, c, p.x * d, p.y * d);
      cx.globalAlpha = fade;
      cx.fillStyle = p.col;
      const z = p.size;
      if (p.shape === 0) { cx.fillRect(-z / 2, -z * 0.3 * Math.abs(Math.cos(p.wob)) - 0.5, z, z * 0.6 * Math.abs(Math.cos(p.wob)) + 1); }
      else if (p.shape === 1) { cx.beginPath(); cx.arc(0, 0, z * 0.35, 0, 6.2832); cx.fill(); }
      else {                                   // destello de 4 puntas
        const r = z * 0.8, q = z * 0.14;
        cx.beginPath();
        cx.moveTo(0, -r); cx.lineTo(q, -q); cx.lineTo(r, 0); cx.lineTo(q, q);
        cx.lineTo(0, r); cx.lineTo(-q, q); cx.lineTo(-r, 0); cx.lineTo(-q, -q);
        cx.closePath(); cx.fill();
      }
    }
    if (cf.parts.length) cf.raf = requestAnimationFrame(cfStep);
    else cfStop();                            // terminó: nada corriendo, nada en el DOM
  }
  function burst(x, y, kind) {
    if (!CONFETI || noMotion || document.hidden) return;
    try {
      const open = kind === 'open';
      let n = lowEnd ? 24 : (mobileMQ.matches ? 48 : 72);
      if (!open) n = Math.round(n * 0.75);
      if (!cf.cv) {
        cf.dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 1.5);
        const cv = document.createElement('canvas');
        cv.className = 'fx-canvas'; cv.setAttribute('aria-hidden', 'true');
        cv.width = Math.round(innerWidth * cf.dpr); cv.height = Math.round(innerHeight * cf.dpr);
        document.body.appendChild(cv);
        cf.cv = cv; cf.cx = cv.getContext('2d');
        if (!cf.cx) { cfStop(); return; }
      }
      const cols = cfColors(), sc = Math.max(0.7, Math.min(innerWidth, 900) / 900);
      for (let i = 0; i < n; i++) {
        const a = open ? -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15 : Math.random() * Math.PI * 2;
        const sp = (open ? 420 + Math.random() * 620 : 170 + Math.random() * 430) * sc;
        cf.parts.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (open ? 0 : 120),
          g: 620 + Math.random() * 380, size: 6 + Math.random() * 7,
          rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12, wob: Math.random() * 6, ws: 6 + Math.random() * 8,
          col: cols[(Math.random() * cols.length) | 0],
          shape: i % 3 === 2 ? 2 : (i % 7 === 0 ? 1 : 0),
          life: 1.5 + Math.random() * 1.1, age: 0
        });
      }
      if (!cf.raf) { cf.last = performance.now(); cf.raf = requestAnimationFrame(cfStep); }
    } catch (e) { cfStop(); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) cfStop(); });

  /* ========================================================
     4. FLIP — se engancha al cambio de texto de #cr-*
     ======================================================== */
  function flip() {
    if (!FLIP || noMotion || !document.body.animate) return;
    const IO = 'IntersectionObserver' in window;
    ['cr-days', 'cr-hours', 'cr-minutes', 'cr-seconds'].forEach(id => {
      const src = document.getElementById(id);
      if (!src || !src.parentNode) return;
      const circle = src.parentNode;
      const board = document.createElement('span');
      board.className = 'fl'; board.setAttribute('aria-hidden', 'true');
      let digits = [], vis = true;

      const mk = ch => {
        const d = document.createElement('span');
        d.className = 'fl-d';
        d.innerHTML = '<span class="fl-h fl-t"><b></b></span><span class="fl-h fl-b"><b></b></span>' +
                      '<span class="fl-h fl-t fl-ft"><b></b></span><span class="fl-h fl-b fl-fb"><b></b></span>';
        const bs = $$('b', d);
        const o = { el: d, st: bs[0], sb: bs[1], ft: bs[2], fb: bs[3], ch, an: [] };
        bs.forEach(b => { b.textContent = ch; });
        return o;
      };
      const flipTo = (o, ch) => {
        o.an.forEach(a => a.cancel()); o.an = [];
        o.sb.textContent = o.ch;                 // por si quedó una vuelta a medias
        const old = o.ch; o.ch = ch;
        o.st.textContent = ch; o.ft.textContent = old; o.fb.textContent = ch;
        o.el.classList.add('go');
        const a1 = o.ft.parentNode.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
        const a2 = o.fb.parentNode.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }], { duration: 260, delay: 200, easing: 'ease-out', fill: 'both' });
        a2.onfinish = () => { o.sb.textContent = ch; o.el.classList.remove('go'); a1.cancel(); a2.cancel(); };
        o.an = [a1, a2];
      };
      const render = (text, animate) => {
        text = text.trim();
        if (text.length !== digits.length) {
          digits.forEach(o => o.el.remove());
          digits = text.split('').map(mk);
          digits.forEach(o => board.appendChild(o.el));
          return;
        }
        text.split('').forEach((ch, i) => {
          const o = digits[i];
          if (o.ch === ch) return;
          if (animate) flipTo(o, ch);
          else { o.an.forEach(a => a.cancel()); o.an = []; o.el.classList.remove('go'); o.ch = ch; $$('b', o.el).forEach(b => { b.textContent = ch; }); }
        });
      };

      render(src.textContent, false);
      circle.appendChild(board);
      circle.classList.add('fl-on');
      const mo = new MutationObserver(() => render(src.textContent, vis && !document.hidden));
      mo.observe(src, { childList: true, characterData: true, subtree: true });
      let io = null;
      if (IO) { io = new IntersectionObserver(es => { vis = es[0].isIntersecting; }); io.observe(circle); }
      cleanups.push(() => { mo.disconnect(); if (io) io.disconnect(); board.remove(); circle.classList.remove('fl-on'); });
    });
    api.flipOn = true;
    cleanups.push(() => { api.flipOn = false; });
  }

  /* ========================================================
     6a. Títulos por palabras con desenfoque leve
     ======================================================== */
  function title(el, trigger) {
    if (!TRANSICIONES || !el || !C) return false;
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return false;
    const orig = el.innerHTML;
    const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = text;
    const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    const words = text.split(' ').map((w, i, a) => {
      const s = document.createElement('span'); s.className = 'tw'; s.textContent = w;
      vis.appendChild(s);
      if (i < a.length - 1) vis.appendChild(document.createTextNode(' '));
      return s;
    });
    el.textContent = ''; el.append(sr, vis);
    cleanups.push(() => { el.innerHTML = orig; });
    const blur = !C.lowEnd;
    const from = { y: 26, opacity: 0 }, to = { y: 0, opacity: 1, duration: 1.0 * C.D, stagger: 0.15, ease: 'power3.out' };
    if (blur) { from.filter = 'blur(5px)'; to.filter = 'blur(0px)'; }
    C.gsap.fromTo(words, from, Object.assign(to, {
      scrollTrigger: { trigger: trigger || el, start: 'top 86%', once: true },
      onStart() { words.forEach(w => { w.style.willChange = 'transform, opacity'; }); },
      onComplete() { C.gsap.set(words, { clearProps: 'transform,opacity,filter,willChange' }); }
    }));
    return true;
  }

  /* ========================================================
     2. ESCENA FIJADA — portada + detalles (pin con scrub)
     ======================================================== */
  function lead(t) {          // primera frase corta del mensaje real (hasta la primera coma pasada la palabra 9)
    const w = t.replace(/\s+/g, ' ').trim().split(' ');
    let n = Math.min(w.length, 18);
    for (let i = 9; i < w.length && i < 22; i++) { if (/[,;.]$/.test(w[i])) { n = i + 1; break; } }
    return w.slice(0, n).join(' ').replace(/[,;:.\s]+$/, '');
  }

  function escena() {
    if (!ESCENAS || C.lowEnd) return;
    const g = C.gsap, ST = C.ScrollTrigger;
    const hero = $('#hero'), content = $('.hero-content', hero || document);
    if (!hero || !content) return;
    const name = $('.hero-name', hero), xv = $('.hero-xv', hero), cd = $('.countdown-wrapper', hero), bg = $('.hero-bg', hero);
    const card = $('.event-card--next') || $$('.event-card').pop();
    // (si el título ya se partió en palabras, el texto real está en su .sr-only)
    const txt = (s, c) => { const n = $(s, c || document); if (!n) return ''; const r = $('.sr-only', n) || n; return r.textContent.replace(/\s+/g, ' ').trim(); };
    const data = {
      kick: card ? txt('.event-card-title', card) : '',
      quote: lead(txt('.quote-text')),
      date: card ? txt('.event-card-date', card) : '',
      time: card ? txt('.event-card-time', card) : '',
      venue: card ? txt('.event-card-venue', card) : ''
    };
    if (!name || !xv || !cd || !(data.date || data.time || data.venue)) return;

    const mm = g.matchMedia();
    cleanups.push(() => mm.revert());
    // Solo si el alto alcanza para que la portada completa quepa en una pantalla (si no, el pin recortaría el contenido)
    mm.add({ full: '(min-width: 769px) and (min-height: 800px)', short: '(max-width: 768px) and (min-height: 700px)' }, mc => {
      if (hero.offsetHeight > innerHeight + 2) return;
      const full = !!mc.conditions.full;
      const mk = (cls, t, tag) => { if (!t) return null; const e = document.createElement(tag || 'p'); e.className = 'scene-i ' + cls; e.textContent = t; return e; };
      const layer = document.createElement('div');
      layer.className = 'scene'; layer.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('div'); inner.className = 'scene-in';
      const orn = mk('scene-orn', '✦', 'span');
      const quote = mk('scene-quote', data.quote);
      [full ? mk('scene-kick', data.kick) : null, quote, quote ? orn : null,
       mk('scene-date', data.date), mk('scene-time', data.time), mk('scene-venue', data.venue)]
        .filter(Boolean).forEach(e => inner.appendChild(e));
      layer.appendChild(inner);
      const veil = document.createElement('div');
      veil.className = 'scene-veil'; veil.setAttribute('aria-hidden', 'true');
      hero.insertBefore(veil, content);
      hero.appendChild(layer);
      hero.classList.add('scene-on');

      let shift = 0;
      const place = () => {          // usa offsets (ignoran transform): seguro en cualquier momento
        const H = hero.offsetHeight, top0 = content.offsetTop;
        const nameBottom = top0 + name.offsetTop + name.offsetHeight;
        shift = Math.min(0, Math.max(H * 0.4 - nameBottom, 96 - (top0 + xv.offsetTop)));
        layer.style.top = Math.round(nameBottom + shift + 20) + 'px';
        layer.style.bottom = Math.round(H - cd.offsetTop + 12) + 'px';
        if (quote) { quote.style.display = ''; if (layer.scrollHeight > layer.clientHeight + 1) quote.style.display = 'none'; }
      };
      place();

      const fade = ['.hero-pre', '.hero-sep', '.hero-date', '.hero-cta'].map(s => $(s, hero)).filter(Boolean);
      const dist = () => Math.round(innerHeight * (full ? 2.6 : 1.7));
      const lines = $$('.scene-i', layer);
      const will = on => [bg, veil, content, layer].forEach(e => { if (e) e.style.willChange = on ? 'transform, opacity' : ''; });
      const tl = g.timeline({
        defaults: { ease: 'none', overwrite: 'auto' },
        scrollTrigger: {
          trigger: hero, start: 'top top', end: () => '+=' + dist(),
          pin: true, scrub: full ? 0.8 : 0.5, anticipatePin: 1,
          invalidateOnRefresh: true, refreshPriority: 10,
          onRefresh: place, onToggle: s => will(s.isActive)
        }
      });
      tl.to(bg, { scale: 1.18, yPercent: -3, duration: 7.5 }, 0)
        .to(veil, { opacity: 0.9, duration: 3.4 }, 0)
        // Estos elementos también los anima la entrada de la portada: valores de inicio explícitos
        // y arranque en 0.02 para no pisarla mientras el scroll está en 0.
        .fromTo(fade, { autoAlpha: 1, y: 0, immediateRender: false }, { autoAlpha: 0, y: -18, duration: 1.6, stagger: 0.12 }, 0.02)
        .to(content, { y: () => shift, duration: 2.4, ease: 'power1.inOut' }, 0);
      const blur = full;
      lines.forEach((e, i) => {
        const from = { autoAlpha: 0, y: 26 }, to = { autoAlpha: 1, y: 0, duration: 1.3, ease: 'power2.out' };
        if (blur) { from.filter = 'blur(6px)'; to.filter = 'blur(0px)'; }
        if (e === orn) { from.scale = 0.3; from.rotation = -90; to.scale = 1; to.rotation = 0; }
        tl.fromTo(e, from, to, 2.2 + i * 1.05);
      });
      tl.to({}, { duration: 1.2 }, 2.2 + lines.length * 1.05 + 0.4);
      C.queueRefresh(60);
      return () => { layer.remove(); veil.remove(); hero.classList.remove('scene-on'); will(false); C.queueRefresh(60); };
    });
  }

  /* ========================================================
     3. PARALLAX por capas (solo transform, muy lento)
     ======================================================== */
  // [símbolo, color, x%, y%, tamaño px, recorrido px, giro°]
  const PXD = {
    '#frase':            [['flower', 'px-w', 3, 8, 74, -70, 40], ['leaf', 'px-gl', 90, 62, 58, 80, -30], ['star', 'px-w', 82, 6, 26, -40, 90], ['flower', 'px-s', 70, 86, 52, 60, -50]],
    '#padres':           [['flower', 'px-m', 88, 10, 70, -60, 50], ['leaf', 'px-m', 2, 66, 60, 70, 25], ['star', 'px-g', 10, 14, 24, -35, 80], ['leaf', 'px-s', 84, 78, 46, -50, -20]],
    '#cuenta-regresiva': [['star', 'px-gl', 8, 18, 28, -50, 90], ['flower', 'px-d', 88, 22, 76, 70, -45], ['leaf', 'px-m', 4, 72, 56, -60, 30], ['star', 'px-gl', 86, 80, 22, 40, -90]],
    '#detalles':         [['leaf', 'px-m', 1, 12, 64, -80, 30], ['flower', 'px-m', 90, 40, 72, 90, -40], ['star', 'px-g', 6, 55, 24, 40, 90], ['flower', 'px-d', 2, 88, 58, -60, 50]],
    '#galeria':          [['flower', 'px-d', 88, 6, 74, -70, 45], ['leaf', 'px-w', 1, 40, 60, 80, -25], ['star', 'px-g', 90, 62, 26, -40, 90], ['flower', 'px-w', 4, 90, 56, 60, 40]],
    '#itinerario':       [['flower', 'px-m', 2, 10, 66, 70, -40], ['leaf', 'px-s', 90, 36, 58, -70, 30], ['star', 'px-g', 92, 8, 22, 35, 90], ['flower', 'px-d', 88, 84, 60, -60, -45]],
    '#confirmar':        [['leaf', 'px-m', 3, 16, 62, -70, 30], ['flower', 'px-w', 88, 30, 72, 80, -45], ['star', 'px-g', 10, 60, 24, 40, 90], ['flower', 'px-m', 4, 88, 56, -50, 40]]
  };

  function parallax() {
    if (!PARALLAX) return;
    const g = C.gsap, mm = g.matchMedia();
    cleanups.push(() => mm.revert());
    mm.add({ d: '(min-width: 769px)', m: '(max-width: 768px)' }, mc => {
      const small = !!mc.conditions.m;
      const per = C.lowEnd ? 1 : (small ? 2 : 4);
      const made = [];
      Object.keys(PXD).forEach(sel => {
        const sec = $(sel); if (!sec) return;
        const layer = document.createElement('div');
        layer.className = 'px-layer'; layer.setAttribute('aria-hidden', 'true');
        const icons = PXD[sel].slice(0, per).map(d => {
          const i = document.createElement('span');
          i.className = 'px-i ' + d[1];
          const s = Math.round(d[4] * (small ? 0.75 : 1));
          i.style.cssText = 'left:' + d[2] + '%;top:' + d[3] + '%;width:' + s + 'px;height:' + s + 'px';
          i.innerHTML = '<svg focusable="false"><use href="#i-' + d[0] + '"/></svg>';
          layer.appendChild(i);
          return { el: i, dy: d[5] * (small ? 0.7 : 1), rot: C.lowEnd ? 0 : d[6] };
        });
        sec.classList.add('px-host');
        sec.insertBefore(layer, sec.firstChild);
        made.push([sec, layer]);
        const tl = g.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true,
            onToggle: s => { icons.forEach(o => { o.el.style.willChange = s.isActive ? 'transform' : ''; }); }
          }
        });
        icons.forEach(o => tl.fromTo(o.el, { y: -o.dy / 2, rotation: -o.rot / 2 }, { y: o.dy / 2, rotation: o.rot / 2, duration: 1 }, 0));
      });
      return () => made.forEach(m => { m[1].remove(); m[0].classList.remove('px-host'); });
    });
  }

  /* ========================================================
     6b. Separadores florales que se dibujan + 6c. galería con profundidad
     ======================================================== */
  const SEP_HALF =
    '<path pathLength="1" d="M108 21C92 21 88 10 70 12 52 14 48 27 30 25 20 24 14 19 8 20"/>' +
    '<path pathLength="1" class="lf" d="M86 14C84 6 76 3 70 6 71 12 77 16 86 14Z"/>' +
    '<path pathLength="1" class="lf" d="M52 24C50 31 43 35 36 33 37 27 43 23 52 24Z"/>' +
    '<path pathLength="1" class="lf" d="M26 24C24 17 18 14 12 16 13 21 19 25 26 24Z"/>';
  const SEP_SVG =
    '<svg viewBox="0 0 240 40" focusable="false">' + SEP_HALF.replace(/^/, '<g>') + '</g>' +
    '<g transform="matrix(-1 0 0 1 240 0)">' + SEP_HALF + '</g><g class="fc">' +
    [0, 72, 144, 216, 288].map(a => '<path pathLength="1" transform="rotate(' + a + ' 120 20)" d="M120 20C113 12 114 3 120 1 126 3 127 12 120 20Z"/>').join('') +
    '<circle pathLength="1" cx="120" cy="20" r="2"/></g></svg>';

  function separadores() {
    if (!TRANSICIONES) return;
    const g = C.gsap;
    ['#padres', '#cuenta-regresiva', '#detalles', '#galeria', '#itinerario'].forEach(sel => {
      const sec = $(sel); if (!sec) return;
      const w = document.createElement('div');
      w.className = 'fl-sep'; w.setAttribute('aria-hidden', 'true');
      w.innerHTML = SEP_SVG;
      sec.insertBefore(w, sec.firstChild);
      cleanups.push(() => w.remove());
      const strokes = $$('path, circle', w);
      g.set(strokes, { strokeDasharray: 1, strokeDashoffset: 1 });
      const lf = $$('.lf', w);
      const tl = g.timeline({ scrollTrigger: { trigger: w, start: 'top 92%', once: true },
        onComplete() { g.set(strokes, { clearProps: 'strokeDasharray,strokeDashoffset' }); } });
      tl.to(strokes, { strokeDashoffset: 0, duration: 1.5 * C.D, ease: 'power2.inOut', stagger: 0.05 }, 0)
        .to(lf, { fillOpacity: 0.85, duration: 0.8 }, 0.9 * C.D);
    });
  }

  function galeria() {
    if (!TRANSICIONES) return;
    if (!(window.CSS && CSS.supports && CSS.supports('translate', '0 1px'))) return;
    const g = C.gsap, grid = $('.gallery-grid'), items = $$('.gallery-item');
    if (!grid || !items.length) return;
    const mm = g.matchMedia();
    cleanups.push(() => mm.revert());
    mm.add({ d: '(min-width: 769px)', m: '(max-width: 768px)' }, mc => {
      const K = mc.conditions.d ? [-18, 12, 20, -6] : [-7, -3, 3, 7];
      grid.classList.add('gal-depth');
      items.forEach((it, i) => {
        const k = K[i % K.length];
        const tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
          trigger: it, start: 'top bottom', end: 'bottom top', scrub: 0.8,
          onToggle: s => { it.style.willChange = s.isActive ? 'translate, scale' : ''; }
        } });
        tl.fromTo(it, { '--gy': -k }, { '--gy': k, duration: 1 }, 0)
          .fromTo(it, { '--gs': 0.955 }, { '--gs': 1, duration: 0.4 }, 0);
      });
      return () => { grid.classList.remove('gal-depth'); items.forEach(it => { it.style.removeProperty('--gy'); it.style.removeProperty('--gs'); it.style.willChange = ''; }); };
    });
  }

  /* ========================================================
     Entradas públicas (las llama animaciones.js dentro de su try/catch)
     ======================================================== */
  function init(ctx) { C = ctx; intro(); flip(); }
  function scroll(ctx) {
    C = ctx;
    escena(); parallax(); separadores(); galeria();
  }
  function destroy() {
    cleanups.splice(0).reverse().forEach(f => { try { f(); } catch (e) { /* ignora */ } });
    cfStop();
    skipIntro();
  }
})();
