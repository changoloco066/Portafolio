/* ============================================================
   ASCII intro overlay — live Duke + full-screen scramble
   Scoped to #asciiLanding; stops when the user enters.
   ============================================================ */

(function () {
  const landing = document.getElementById('asciiLanding');
  if (!landing) return;
  const bg = landing.querySelector('#bgAscii');
  const artEl = landing.querySelector('#waveArt');
  const pre = landing.querySelector('#asciiStatic');
  const canvas = landing.querySelector('#asciiLive');
  const root = landing.querySelector('.terminal');
  const hint = landing.querySelector('#hint');
  const modeLabel = landing.querySelector('#modeLabel');
  const modeDot = landing.querySelector('#modeDot');
  const artLabel = landing.querySelector('#artLabel');
  const scrambleCanvas = landing.querySelector('#scramble');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const debugEl = landing.querySelector('#debug');
  const debugOn = new URLSearchParams(location.search).get('debug') === '1';
  const dbg = function (s) { if (debugOn && debugEl) debugEl.textContent = s; };
  if (debugOn && debugEl) debugEl.style.display = 'block';
  window.addEventListener('error', function (e) { dbg('ERR ' + e.message); });

  /* static ascii fallback */
  if (artEl && pre) {
    const raw = artEl.textContent.replace(/\r\n/g, '\n');
    const lines = raw.split('\n');
    while (lines.length && /^\s*$/.test(lines[0])) lines.shift();
    pre.textContent = lines.join('\n').replace(/\s+$/, '');
  }

  /* full-screen ascii field */
  const chars = ' .:-=+*#%@';
  let bgTimer = 0;
  function buildBg() {
    if (!bg) return;
    const fs = parseFloat(getComputedStyle(bg).fontSize) || 10;
    const cw = fs * 0.6;
    const ch = fs;
    const cols = Math.max(40, Math.ceil(window.innerWidth / cw));
    const rows = Math.max(20, Math.ceil(window.innerHeight / ch));
    let out = '';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const nx = x / cols;
        const ny = y / rows;
        const dx = nx - .66;
        const dy = ny - .44;
        const r = Math.sqrt(dx * dx * 1.15 + dy * dy);
        const wave = .5 + .5 * Math.sin(nx * 13 + ny * 6.5 + r * 21);
        const v = Math.max(0, 1 - r * 1.75) * .62 + wave * .22;
        const i = Math.min(chars.length - 1, Math.max(0, Math.floor(v * (chars.length - 1))));
        out += chars[i];
      }
      out += '\n';
    }
    bg.textContent = out;
  }
  buildBg();
  window.addEventListener('resize', function () {
    clearTimeout(bgTimer);
    bgTimer = setTimeout(buildBg, 180);
  });

  /* full-screen scramble -> duke */
  let scrambleRun = 0;
  let scrambleRAF = 0;

  function smoothstep(a, b, x) {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  }

  function setLandingLoading(t, done) {
    const fill = document.getElementById('llFill');
    const pct = document.getElementById('llPct');
    const tag = document.getElementById('llTag');
    if (fill) fill.style.width = Math.round(t * 100) + '%';
    if (pct) pct.textContent = String(Math.round(t * 100)).padStart(2, '0') + '%';
    if (done && tag) tag.textContent = 'ACCESS GRANTED';
  }

  function revealInstant() {
    scrambleRun++;
    cancelAnimationFrame(scrambleRAF);
    if (scrambleCanvas) {
      scrambleCanvas.style.opacity = '0';
      scrambleCanvas.classList.remove('is-active');
    }
    if (canvas) canvas.style.opacity = '1';
    root.classList.remove('is-scrambling');
    setLandingLoading(1, true);
  }

  function revealAfterScramble(token) {
    if (token !== scrambleRun) return;
    if (scrambleCanvas) scrambleCanvas.style.opacity = '0';
    if (canvas) canvas.style.opacity = '1';
    root.classList.remove('is-scrambling');
    setLandingLoading(1, true);
    setTimeout(function () {
      if (token === scrambleRun && scrambleCanvas) scrambleCanvas.classList.remove('is-active');
    }, 500);
  }

  async function runScramble() {
    if (!scrambleCanvas || !canvas || canvas.hidden || !canvas.width) {
      revealInstant();
      return;
    }
    if (prefersReduced) {
      revealInstant();
      return;
    }

    const token = ++scrambleRun;
    cancelAnimationFrame(scrambleRAF);
    root.classList.add('is-scrambling');
    canvas.style.opacity = '0';

    let sourceImg = null;
    try {
      sourceImg = await new Promise(function (resolve) {
        const im = new Image();
        im.onload = function () { resolve(im); };
        im.onerror = function () { resolve(null); };
        im.src = 'src/img/wave-transparent.png';
      });
    } catch (err) {
      sourceImg = null;
    }
    if (token !== scrambleRun) return;

    requestAnimationFrame(function () {
      if (token !== scrambleRun) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        revealInstant();
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = window.innerWidth;
      const H = window.innerHeight;
      scrambleCanvas.width = Math.round(W * dpr);
      scrambleCanvas.height = Math.round(H * dpr);
      const sctx = scrambleCanvas.getContext('2d');
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.clearRect(0, 0, W, H);
      scrambleCanvas.classList.add('is-active');
      scrambleCanvas.style.opacity = '1';

      const cellW = 10;
      const cellH = 16;
      const cols = Math.max(1, Math.ceil(W / cellW));
      const rows = Math.max(1, Math.ceil(H / cellH));
      const sampleW = Math.max(1, Math.round(rect.width / cellW));
      const sampleH = Math.max(1, Math.round(sampleW * rect.height / rect.width));
      let image = null;
      try {
        const sample = document.createElement('canvas');
        sample.width = sampleW;
        sample.height = sampleH;
        const sampleCtx = sample.getContext('2d');
        sampleCtx.drawImage(sourceImg || canvas, 0, 0, sampleW, sampleH);
        image = sampleCtx.getImageData(0, 0, sampleW, sampleH);
      } catch (err) {
        image = null;
      }
      dbg('sample=' + sampleW + 'x' + sampleH + ' img=' + (image ? 'ok' : 'null') + ' rect=' + Math.round(rect.width) + 'x' + Math.round(rect.height) + ' src=' + (sourceImg ? 'photo' : 'canvas'));

      const ramp = ' .:-=+*#%@';
      const noise = '.:-=+*#%@<>/\\[]{}()01';
      const targets = new Array(cols * rows);
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const maxDist = Math.max(1, Math.hypot(rect.width / 2, rect.height / 2));
      let count = 0;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const px = x * cellW + cellW / 2;
          const py = y * cellH + cellH / 2;
          if (image && px >= rect.left && px <= rect.left + rect.width && py >= rect.top && py <= rect.top + rect.height) {
            const u = (px - rect.left) / rect.width;
            const v = (py - rect.top) / rect.height;
            const sx = Math.min(sampleW - 1, Math.max(0, Math.floor(u * sampleW)));
            const sy = Math.min(sampleH - 1, Math.max(0, Math.floor(v * sampleH)));
            const i = (sy * sampleW + sx) * 4;
            const a = image.data[i + 3];
            if (a > 8) {
              const r = image.data[i];
              const g = image.data[i + 1];
              const b = image.data[i + 2];
              const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
              let ci = Math.floor(lum * (ramp.length - 1));
              ci = Math.max(0, Math.min(ramp.length - 1, ci));
              const d = Math.hypot(px - centerX, py - centerY) / maxDist;
              targets[y * cols + x] = {
                ch: ramp[ci],
                color: 'rgb(' + r + ',' + g + ',' + b + ')',
                delay: (.3 + d * 1.15 + Math.random() * .3) / 2.4
              };
              count++;
            }
          }
        }
      }
      dbg('targets=' + count + ' cols=' + cols + ' rows=' + rows);

      const start = performance.now();
      const duration = 2.4;
      const fastParam = parseFloat(params.get('fast'));
      const speed = Number.isFinite(fastParam) && fastParam > 0 ? fastParam : 1;
      const total = duration / speed;
      let last = 0;
      const rand = function () {
        return noise[(Math.random() * noise.length) | 0];
      };

      function frame(now) {
        if (token !== scrambleRun) return;
        const t = Math.min(1, (now - start) / (total * 1000));
        setLandingLoading(t, false);
        if (now - last < 33) {
          scrambleRAF = requestAnimationFrame(frame);
          return;
        }
        last = now;
        sctx.clearRect(0, 0, W, H);

        sctx.font = '600 14px "JetBrains Mono", monospace';
        sctx.textBaseline = 'top';

        const outsideAlpha = 1 - smoothstep(.25, .875, t);
        dbg('t=' + t.toFixed(2) + ' targets=' + count + ' out=' + outsideAlpha.toFixed(2));
        if (outsideAlpha > 0) {
          sctx.fillStyle = 'rgba(95,179,179,' + (.20 * outsideAlpha) + ')';
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              if (targets[y * cols + x]) continue;
              if (Math.random() > .38) continue;
              sctx.fillText(rand(), x * cellW, y * cellH);
            }
          }
          sctx.fillStyle = 'rgba(232,163,61,' + (.14 * outsideAlpha) + ')';
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              if (targets[y * cols + x]) continue;
              if (Math.random() > .22) continue;
              sctx.fillText(rand(), x * cellW, y * cellH);
            }
          }
        }

        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const target = targets[y * cols + x];
            if (!target) continue;
            if (t < target.delay) {
              sctx.fillStyle = 'rgba(138,148,144,' + (.38 * (1 - t)) + ')';
              sctx.fillText(rand(), x * cellW, y * cellH);
            } else {
              sctx.fillStyle = target.color;
              sctx.fillText(target.ch, x * cellW, y * cellH);
            }
          }
        }

        if (t < 1) {
          scrambleRAF = requestAnimationFrame(frame);
        } else {
          revealAfterScramble(token);
        }
      }

      scrambleRAF = requestAnimationFrame(frame);
    });
  }

  /* replay */
  function replay() {
    if (canvas && !canvas.hidden && canvas.width) {
      runScramble();
      return;
    }
    root.classList.remove('play');
    void root.offsetWidth;
    root.classList.add('play');
  }
  landing.querySelector('#replay').addEventListener('click', replay);
  requestAnimationFrame(function () { root.classList.add('play'); });

  /* live / static */
  let stopLive = null;
  const params = new URLSearchParams(location.search);

  async function startLive() {
    if (location.protocol === 'file:') {
      throw new Error('live needs a local server');
    }
    const engine = await import('./vendor/asciify-engine.js');
    if (stopLive) stopLive();
    stopLive = await engine.asciify('src/img/wave-transparent.png', canvas, {
      fontSize: 16,
      options: {
        charset: ' .:-=+*#%@',
        colorMode: 'fullcolor',
        invert: false,
        hoverEffect: 'trail',
        hoverStrength: .4,
        animationStyle: 'none'
      }
    });
  }

  function showFallback(message) {
    if (stopLive) {
      stopLive();
      stopLive = null;
    }
    canvas.hidden = true;
    pre.hidden = false;
    revealInstant();
    modeLabel.textContent = 'offline';
    modeDot.classList.add('is-static');
    if (artLabel) artLabel.textContent = 'wave.txt · fallback';
    hint.textContent = message;
    hint.classList.add('is-error');
  }

  if (location.protocol === 'file:') {
    showFallback('live needs a local server');
  } else {
    startLive().then(function () {
      pre.hidden = true;
      canvas.hidden = false;
      canvas.style.opacity = '0';
      hint.classList.remove('is-error');
      hint.textContent = 'pointer over the art';
      runScramble();
    }).catch(function (err) {
      console.warn(err);
      showFallback('live unavailable — fallback');
    });
  }

  window.addEventListener('landing:enter', function () {
    scrambleRun++;
    cancelAnimationFrame(scrambleRAF);
    if (stopLive) { stopLive(); stopLive = null; }
  });

  window.addEventListener('pagehide', function () {
    scrambleRun++;
    cancelAnimationFrame(scrambleRAF);
    if (stopLive) stopLive();
  });
})();
