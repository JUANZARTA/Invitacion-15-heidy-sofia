/* ============================================================
   CONFIGURACIÓN — cambiá solo este bloque, se actualiza todo
   ============================================================ */
const XV = {
  name:      'Heidy Sofía Ortega Alban',
  nameFirst: 'Heidy Sofía',
  nameLast:  'Ortega Alban',
  nameShort: 'Heli',
  phone:     '573209635519',
  eventDate: new Date('2026-12-26T19:00:00'),
};

// Inyecta el nombre en todos los elementos marcados
document.title = `XV Años · ${XV.name}`;
document.querySelectorAll('[data-xv="name"]').forEach(el => el.textContent = XV.name);
document.querySelectorAll('[data-xv="name-first"]').forEach(el => el.textContent = XV.nameFirst);
document.querySelectorAll('[data-xv="name-last"]').forEach(el => el.textContent = XV.nameLast);
document.querySelectorAll('[data-xv="name-short"]').forEach(el => el.textContent = XV.nameShort);
const _waMsg = encodeURIComponent(`Hola! Confirmo mi asistencia a los XV Años de ${XV.nameShort} 🌸`);
document.querySelectorAll('[data-xv-wa]').forEach(el => {
  el.href = `https://wa.me/${XV.phone}?text=${_waMsg}`;
});

/* ============================================================
   MÚSICA
   Los navegadores bloquean autoplay con sonido sin interacción.
   Solución: arranca silenciado (siempre permitido), se activa
   con el primer gesto del usuario sin que lo note.
   ============================================================ */
const musicBtn = document.getElementById('music-btn');
const bgMusic  = document.getElementById('bg-music');

window.addEventListener('load', () => {
  if (!bgMusic) return;

  bgMusic.volume = 0.65;
  bgMusic.muted  = true;

  bgMusic.play().then(() => {
    musicBtn.classList.add('playing');
    const unmute = () => { bgMusic.muted = false; };
    ['click', 'touchstart', 'scroll', 'keydown'].forEach(e =>
      document.addEventListener(e, unmute, { once: true, passive: true })
    );
  }).catch(() => {
    const startOnClick = () => {
      bgMusic.muted = false;
      bgMusic.play().then(() => musicBtn.classList.add('playing')).catch(() => {});
    };
    document.addEventListener('click', startOnClick, { once: true });
    document.addEventListener('touchstart', startOnClick, { once: true });
  });
});

musicBtn.addEventListener('click', () => {
  if (!bgMusic) return;
  bgMusic.muted = false;
  if (bgMusic.paused) {
    bgMusic.play().catch(() => {});
    musicBtn.classList.remove('paused');
    musicBtn.classList.add('playing');
  } else {
    bgMusic.pause();
    musicBtn.classList.remove('playing');
    musicBtn.classList.add('paused');
  }
});

/* ============================================================
   NAVBAR
   ============================================================ */
const navbar    = document.getElementById('navbar');
const hamburger = document.getElementById('nav-hamburger');
const drawer    = document.getElementById('nav-drawer');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  drawer.classList.toggle('open');
  document.body.style.overflow = drawer.classList.contains('open') ? 'hidden' : '';
});

drawer.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    hamburger.classList.remove('open');
    drawer.classList.remove('open');
    document.body.style.overflow = '';
  });
});

/* ============================================================
   COUNTDOWN
   ============================================================ */
const EVENT_DATE = XV.eventDate;
const cdDays     = document.getElementById('cd-days');
const cdHours    = document.getElementById('cd-hours');
const cdMinutes  = document.getElementById('cd-minutes');
const cdSeconds  = document.getElementById('cd-seconds');

const crDays     = document.getElementById('cr-days');
const crHours    = document.getElementById('cr-hours');
const crMinutes  = document.getElementById('cr-minutes');
const crSeconds  = document.getElementById('cr-seconds');

function pad(n) { return String(n).padStart(2, '0'); }

function animateFlip(el, newVal) {
  if (el.textContent === newVal) return;
  el.classList.add('flip-out');
  setTimeout(() => {
    el.textContent = newVal;
    el.classList.remove('flip-out');
    el.classList.add('flip-in');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('flip-in')));
  }, 140);
}

function tick() {
  const diff = EVENT_DATE - Date.now();
  if (diff <= 0) {
    document.querySelector('.countdown-wrapper').innerHTML =
      '<p style="font-family:var(--ff-script);font-size:2rem;color:#fff;letter-spacing:.1em">¡Hoy es el gran día! ✨</p>';
    return;
  }
  const days    = pad(Math.floor(diff / 86400000));
  const hours   = pad(Math.floor((diff % 86400000) / 3600000));
  const minutes = pad(Math.floor((diff % 3600000)  / 60000));
  const seconds = pad(Math.floor((diff % 60000)    / 1000));

  animateFlip(cdDays,    days);
  animateFlip(cdHours,   hours);
  animateFlip(cdMinutes, minutes);
  animateFlip(cdSeconds, seconds);

  if (crDays)    crDays.textContent    = days;
  if (crHours)   crHours.textContent   = hours;
  if (crMinutes) crMinutes.textContent = minutes;
  if (crSeconds) crSeconds.textContent = seconds;
}
tick();
setInterval(tick, 1000);

/* ============================================================
   SCROLL REVEAL
   ============================================================ */
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ============================================================
   GALLERY LIGHTBOX
   ============================================================ */
// TODO foto: si cambian los nombres de archivo en la galería, actualizar también esta lista
const GALLERY_SRCS = [
  'img/fotos/vestido-menta.jpg',
  'img/fotos/vestido-menta.jpg',
  'img/fotos/vestido-menta.jpg',
  'img/fotos/vestido-menta.jpg',
];

let lbIndex    = 0;
const lightbox = document.getElementById('lightbox');
const lbImg    = document.getElementById('lb-img');

function openLightbox(idx) {
  lbIndex = ((idx % GALLERY_SRCS.length) + GALLERY_SRCS.length) % GALLERY_SRCS.length;
  lbImg.src = GALLERY_SRCS[lbIndex];
  lightbox.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  lightbox.classList.remove('active');
  document.body.style.overflow = '';
}

document.querySelectorAll('.gallery-item').forEach((item, i) => {
  item.addEventListener('click', () => openLightbox(i));
});
document.getElementById('lb-close').addEventListener('click', closeLightbox);
document.getElementById('lb-prev').addEventListener('click', () => openLightbox(lbIndex - 1));
document.getElementById('lb-next').addEventListener('click', () => openLightbox(lbIndex + 1));
lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', e => {
  if (!lightbox.classList.contains('active')) return;
  if (e.key === 'Escape')     closeLightbox();
  if (e.key === 'ArrowLeft')  openLightbox(lbIndex - 1);
  if (e.key === 'ArrowRight') openLightbox(lbIndex + 1);
});

/* ============================================================
   SMOOTH SCROLL
   ============================================================ */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' });
  });
});
