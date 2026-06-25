/* ============================================================
   TechFix Solutions – Main JavaScript
   ============================================================ */

(function () {
  'use strict';

  // ===== CIRCUIT-LINE CANVAS ANIMATION =====
  const canvas = document.getElementById('circuitCanvas');
  const ctx = canvas.getContext('2d');
  let animFrameId;

  function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }

  // Circuit node/line particles
  const CYAN = 'rgba(46,134,171,';
  const WHITE = 'rgba(255,255,255,';
  const NUM_LINES = 18;
  const lines = [];

  function randomChoice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function createLine() {
    const startX = Math.random() < 0.5 ? 0 : Math.random() * canvas.width;
    const startY = Math.random() < 0.5 ? 0 : Math.random() * canvas.height;
    const dirs = [0, 90, 180, 270];
    return {
      x: startX, y: startY,
      segments: [],
      maxSegments: 4 + Math.floor(Math.random() * 5),
      segLen: 40 + Math.random() * 80,
      speed: 0.6 + Math.random() * 1.2,
      progress: 0,
      dir: randomChoice(dirs),
      alpha: 0,
      fadeIn: true,
      done: false,
      color: Math.random() > 0.65 ? WHITE : CYAN,
      width: Math.random() > 0.7 ? 1.5 : 0.8,
      dotRadius: 2 + Math.random() * 2,
    };
  }

  function initLines() {
    lines.length = 0;
    for (let i = 0; i < NUM_LINES; i++) {
      const l = createLine();
      l.progress = Math.random() * (l.maxSegments * l.segLen);
      lines.push(l);
    }
  }

  function stepLine(l) {
    if (l.done) return;

    // Fade in
    if (l.fadeIn) {
      l.alpha = Math.min(l.alpha + 0.018, 0.55);
      if (l.alpha >= 0.55) l.fadeIn = false;
    }

    const totalLen = l.maxSegments * l.segLen;
    l.progress += l.speed;

    if (l.progress >= totalLen) {
      // fade out
      l.alpha -= 0.012;
      if (l.alpha <= 0) {
        Object.assign(l, createLine());
        l.alpha = 0; l.fadeIn = true;
        l.segments = []; l.progress = 0;
      }
    }
  }

  function buildPath(l) {
    // Build segments from scratch each frame based on progress
    const segs = [];
    let px = l.x, py = l.y;
    let dir = l.dir;
    let rem = l.progress;
    let seg = 0;
    while (rem > 0 && seg < l.maxSegments) {
      const len = Math.min(rem, l.segLen);
      const rad = (dir * Math.PI) / 180;
      const ex = px + Math.cos(rad) * len;
      const ey = py + Math.sin(rad) * len;
      segs.push({ x1: px, y1: py, x2: ex, y2: ey });
      px = ex; py = ey;
      rem -= len;
      seg++;
      // Turn 90° randomly (left or right)
      const turns = [-90, 90];
      dir = (dir + randomChoice(turns) + 360) % 360;
      // Deterministic turn: use segment index as seed
      dir = ((l.dir + seg * 83) % 360);
      dir = Math.round(dir / 90) * 90;
    }
    return segs;
  }

  function drawLines() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle grid dots
    ctx.fillStyle = 'rgba(46,134,171,0.06)';
    const gs = 36;
    for (let gx = gs; gx < canvas.width; gx += gs) {
      for (let gy = gs; gy < canvas.height; gy += gs) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    lines.forEach(l => {
      stepLine(l);
      const segs = buildPath(l);
      if (!segs.length) return;

      const col = l.color + l.alpha + ')';
      ctx.strokeStyle = col;
      ctx.lineWidth = l.width;
      ctx.shadowColor = l.color + '0.8)';
      ctx.shadowBlur = l.width > 1 ? 6 : 3;

      segs.forEach((s, i) => {
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();

        // Node dot at junction
        if (i > 0) {
          ctx.beginPath();
          ctx.arc(s.x1, s.y1, l.dotRadius, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
        }
      });

      // Bright leading dot
      const last = segs[segs.length - 1];
      ctx.beginPath();
      ctx.arc(last.x2, last.y2, l.dotRadius + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = l.color + Math.min(l.alpha * 1.8, 0.9) + ')';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function animateCanvas() {
    drawLines();
    animFrameId = requestAnimationFrame(animateCanvas);
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    initLines();
  });
  resizeCanvas();
  initLines();
  animateCanvas();


  // ===== NAVBAR SCROLL BEHAVIOUR =====
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('backToTop');

  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    navbar.classList.toggle('scrolled', sy > 60);
    backToTop.classList.toggle('visible', sy > 500);
  }, { passive: true });

  backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));


  // ===== MOBILE NAV TOGGLE =====
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');

  navToggle.addEventListener('click', () => {
    navMenu.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', navMenu.classList.contains('open'));
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => navMenu.classList.remove('open'));
  });

  // Close on outside click
  document.addEventListener('click', e => {
    if (!navbar.contains(e.target)) navMenu.classList.remove('open');
  });


  // ===== SCROLL REVEAL =====
  const revealEls = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        // Stagger delay for siblings
        const siblings = Array.from(entry.target.parentElement.querySelectorAll('.reveal'));
        const idx = siblings.indexOf(entry.target);
        entry.target.style.transitionDelay = (idx * 0.08) + 's';
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  revealEls.forEach(el => revealObserver.observe(el));


  // ===== SLIDESHOW =====
  const slides = document.querySelectorAll('.slide');
  const dotsContainer = document.getElementById('slideDots');
  let currentSlide = 0;
  let slideshowTimer;

  // Build dots
  slides.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.className = 'dot' + (i === 0 ? ' active' : '');
    dot.addEventListener('click', () => goToSlide(i));
    dotsContainer.appendChild(dot);
  });

  function updateDots(idx) {
    document.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('active', i === idx));
  }

  function goToSlide(idx) {
    slides[currentSlide].classList.remove('active');
    currentSlide = (idx + slides.length) % slides.length;
    slides[currentSlide].classList.add('active');
    updateDots(currentSlide);
    resetTimer();
  }

  function resetTimer() {
    clearInterval(slideshowTimer);
    slideshowTimer = setInterval(() => goToSlide(currentSlide + 1), 5500);
  }

  document.getElementById('slideNext').addEventListener('click', () => goToSlide(currentSlide + 1));
  document.getElementById('slidePrev').addEventListener('click', () => goToSlide(currentSlide - 1));
  resetTimer();

  // Keyboard nav
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') goToSlide(currentSlide + 1);
    if (e.key === 'ArrowLeft') goToSlide(currentSlide - 1);
  });

  // Touch swipe
  let touchStartX = 0;
  const slideshowEl = document.getElementById('slideshow');
  slideshowEl.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
  slideshowEl.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].screenX;
    if (Math.abs(diff) > 40) goToSlide(currentSlide + (diff > 0 ? 1 : -1));
  }, { passive: true });


  // ===== GALLERY LIGHTBOX =====
  const galleryItems = document.querySelectorAll('.gallery-item');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.getElementById('lightboxClose');

  galleryItems.forEach(item => {
    item.addEventListener('click', () => {
      lightboxImg.src = item.dataset.full;
      lightboxImg.alt = item.querySelector('img').alt;
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
  });

  function closeLightbox() {
    lightbox.classList.remove('open');
    lightboxImg.src = '';
    document.body.style.overflow = '';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });


  // ===== FAQ ACCORDION =====
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      // Close all
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });


  // ===== CONTACT FORM VALIDATION =====
  const contactForm = document.getElementById('contactForm');
  const formSuccess = document.getElementById('formSuccess');

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function setError(inputId, errId, msg) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errId);
    if (err) err.textContent = msg;
    if (input) input.style.borderColor = msg ? '#FF6B6B' : '';
    return !!msg;
  }

  contactForm.addEventListener('submit', function (e) {
    e.preventDefault();
    let hasError = false;

    const fname = document.getElementById('fname').value.trim();
    const lname = document.getElementById('lname').value.trim();
    const email = document.getElementById('email').value.trim();
    const message = document.getElementById('message').value.trim();
    const privacy = document.getElementById('privacy').checked;

    hasError = setError('fname', 'fnameErr', fname ? '' : 'Bitte Vorname eingeben.') || hasError;
    hasError = setError('lname', 'lnameErr', lname ? '' : 'Bitte Nachname eingeben.') || hasError;
    hasError = setError('email', 'emailErr', validateEmail(email) ? '' : 'Bitte gültige E-Mail eingeben.') || hasError;
    hasError = setError('message', 'messageErr', message ? '' : 'Bitte Nachricht eingeben.') || hasError;

    const privacyErr = document.getElementById('privacyErr');
    if (!privacy) {
      privacyErr.textContent = 'Bitte Datenschutz zustimmen.';
      hasError = true;
    } else {
      privacyErr.textContent = '';
    }

    if (!hasError) {
      formSuccess.hidden = false;
      contactForm.reset();
      formSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  // Real-time field validation feedback
  ['fname', 'lname', 'email', 'message'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      el.style.borderColor = '';
      const errEl = document.getElementById(id + 'Err');
      if (errEl) errEl.textContent = '';
    });
  });


  // ===== BEWERBUNG FORM =====
  const bewerbungForm = document.getElementById('bewerbungForm');
  const bewerbungSuccess = document.getElementById('bewerbungSuccess');
  const fileInput = document.getElementById('bDatei');
  const fileNameDisplay = document.getElementById('fileNameDisplay');

  fileInput.addEventListener('change', () => {
    fileNameDisplay.textContent = fileInput.files[0]
      ? fileInput.files[0].name
      : 'Keine Datei gewählt';
  });

  bewerbungForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const vorname = document.getElementById('bVorname').value.trim();
    const email = document.getElementById('bEmail').value.trim();
    const nachricht = document.getElementById('bNachricht').value.trim();
    const privacy = document.getElementById('bPrivacy').checked;

    if (!vorname || !validateEmail(email) || !nachricht || !privacy) {
      alert('Bitte füllen Sie alle Pflichtfelder aus und stimmen Sie dem Datenschutz zu.');
      return;
    }
    bewerbungSuccess.hidden = false;
    bewerbungForm.reset();
    fileNameDisplay.textContent = 'Keine Datei gewählt';
    bewerbungSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });


  // ===== ACTIVE NAV LINK ON SCROLL =====
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.toggle('active-nav', link.getAttribute('href') === '#' + entry.target.id);
        });
      }
    });
  }, { threshold: 0.35 });

  sections.forEach(s => sectionObserver.observe(s));

  // Add active nav style
  const styleEl = document.createElement('style');
  styleEl.textContent = `.nav-link.active-nav { color: var(--cyan) !important; }`;
  document.head.appendChild(styleEl);

})();
