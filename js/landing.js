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
  const dukeBg = landing.querySelector('#dukeBg');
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

  /* source image, shared by the scramble and the solid cutout */
  let sourceCache = null;
  let sourcePromise = null;

  function cutoutFromImage(im) {
    const c = document.createElement('canvas');
    c.width = im.width;
    c.height = im.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0, 0);
    let frame;
    try {
      frame = ctx.getImageData(0, 0, c.width, c.height);
    } catch (err) {
      return im;
    }
    const w = c.width;
    const h = c.height;
    const data = frame.data;
    const visited = new Uint8Array(w * h);
    const stack = [];
    const isWhite = function (p) {
      const i = p * 4;
      return data[i] > 225 && data[i + 1] > 225 && data[i + 2] > 225;
    };
    const push = function (x, y) {
      const p = y * w + x;
      if (!visited[p] && isWhite(p)) {
        visited[p] = 1;
        stack.push(p);
      }
    };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (stack.length) {
      const p = stack.pop();
      const x = p % w;
      const y = (p - x) / w;
      data[p * 4 + 3] = 0;
      if (x > 0) push(x - 1, y);
      if (x < w - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < h - 1) push(x, y + 1);
    }
    /* Eat the pale anti-aliased fringe left by the white matte. */
    for (let pass = 0; pass < 2; pass++) {
      const kill = [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x;
          const i = p * 4;
          if (data[i + 3] === 0) continue;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (lum < 218) continue;
          if ((x > 0 && data[(p - 1) * 4 + 3] === 0) ||
              (x < w - 1 && data[(p + 1) * 4 + 3] === 0) ||
              (y > 0 && data[(p - w) * 4 + 3] === 0) ||
              (y < h - 1 && data[(p + w) * 4 + 3] === 0)) {
            kill.push(i);
          }
        }
      }
      for (let k = 0; k < kill.length; k++) data[kill[k] + 3] = 0;
    }
    /* Blacken the outer anti-aliased fringe so no pale sticker outline is left. */
    for (let pass = 0; pass < 2; pass++) {
      const fixes = [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x;
          const i = p * 4;
          if (data[i + 3] === 0) continue;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (lum < 26) continue;
          if ((x > 0 && data[(p - 1) * 4 + 3] === 0) ||
              (x < w - 1 && data[(p + 1) * 4 + 3] === 0) ||
              (y > 0 && data[(p - w) * 4 + 3] === 0) ||
              (y < h - 1 && data[(p + w) * 4 + 3] === 0)) {
            fixes.push(i);
          }
        }
      }
      for (let k = 0; k < fixes.length; k++) {
        data[fixes[k]] = 7;
        data[fixes[k] + 1] = 9;
        data[fixes[k] + 2] = 10;
      }
    }
    ctx.putImageData(frame, 0, 0);
    return c;
  }

  function loadSourceImage() {
    if (sourceCache) return Promise.resolve(sourceCache);
    if (sourcePromise) return sourcePromise;
    sourcePromise = new Promise(function (resolve) {
      const im = new Image();
      im.onload = function () {
        sourceCache = cutoutFromImage(im);
        resolve(sourceCache);
      };
      im.onerror = function () { resolve(null); };
      im.src = 'src/img/wave-transparent.png';
    });
    return sourcePromise;
  }

  /* full-screen scramble -> duke */
  let scrambleRun = 0;
  let scrambleRAF = 0;

  function smoothstep(a, b, x) {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  }

  /* ---------- animated ascii halo behind the cutout ---------- */
  const bgChars = ' .:-=+*#%@';
  let bgRaf = 0;

  function sizeDukeBg() {
    if (!dukeBg) return null;
    const stage = dukeBg.parentElement;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(rect.width * dpr);
    const bh = Math.round(rect.height * dpr);
    if (dukeBg.width !== bw || dukeBg.height !== bh) {
      dukeBg.width = bw;
      dukeBg.height = bh;
    }
    return { w: rect.width, h: rect.height, dpr: dpr };
  }

  function drawDukeBg(now) {
    if (!dukeBg) return;
    const size = sizeDukeBg();
    if (!size) {
      if (!prefersReduced) bgRaf = requestAnimationFrame(drawDukeBg);
      return;
    }
    const ctx = dukeBg.getContext('2d');
    ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const cellW = 10;
    const cellH = 16;
    const cols = Math.ceil(size.w / cellW);
    const rows = Math.ceil(size.h / cellH);
    const t = now * .001;
    const cx = size.w * (size.w <= 700 ? .5 : .56);
    const cy = size.h / 2;
    const rx = size.w * (size.w <= 700 ? .5 : .28);
    const ry = size.h * .92;
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textBaseline = 'top';
    for (let y = 0; y < rows; y++) {
      const py = y * cellH + 8;
      for (let x = 0; x < cols; x++) {
        const px = x * cellW + 5;
        const nx = (px - cx) / rx;
        const ny = (py - cy) / ry;
        const d = Math.sqrt(nx * nx + ny * ny);
        if (d > 1.12) continue;
        const u = (px - cx) / size.w;
        const v = (py - cy) / size.h;
        const wave =
          Math.sin(u * 24 + Math.sin(v * 17 + t * .6) * 1.8 + t * 1.1) +
          .62 * Math.sin(v * 30 - t * .9 + u * 9) +
          .34 * Math.sin((u + v) * 44 + t * .4);
        let val = .5 + wave * .21;
        val += (Math.sin(px * 12.9898 + py * 78.233 + t * 2.1) * .5 + .5) * .08;
        val = Math.max(0, Math.min(1, val));
        const ch = bgChars[Math.floor(val * (bgChars.length - 1))];
        if (ch === ' ') continue;
        const fade = Math.max(0, Math.min(1, (1.12 - d) / .38));
        const alpha = (.1 + val * .5) * fade;
        if (alpha < .02) continue;
        ctx.fillStyle = val > .78
          ? 'rgba(242,255,0,' + alpha.toFixed(3) + ')'
          : 'rgba(0,240,255,' + alpha.toFixed(3) + ')';
        ctx.fillText(ch, x * cellW, y * cellH);
      }
    }
    if (!prefersReduced) bgRaf = requestAnimationFrame(drawDukeBg);
  }

  function startDukeBg() {
    if (!dukeBg) return;
    cancelAnimationFrame(bgRaf);
    bgRaf = requestAnimationFrame(drawDukeBg);
  }

  function stopDukeBg() {
    cancelAnimationFrame(bgRaf);
    bgRaf = 0;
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
  }

  function revealAfterScramble(token) {
    if (token !== scrambleRun) return;
    if (scrambleCanvas) scrambleCanvas.style.opacity = '0';
    if (canvas) canvas.style.opacity = '1';
    root.classList.remove('is-scrambling');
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

    let sourceImg = await loadSourceImage();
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
              /* Dark pixels get the dense marks: the figure reads as a cutout. */
              let ci = Math.floor((1 - lum) * (ramp.length - 1));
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
      const duration = 1.8;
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

  requestAnimationFrame(function () {
    root.classList.add('play');
  });
  if (dukeBg) {
    if ('IntersectionObserver' in window) {
      const bgIO = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) startDukeBg();
        else stopDukeBg();
      }, { threshold: .01 });
      bgIO.observe(dukeBg);
    } else {
      startDukeBg();
    }
  }
  if ('IntersectionObserver' in window) {
    const introIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) return;
      /* Scrolled away mid-scramble: stop the fixed overlay, show the result. */
      scrambleRun++;
      cancelAnimationFrame(scrambleRAF);
      revealInstant();
    }, { threshold: 0 });
    introIO.observe(landing);
  }

  /* live / static */
  const params = new URLSearchParams(location.search);

  let dukeRO = null;
  let dukeResizeRaf = 0;

  function fitDuke() {
    if (!sourceCache || !canvas || canvas.hidden) return;
    const stage = canvas.parentElement;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = 2;
    const scale = Math.min(rect.width / sourceCache.width, rect.height / sourceCache.height);
    const w = Math.max(1, Math.floor(sourceCache.width * scale));
    const h = Math.max(1, Math.floor(sourceCache.height * scale));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sourceCache, 0, 0, w, h);
  }

  function scheduleDukeFit() {
    cancelAnimationFrame(dukeResizeRaf);
    dukeResizeRaf = requestAnimationFrame(fitDuke);
  }

  function cleanupDuke() {
    stopDukeBg();
    if (dukeRO) {
      dukeRO.disconnect();
      dukeRO = null;
    }
    window.removeEventListener('resize', scheduleDukeFit);
    cancelAnimationFrame(dukeResizeRaf);
  }

  function showFallback(message) {
    cleanupDuke();
    canvas.hidden = true;
    pre.hidden = false;
    revealInstant();
    modeLabel.textContent = 'offline';
    modeDot.classList.add('is-static');
    if (artLabel) artLabel.textContent = 'duke.txt · fallback';
    hint.textContent = message;
    hint.classList.add('is-error');
  }

  function startDuke() {
    pre.hidden = true;
    canvas.hidden = false;
    canvas.style.opacity = '0';
    fitDuke();
    const stage = canvas.parentElement;
    if (stage && window.ResizeObserver) {
      dukeRO = new ResizeObserver(scheduleDukeFit);
      dukeRO.observe(stage);
    } else {
      window.addEventListener('resize', scheduleDukeFit);
    }
    hint.classList.remove('is-error');
    hint.textContent = 'scroll ↓';
    runScramble();
  }

  loadSourceImage().then(function (img) {
    if (!img) {
      showFallback('image unavailable — fallback');
      return;
    }
    startDuke();
  });

  window.addEventListener('pagehide', function () {
    scrambleRun++;
    cancelAnimationFrame(scrambleRAF);
    cleanupDuke();
  });
})();
