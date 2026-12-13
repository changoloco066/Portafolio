/* ============================================================
   ASCII field prototype — ?field=1 · panel ?debug=1
   Custom 2D field + Asciify kit comparison, HUD and decrypt.
   ============================================================ */
(function () {
  const qs = new URLSearchParams(location.search);
  if (qs.get('field') === '0') return;

  const debug = qs.get('debug') === '1';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const html = document.documentElement;
  const landing = document.getElementById('asciiLanding');
  if (!landing) return;

  html.classList.add('field-on');

  const state = {
    engine: 'asciify',
    preset: 'contour',
    palette: 'dedsec',
    density: 1,
    opacity: 0.16,
    pointer: 0.7,
    glitch: true,
    hud: true,
    transitions: true,
    section: 0
  };

  const PALETTES = {
    dedsec: {
      ink: '#00F0FF',
      dim: 'rgba(0,240,255,.13)',
      accent: '#F2FF00',
      hot: '#FF2E88',
      kit: '#00F0FF'
    },
    site: {
      ink: '#5FB3B3',
      dim: 'rgba(95,179,179,.13)',
      accent: '#E8A33D',
      hot: '#C4442E',
      kit: '#5FB3B3'
    }
  };

  const FIELD_PRESETS_2D = ['signal', 'glitch', 'topographic', 'matrix'];
  const FIELD_PRESETS_KIT = ['contour', 'topographic', 'cascade', 'interference', 'constellation', 'caustics'];

  const SECTIONS = [
    { id: 'hero', label: 'INTRO', index: 0 },
    { id: 'about', label: 'WHOAMI', index: 1 },
    { id: 'projects', label: 'PROJECTS', index: 2 },
    { id: 'stack', label: 'STACK', index: 3 },
    { id: 'contact', label: 'CONTACT', index: 4 }
  ];

  function palette() {
    return state.palette === 'site' ? PALETTES.site : PALETTES.dedsec;
  }

  const qEngine = qs.get('engine');
  const qPreset = qs.get('preset');
  const qPalette = qs.get('palette');
  if (qEngine) state.engine = qEngine;
  if (qPreset) state.preset = qPreset;
  if (qPalette) state.palette = qPalette;

  function applyPalette() {
    const p = palette();
    html.classList.toggle('palette-dedsec', state.palette === 'dedsec');
    html.classList.toggle('palette-mixed', state.palette === 'mixed');
    html.classList.toggle('palette-site', state.palette === 'site');
    html.style.setProperty('--field-ink', p.ink);
    html.style.setProperty('--field-dim', p.dim);
    html.style.setProperty('--field-accent', p.accent);
    html.style.setProperty('--field-hot', p.hot);
  }

  applyPalette();

  /* ---------- hosts ---------- */
  const siteHost = document.createElement('div');
  siteHost.className = 'field-host';
  siteHost.id = 'siteFieldHost';
  siteHost.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(siteHost, document.body.firstChild);

  const landingHost = document.createElement('div');
  landingHost.className = 'field-host';
  landingHost.id = 'landingFieldHost';
  landingHost.setAttribute('aria-hidden', 'true');
  landing.insertBefore(landingHost, landing.firstChild);

  /* ---------- landing loading ---------- */
  const loading = document.createElement('div');
  loading.className = 'landing-loading is-visible';
  loading.setAttribute('aria-hidden', 'true');
  loading.innerHTML =
    '<span class="ll-tag" id="llTag">DECRYPTING</span>' +
    '<span class="ll-bar"><span id="llFill"></span></span>' +
    '<span class="ll-pct" id="llPct">00%</span>';
  landing.appendChild(loading);

  /* ---------- HUD ---------- */
  const hud = document.createElement('div');
  hud.className = 'field-hud';
  hud.id = 'fieldHud';
  hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML =
    '<div class="fh-group"><span class="fh-acid">[SYS]</span><span>ONLINE</span><span class="fh-dot"></span><span class="fh-cyan">[NET]</span><span id="fhNet">0x7F3A</span></div>' +
    '<div class="fh-group"><span class="fh-magenta">[REC]</span><span class="fh-rec">●</span><span id="fhTime">00:00:00</span></div>' +
    '<div class="fh-group"><span class="fh-cyan">[SIG]</span><span class="fh-sig" id="fhSig">▂▄▆█</span><span id="fhCoord">X:0000 Y:0000</span></div>' +
    '<div class="fh-group"><span class="fh-acid" id="fhSection">[00] INTRO</span><span>[<span id="fhBar">────────</span>]</span><span id="fhPct">00%</span></div>';
  document.body.appendChild(hud);

  /* ---------- decrypt ---------- */
  const decrypt = document.createElement('div');
  decrypt.className = 'field-decrypt';
  decrypt.id = 'fieldDecrypt';
  decrypt.setAttribute('aria-hidden', 'true');
  decrypt.innerHTML = '<span class="fd-tag">DECRYPTING</span> <span id="fdText">00 / INTRO</span>';
  document.body.appendChild(decrypt);

  /* ---------- debug panel ---------- */
  const panel = document.createElement('div');
  panel.className = 'field-panel';
  panel.id = 'fieldPanel';
  panel.hidden = !debug;
  panel.innerHTML =
    '<div class="fp-head"><span class="fh-acid">[FIELD]</span><span>PROTOTYPE</span><span class="fp-fps" id="fpFps">-- fps</span></div>' +
    '<label>ENGINE <select id="fpEngine"><option value="2d">2D canvas</option><option value="asciify">Asciify kit</option><option value="off">Off</option></select></label>' +
    '<label>PRESET <select id="fpPreset"></select></label>' +
    '<label>PALETTE <select id="fpPalette"><option value="dedsec">DedSec</option><option value="mixed">Mixta</option><option value="site">Sitio</option></select></label>' +
    '<label>DENSITY <input id="fpDensity" type="range" min=".6" max="1.7" step=".05" value="1"></label>' +
    '<label>OPACITY <input id="fpOpacity" type="range" min=".04" max=".32" step=".01" value=".16"></label>' +
    '<label>POINTER <input id="fpPointer" type="range" min="0" max="1" step=".05" value=".7"></label>' +
    '<label class="fp-check"><input id="fpGlitch" type="checkbox" checked> GLITCH</label>' +
    '<label class="fp-check"><input id="fpHud" type="checkbox" checked> HUD</label>' +
    '<label class="fp-check"><input id="fpTransitions" type="checkbox" checked> TRANSITIONS</label>' +
    '<p class="fp-hint">panel ?debug=1 · off ?field=0</p>';
  document.body.appendChild(panel);

  /* ---------- field controller ---------- */
  let activeHost = landingHost;
  let field = null;
  let siteStarted = false;
  let sectionsStarted = false;
  let sectionObserver = null;
  let decryptTimer = 0;

  function destroyField() {
    if (field && field.destroy) field.destroy();
    field = null;
    activeHost.innerHTML = '';
  }

  async function mountField() {
    destroyField();
    if (state.engine === 'off') return;
    activeHost.style.setProperty('--field-opacity', String(state.opacity));
    activeHost.style.opacity = String(state.opacity);
    if (state.engine === 'asciify') {
      try {
        field = await createKit(activeHost);
        return;
      } catch (err) {
        console.warn('[field] Asciify kit unavailable, falling back to 2D', err);
      }
    }
    field = create2D(activeHost);
  }

  function glitchField() {
    if (!state.glitch || reduced) return;
    if (field && field.glitch) field.glitch();
    activeHost.classList.remove('is-glitch');
    void activeHost.offsetWidth;
    activeHost.classList.add('is-glitch');
    setTimeout(function () { activeHost.classList.remove('is-glitch'); }, 220);
  }

  /* ---------- custom 2D field ---------- */
  function create2D(host) {
    const canvas = document.createElement('canvas');
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const chars = ' .:-=+*#%@';
    let width = 0;
    let height = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let cellW = 12;
    let cellH = 18;
    let pointer = { x: -9999, y: -9999 };
    let glitchUntil = 0;
    let raf = 0;
    let last = 0;
    let alive = true;
    let frames = 0;
    let fps = 0;
    let fpsAt = performance.now();

    function resize() {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cellW = 12 / state.density;
      cellH = 18 / state.density;
      cols = Math.max(1, Math.ceil(width / cellW));
      rows = Math.max(1, Math.ceil(height / cellH));
      ctx.font = '600 ' + Math.max(8, Math.round(cellH * .68)) + 'px "JetBrains Mono", monospace';
      ctx.textBaseline = 'top';
    }

    function onPointer(e) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }

    function valueAt(nx, ny, t) {
      const scroll = window.scrollY * 0.0008;
      const sig = state.section * .35;
      if (state.preset === 'topographic') {
        const r = Math.hypot(nx - .54, (ny - .48) * .8);
        return .5 + .3 * Math.sin(r * 34 - t * 1.2) + .12 * Math.sin((nx + ny) * 12 + t * .3 + scroll);
      }
      if (state.preset === 'matrix') {
        const dx = Math.sin(nx * 57 + ny * 11 + t * .7);
        return .45 + .28 * Math.sin(ny * 22 - t * 1.6 + scroll * 5 + sig) + .1 * dx;
      }
      let v = .44 +
        .22 * Math.sin(nx * 7.5 + ny * 5.2 + t * .55 + scroll * 3) +
        .16 * Math.sin(ny * 13 - t * .35 + sig + scroll * 1.7) +
        .09 * Math.sin((nx + ny) * 19 + t * .2);
      if (state.preset === 'glitch') {
        v += (Math.sin(nx * 71 + ny * 13 + Math.floor(t * 3)) > .93) ? .18 : 0;
      }
      return v;
    }

    function draw(now) {
      if (!alive) return;
      const t = now * .001;
      ctx.clearRect(0, 0, width, height);
      const p = palette();
      const radius = 70 + state.pointer * 170;
      const scroll = window.scrollY;
      const g = now < glitchUntil;

      for (let y = 0; y < rows; y++) {
        const gy = y * cellH;
        for (let x = 0; x < cols; x++) {
          const gx = x * cellW;
          const nx = x / cols;
          const ny = y / rows;
          let v = valueAt(nx, ny, t);

          const pdx = (gx - pointer.x) / radius;
          const pdy = (gy - pointer.y) / radius;
          const near = Math.exp(-(pdx * pdx + pdy * pdy) * 2.1);
          v += near * state.pointer * .5;

          if (g) {
            const slice = Math.floor(ny * 18);
            if ((slice % 3) === 0) v += Math.sin(t * 47 + slice) * .12;
            if (Math.random() < .018) v += .22;
          }

          v = Math.max(0, Math.min(1, v));
          const ci = Math.floor(v * (chars.length - 1));
          const ch = chars[ci];
          if (ch === ' ') continue;
          let color = v > .78 ? p.accent : v > .58 ? p.ink : p.dim;
          if (near > .42 && state.pointer > .15) color = p.hot;
          ctx.fillStyle = color;
          ctx.fillText(ch, gx, gy);
        }
      }

      frames++;
      if (now - fpsAt > 500) {
        fps = Math.round((frames * 1000) / (now - fpsAt));
        frames = 0;
        fpsAt = now;
        updateFps(fps);
      }
      if (!reduced) raf = requestAnimationFrame(loop);
    }

    function loop(now) {
      if (!alive || document.hidden) return;
      if (now - last < 32) {
        raf = requestAnimationFrame(loop);
        return;
      }
      last = now;
      draw(now);
    }

    function start() {
      resize();
      if (reduced) {
        draw(performance.now());
        return;
      }
      alive = true;
      raf = requestAnimationFrame(loop);
    }

    function stop() {
      alive = false;
      cancelAnimationFrame(raf);
    }

    function update() {
      resize();
      if (reduced) draw(performance.now());
    }

    function glitch() {
      glitchUntil = performance.now() + 220;
    }

    function destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('resize', update);
      document.removeEventListener('visibilitychange', onVisible);
      host.innerHTML = '';
    }

    function onVisible() {
      if (document.hidden || !alive || reduced) return;
      cancelAnimationFrame(raf);
      last = 0;
      raf = requestAnimationFrame(loop);
    }

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('resize', update);
    document.addEventListener('visibilitychange', onVisible);
    start();

    return { destroy, glitch, update, get fps() { return fps; } };
  }

  /* ---------- Asciify kit field ---------- */
  let kitPromise = null;
  async function createKit(host) {
    if (!kitPromise) kitPromise = import('https://esm.sh/asciify-engine@5.1.36/kit');
    const kit = await kitPromise;
    const presets = {
      contour: kit.contour,
      topographic: kit.topographic,
      cascade: kit.cascade,
      interference: kit.interference,
      constellation: kit.constellation,
      caustics: kit.caustics
    };
    const preset = presets[state.preset] || kit.contour;
    const handle = kit.background(host, {
      preset: preset,
      palette: palette().kit,
      cellSize: 12 / state.density,
      cursor: state.pointer > .05,
      speed: 0.6,
      look: {
        /* A tighter, brighter light under the pointer, with no wake. */
        lantern: { radius: 0.16, strength: 0.9, trail: 0, follow: 16 }
      }
    });

    /* The kit listens on its host, but the host is pointer-events:none so the
       page stays clickable. Forward the page's pointer to it. */
    const forward = function (e) {
      host.dispatchEvent(new PointerEvent(e.type, {
        clientX: e.clientX,
        clientY: e.clientY,
        pointerType: e.pointerType,
        buttons: e.buttons
      }));
    };
    window.addEventListener('pointermove', forward, { passive: true });
    window.addEventListener('pointerdown', forward, { passive: true });

    return {
      destroy: function () {
        window.removeEventListener('pointermove', forward);
        window.removeEventListener('pointerdown', forward);
        if (handle && handle.destroy) handle.destroy();
        host.innerHTML = '';
      },
      glitch: function () {},
      update: function () {},
      get fps() { return 0; }
    };
  }

  function updateFps(value) {
    const el = document.getElementById('fpFps');
    if (el && value) el.textContent = value + ' fps';
  }

  /* ---------- HUD ---------- */
  let hudTimer = 0;
  let netAt = 0;

  function hex(n) {
    return Math.floor(Math.random() * n).toString(16).toUpperCase().padStart(2, '0');
  }

  function updateHud() {
    if (!state.hud) return;
    const now = Date.now();
    const net = document.getElementById('fhNet');
    if (net && now - netAt > 1800) {
      netAt = now;
      net.textContent = '0x' + hex(255) + hex(255) + hex(255);
    }
    const time = document.getElementById('fhTime');
    if (time) {
      const d = new Date();
      time.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()]
        .map(function (v) { return String(v).padStart(2, '0'); }).join(':');
    }
    const coord = document.getElementById('fhCoord');
    if (coord) {
      coord.textContent = 'X:' + String(Math.max(0, Math.round(pointerX))).padStart(4, '0') +
        ' Y:' + String(Math.max(0, Math.round(pointerY))).padStart(4, '0');
    }
    const sig = document.getElementById('fhSig');
    if (sig) {
      const bars = ['▂', '▄', '▆', '█'];
      sig.textContent = bars.map(function (b) {
        return Math.random() > .3 ? b : '▁';
      }).join('');
    }
    const sec = document.getElementById('fhSection');
    if (sec) {
      const s = SECTIONS[state.section] || SECTIONS[0];
      sec.textContent = '[0' + s.index + '] ' + s.label;
    }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    const pct = Math.round(p * 100);
    const bar = document.getElementById('fhBar');
    if (bar) {
      const blocks = 8;
      const on = Math.round(p * blocks);
      bar.textContent = '█'.repeat(on) + '─'.repeat(blocks - on);
    }
    const pctEl = document.getElementById('fhPct');
    if (pctEl) pctEl.textContent = String(pct).padStart(2, '0') + '%';
  }

  let pointerX = 0;
  let pointerY = 0;
  window.addEventListener('pointermove', function (e) {
    pointerX = e.clientX;
    pointerY = e.clientY;
  }, { passive: true });

  /* ---------- sections + decrypt ---------- */
  function showDecrypt(section) {
    if (!state.transitions || reduced) return;
    const text = document.getElementById('fdText');
    if (text) text.textContent = '0' + section.index + ' / ' + section.label;
    decrypt.classList.add('is-on');
    glitchField();
    clearTimeout(decryptTimer);
    decryptTimer = setTimeout(function () { decrypt.classList.remove('is-on'); }, 900);
  }

  function startSections() {
    if (sectionsStarted) return;
    sectionsStarted = true;
    const els = SECTIONS.map(function (s) { return document.getElementById(s.id); }).filter(Boolean);
    if (!('IntersectionObserver' in window)) return;
    sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const s = SECTIONS.find(function (x) { return x.id === entry.target.id; });
        if (!s) return;
        if (s.index === state.section) return;
        state.section = s.index;
        showDecrypt(s);
        updateHud();
      });
    }, { threshold: .32 });
    els.forEach(function (el) { sectionObserver.observe(el); });
  }

  /* ---------- landing -> site ---------- */
  window.addEventListener('landing:enter', function () {
    loading.classList.add('is-done');
    loading.classList.remove('is-visible');
    destroyField();
    activeHost = siteHost;
    siteStarted = true;
    mountField();
    startSections();
    updateHud();
  });

  /* ---------- panel ---------- */
  function presetOptions() {
    return state.engine === 'asciify' ? FIELD_PRESETS_KIT : FIELD_PRESETS_2D;
  }

  function renderPresetOptions() {
    const sel = document.getElementById('fpPreset');
    if (!sel) return;
    const list = presetOptions();
    if (list.indexOf(state.preset) === -1) state.preset = list[0];
    sel.innerHTML = list.map(function (p) {
      return '<option value="' + p + '">' + p + '</option>';
    }).join('');
    sel.value = state.preset;
  }

  function bindPanel() {
    const engine = document.getElementById('fpEngine');
    const preset = document.getElementById('fpPreset');
    const pal = document.getElementById('fpPalette');
    const density = document.getElementById('fpDensity');
    const opacity = document.getElementById('fpOpacity');
    const pointer = document.getElementById('fpPointer');
    const glitch = document.getElementById('fpGlitch');
    const hudCheck = document.getElementById('fpHud');
    const transitions = document.getElementById('fpTransitions');
    if (!engine) return;

    renderPresetOptions();

    engine.value = state.engine;
    pal.value = state.palette;
    density.value = state.density;
    opacity.value = state.opacity;
    pointer.value = state.pointer;
    glitch.checked = state.glitch;
    hudCheck.checked = state.hud;
    transitions.checked = state.transitions;

    engine.addEventListener('change', function () {
      state.engine = engine.value;
      renderPresetOptions();
      mountField();
    });
    preset.addEventListener('change', function () {
      state.preset = preset.value;
      mountField();
    });
    pal.addEventListener('change', function () {
      state.palette = pal.value;
      applyPalette();
      mountField();
    });
    density.addEventListener('input', function () {
      state.density = parseFloat(density.value);
      mountField();
    });
    opacity.addEventListener('input', function () {
      state.opacity = parseFloat(opacity.value);
      activeHost.style.setProperty('--field-opacity', state.opacity);
      activeHost.style.opacity = String(state.opacity);
    });
    pointer.addEventListener('input', function () {
      state.pointer = parseFloat(pointer.value);
    });
    glitch.addEventListener('change', function () {
      state.glitch = glitch.checked;
    });
    hudCheck.addEventListener('change', function () {
      state.hud = hudCheck.checked;
      hud.hidden = !state.hud;
    });
    transitions.addEventListener('change', function () {
      state.transitions = transitions.checked;
      if (!state.transitions) decrypt.classList.remove('is-on');
    });
  }

  /* ---------- init ---------- */
  bindPanel();
  mountField();
  updateHud();
  hudTimer = setInterval(updateHud, 130);
  if (debug) panel.hidden = false;

  window.addEventListener('pagehide', function () {
    clearInterval(hudTimer);
    if (sectionObserver) sectionObserver.disconnect();
    destroyField();
  });
})();
