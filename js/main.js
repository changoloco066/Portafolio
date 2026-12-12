/* ============================================================
   Josué Sánchez — ink & terminal
   vanilla JS + anime.js v4
   ============================================================ */

const animeLib = window.anime || null;
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const { animate, stagger, utils, scrambleText } = animeLib || {};
const hasIO = 'IntersectionObserver' in window;

if (!animeLib || !hasIO) {
  document.documentElement.classList.remove('js');
}

/* ------------------------------------------------------------
   helpers
   ------------------------------------------------------------ */
function lockScroll(lock) {
  document.documentElement.style.overflow = lock ? 'hidden' : '';
  document.body.style.overflow = lock ? 'hidden' : '';
}

function docTop(el) {
  let y = 0;
  while (el) {
    y += el.offsetTop;
    el = el.offsetParent;
  }
  return y;
}

function showElement(el) {
  if (!el) return;
  el.classList.remove('reveal');
  el.style.opacity = '';
  el.style.transform = '';
}

/* ------------------------------------------------------------
   local time (Saltillo)
   ------------------------------------------------------------ */
const localTime = $('#localTime');
if (localTime) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Monterrey',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  const tick = () => { localTime.textContent = fmt.format(new Date()); };
  tick();
  setInterval(tick, 30000);
}

/* ------------------------------------------------------------
   boot terminal — short, skippable, remembered
   ------------------------------------------------------------ */
const bootOverlay = $('#bootOverlay');
const bootBody = $('#bootBody');
let bootDone = false;
let heroPlayed = false;

const bootScript = [
  { type: 'cmd', prompt: 'visitor@josue:~$ ', text: 'ssh portfolio' },
  { type: 'out', text: '[ok] ink loaded' },
  { type: 'out', text: '[ok] automaton ready' },
  { type: 'out', text: '[ok] welcome' }
];

function onAppReady() {
  playHeroEntrance();
}

function hideBoot(instant = false) {
  if (!bootOverlay || bootDone) return;
  bootDone = true;
  lockScroll(false);
  try { sessionStorage.setItem('bootSeen', '1'); } catch (e) {}

  if (instant || prefersReduced || !animeLib) {
    bootOverlay.style.display = 'none';
    onAppReady();
    return;
  }

  animate(bootOverlay, {
    opacity: [1, 0],
    duration: 400,
    ease: 'inOutQuad',
    onComplete: () => {
      bootOverlay.style.display = 'none';
      onAppReady();
    }
  });
}

function startBoot() {
  if (!bootOverlay || !bootBody) {
    onAppReady();
    return;
  }

  let seen = false;
  try { seen = sessionStorage.getItem('bootSeen') === '1'; } catch (e) {}

  if (seen || prefersReduced || !animeLib) {
    bootOverlay.style.display = 'none';
    bootDone = true;
    onAppReady();
    return;
  }

  lockScroll(true);
  let skipped = false;
  const skip = () => {
    if (skipped) return;
    skipped = true;
    hideBoot();
  };
  bootOverlay.addEventListener('click', skip);
  window.addEventListener('keydown', skip, { once: true });

  (async () => {
    for (const line of bootScript) {
      if (skipped) break;
      const row = document.createElement('div');
      row.className = 'boot-line' + (line.type === 'out' ? ' boot-out' : '');
      bootBody.appendChild(row);

      if (line.type === 'cmd') {
        const prompt = document.createElement('span');
        prompt.className = 'boot-prompt';
        prompt.textContent = line.prompt;
        row.appendChild(prompt);

        const cmd = document.createElement('span');
        cmd.className = 'boot-cmd typing';
        row.appendChild(cmd);

        for (const ch of line.text) {
          if (skipped) break;
          cmd.textContent += ch;
          await new Promise(r => setTimeout(r, 24 + Math.random() * 44));
        }
        cmd.classList.remove('typing');
        await new Promise(r => setTimeout(r, 180));
      } else {
        row.textContent = line.text;
        await new Promise(r => setTimeout(r, 130));
      }
      bootBody.scrollTop = bootBody.scrollHeight;
    }

    if (!skipped) {
      const cursorRow = document.createElement('div');
      cursorRow.className = 'boot-line';
      const prompt = document.createElement('span');
      prompt.className = 'boot-prompt';
      prompt.textContent = 'visitor@josue:~/portfolio$ ';
      cursorRow.appendChild(prompt);
      const cursor = document.createElement('span');
      cursor.className = 'boot-cursor';
      cursorRow.appendChild(cursor);
      bootBody.appendChild(cursorRow);
      await new Promise(r => setTimeout(r, 260));
      hideBoot();
    }
  })();
}

/* ------------------------------------------------------------
   hero entrance
   ------------------------------------------------------------ */
function splitName() {
  $$('#heroTitle .word').forEach(word => {
    const text = word.textContent;
    word.textContent = '';
    [...text].forEach(ch => {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      word.appendChild(span);
    });
  });
}

function primeHero() {
  if (!animeLib || prefersReduced) return;
  utils.set($$('#heroTitle .char'), { opacity: 0, translateY: 26 });
  utils.set('.hero-eyebrow', { opacity: 0, translateY: 10 });
  utils.set('.hero-copy .tagline', { opacity: 0, translateY: 12 });
  utils.set('.hero-links .btn', { opacity: 0, translateY: 12 });
  utils.set('.hero-meta', { opacity: 0 });
  utils.set('.hero-art .ink', { opacity: 0, clipPath: 'inset(100% 0 0 0)' });
  utils.set('.hero-art-halo', { opacity: 0 });
  utils.set('.hero-stamp', { opacity: 0, translateY: 10 });
  utils.set('.hero-scroll', { opacity: 0 });
}

function playHeroEntrance() {
  if (heroPlayed) return;
  heroPlayed = true;
  if (!animeLib || prefersReduced) return;

  const chars = $$('#heroTitle .char');

  animate(chars, {
    opacity: [0, 1],
    translateY: [26, 0],
    duration: 760,
    delay: stagger(26),
    ease: 'outExpo'
  });

  animate('.hero-eyebrow', {
    opacity: [0, 1],
    translateY: [10, 0],
    duration: 700,
    delay: 60,
    ease: 'outExpo'
  });

  animate('.hero-copy .tagline', {
    opacity: [0, 1],
    translateY: [12, 0],
    duration: 800,
    delay: 420,
    ease: 'outExpo'
  });

  animate('.hero-links .btn', {
    opacity: [0, 1],
    translateY: [12, 0],
    duration: 650,
    delay: (el, i) => 620 + i * 70,
    ease: 'outExpo'
  });

  animate('.hero-meta', {
    opacity: [0, 1],
    duration: 700,
    delay: 860,
    ease: 'outQuad'
  });

  animate('.hero-art .ink', {
    opacity: [0, .92],
    clipPath: ['inset(100% 0 0 0)', 'inset(0% 0 0 0)'],
    scale: [1.06, 1],
    duration: 1500,
    delay: 120,
    ease: 'outExpo'
  });

  animate('.hero-art-halo', {
    opacity: [0, .55],
    scale: [.82, 1.04],
    duration: 1800,
    delay: 320,
    ease: 'outQuad'
  });

  animate('.hero-stamp', {
    opacity: [0, 1],
    translateY: [10, 0],
    duration: 800,
    delay: 900,
    ease: 'outExpo'
  });

  animate('.hero-scroll', {
    opacity: [0, 1],
    duration: 800,
    delay: 1000,
    ease: 'outQuad'
  });

  setTimeout(() => {
    const eyebrow = $('#eyebrow');
    if (eyebrow && scrambleText) {
      animate(eyebrow, {
        innerHTML: scrambleText({ chars: 'braille' }),
        duration: 650,
        ease: 'outExpo'
      });
    }
  }, 480);
}

splitName();
primeHero();
startBoot();

/* ------------------------------------------------------------
   scroll reveals
   ------------------------------------------------------------ */
const revealEls = $$('.reveal').filter(el => !el.classList.contains('card'));
const cards = $$('.card');
const skillsGrid = $('.skills-grid');
const skillItems = $$('.skills-grid li');

function revealElement(el) {
  if (!animeLib || prefersReduced) {
    showElement(el);
    return;
  }
  animate(el, {
    opacity: [0, 1],
    translateY: [18, 0],
    duration: 820,
    ease: 'outExpo',
    onComplete: () => {
      el.classList.remove('reveal');
      el.style.opacity = '';
      el.style.transform = '';
    }
  });
}

if (!prefersReduced && animeLib && hasIO) {
  if (revealEls.length) {
    const revealIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        revealIO.unobserve(entry.target);
        revealElement(entry.target);
      });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => revealIO.observe(el));
  }

  if (cards.length) {
    const cardIO = new IntersectionObserver((entries) => {
      if (!entries.some(e => e.isIntersecting)) return;
      cardIO.disconnect();
      animate(cards, {
        opacity: [0, 1],
        translateY: [26, 0],
        duration: 820,
        delay: stagger(80),
        ease: 'outExpo',
        onComplete: () => {
          cards.forEach(card => {
            card.classList.remove('reveal');
            card.style.opacity = '';
            card.style.transform = '';
          });
        }
      });
    }, { threshold: .04 });
    const projects = $('.projects');
    if (projects) cardIO.observe(projects);
  }

  if (skillsGrid && skillItems.length) {
    utils.set(skillItems, { opacity: 0, translateX: -8 });
    const skillIO = new IntersectionObserver((entries) => {
      if (!entries.some(e => e.isIntersecting)) return;
      skillIO.disconnect();
      animate(skillItems, {
        opacity: [0, 1],
        translateX: [-8, 0],
        duration: 520,
        delay: stagger(45),
        ease: 'outExpo',
        onComplete: () => {
          skillItems.forEach(li => {
            li.style.opacity = '';
            li.style.transform = '';
          });
        }
      });
    }, { threshold: .15 });
    skillIO.observe(skillsGrid);
  }
} else {
  revealEls.forEach(showElement);
  cards.forEach(showElement);
}

/* section-head line draws in */
if ('IntersectionObserver' in window) {
  const headIO = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in-view');
      headIO.unobserve(entry.target);
    });
  }, { threshold: .2 });
  $$('.section-head').forEach(el => headIO.observe(el));
}

/* ------------------------------------------------------------
   artwork reveals (Sisyphus + dragon)
   ------------------------------------------------------------ */
function setupArtReveal(el, target, toOpacity) {
  if (!el) return;
  if (!animeLib || prefersReduced || !hasIO) {
    el.style.opacity = toOpacity;
    return;
  }
  utils.set(el, { opacity: 0, clipPath: 'inset(100% 0 0 0)' });
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      animate(el, {
        opacity: [0, toOpacity],
        clipPath: ['inset(100% 0 0 0)', 'inset(0% 0 0 0)'],
        scale: [1.04, 1],
        duration: 1400,
        ease: 'outExpo'
      });
    });
  }, { threshold: .12 });
  io.observe(target);
}

setupArtReveal($('.ink--sisyphus'), $('.card--taeisheauton'), .65);
setupArtReveal($('.ink--dragon'), $('#dragonDivider'), .5);

/* ------------------------------------------------------------
   nav: mobile menu + active section
   ------------------------------------------------------------ */
const navToggle = $('#navToggle');
const navMenu = $('#navMenu');

function closeMenu() {
  if (!navMenu || !navToggle) return;
  navMenu.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.textContent = 'menu';
}

if (navToggle && navMenu) {
  navToggle.addEventListener('click', () => {
    const open = navMenu.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.textContent = open ? 'close' : 'menu';
  });
  $$('a', navMenu).forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeMenu();
  });
}

/* ------------------------------------------------------------
   scroll UI: progress, rail, active chapter, parallax
   ------------------------------------------------------------ */
const progressBar = $('#scrollProgress');
const railTrack = $('#railTrack');
const railBoulder = $('#railBoulder');
const railTicks = $$('.rail-tick');
const sections = $$('header[id], section[id], footer[id]');
const parallaxEls = $$('[data-parallax]');
let railTravel = 0;

if (prefersReduced && progressBar) progressBar.style.display = 'none';

function measureRail() {
  if (!railTrack || !railBoulder) return;
  const trackH = railTrack.getBoundingClientRect().height;
  const boulderH = railBoulder.getBoundingClientRect().height || 11;
  railTravel = Math.max(0, trackH - boulderH - 12);
}

function getScrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
}

function updateParallax() {
  if (prefersReduced) return;
  const vh = window.innerHeight;
  parallaxEls.forEach(el => {
    const speed = parseFloat(el.dataset.parallax) || .05;
    const h = el.offsetHeight;
    const base = docTop(el);
    const offset = (base + h / 2 - (window.scrollY + vh / 2)) * speed;
    el.style.setProperty('--py', Math.max(-50, Math.min(50, offset)).toFixed(1) + 'px');
  });
}

function updateScrollUI() {
  const p = getScrollProgress();

  if (progressBar) progressBar.style.transform = `scaleX(${p})`;

  if (railBoulder && !prefersReduced) {
    railBoulder.style.transform =
      `translateY(${(p * railTravel).toFixed(1)}px) rotate(${(p * 540).toFixed(1)}deg)`;
  }

  const mid = window.scrollY + window.innerHeight * .45;
  let activeId = sections.length ? sections[0].id : '';
  sections.forEach(sec => {
    if (docTop(sec) <= mid) activeId = sec.id;
  });

  railTicks.forEach(tick => {
    tick.classList.toggle('active', tick.dataset.target === '#' + activeId);
  });
  $$('.navlinks a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === '#' + activeId);
  });
}

let scrollTicking = false;
function onScroll() {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    updateScrollUI();
    updateParallax();
    scrollTicking = false;
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => {
  measureRail();
  updateScrollUI();
  updateParallax();
});

measureRail();
updateScrollUI();
updateParallax();
window.addEventListener('load', () => {
  measureRail();
  updateScrollUI();
  updateParallax();
});
setTimeout(() => {
  measureRail();
  updateScrollUI();
}, 600);

/* ------------------------------------------------------------
   cursor light
   ------------------------------------------------------------ */
const cursorGlow = $('#cursorGlow');
if (cursorGlow && finePointer && !prefersReduced) {
  let tx = window.innerWidth / 2;
  let ty = window.innerHeight / 2;
  let x = tx;
  let y = ty;

  window.addEventListener('pointermove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
    cursorGlow.style.opacity = '1';
  }, { passive: true });

  (function loop() {
    x += (tx - x) * .075;
    y += (ty - y) * .075;
    cursorGlow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    requestAnimationFrame(loop);
  })();
}

/* ------------------------------------------------------------
   project cards: spotlight + magnetic buttons + tiny toys
   ------------------------------------------------------------ */
if (finePointer && !prefersReduced) {
  cards.forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--mx');
      card.style.removeProperty('--my');
    });
  });
}

if (!prefersReduced && animeLib) {
  $$('.btn').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const mx = (e.clientX - r.left - r.width / 2) * .22;
      const my = (e.clientY - r.top - r.height / 2) * .35;
      animate(btn, { translateX: mx, translateY: my, duration: 180, ease: 'outQuad' });
    });
    btn.addEventListener('mouseleave', () => {
      animate(btn, { translateX: 0, translateY: 0, duration: 420, ease: 'outElastic(1, .6)' });
    });
  });

  animate('.steam-wisp', {
    translateY: [0, -7],
    opacity: [.7, 0],
    duration: 1500,
    delay: stagger(220),
    ease: 'outSine',
    loop: true
  });

  const dukeMug = $('#dukeMug');
  if (dukeMug) {
    dukeMug.addEventListener('mouseenter', () => {
      animate(dukeMug, {
        rotate: [
          { to: -8, duration: 110 },
          { to: 8, duration: 150 },
          { to: 0, duration: 130 }
        ],
        ease: 'inOutSine'
      });
    });
  }

  const flipper = $('#flipperIcon');
  if (flipper) {
    flipper.addEventListener('mouseenter', () => {
      animate(flipper, {
        rotate: [
          { to: -10, duration: 80 },
          { to: 10, duration: 120 },
          { to: 0, duration: 100 }
        ],
        ease: 'inOutSine'
      });
    });
  }
}

/* ------------------------------------------------------------
   rail clicks — let the browser smooth-scroll, then sync
   ------------------------------------------------------------ */
railTicks.forEach(tick => {
  tick.addEventListener('click', () => {
    setTimeout(updateScrollUI, 500);
  });
});
