/* ============================================================
   ASCII fields — shapes drawn in Java code.
   A field of dim code; the cells under a shape's dark ink light up
   (white drops out), so it reads on a dark page.
   Used by the intro Duke, the whoami avatar and the section titles.
   ============================================================ */
(function () {
  const CODE = 'public class HelloWorld { public static void main(String[] args) { System.out.println("Hello, World!"); } } ' +
    'enum Type { WORD, NUMBER, SYMBOL, EOF } record Token(Type type, String text, int line) {} ' +
    'List<Token> scan(String src) { var out = new ArrayList<Token>(); int i = 0; while (i < src.length()) { char c = src.charAt(i); ' +
    'if (Character.isWhitespace(c)) { i++; continue; } int start = i; while (i < src.length() && Character.isLetter(src.charAt(i))) i++; ' +
    'if (i == start) i++; out.add(new Token(Type.WORD, src.substring(start, i), 1)); } return out; } ';
  const GLYPHS = '01<>{}[]=+*#%$/\\|';
  const FROM = [237, 230, 214];
  const TO = [242, 255, 0];
  const NOSE = [255, 58, 72];
  const BUILD = 2.1; // seconds until every cell has settled
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* shape: { image } or { text }, cut: dense code trimmed to the exact ink, for line art too fine for whole characters; box: element the shape is fitted into; size: font px for a given width */
  function asciiField(canvas, shape, box, size) {
    const ctx = canvas.getContext('2d');
    const backdrop = document.createElement('canvas');
    const art = document.createElement('canvas');
    let place;
    let W, H, dpr, fs, cw, lh, cols, rows;
    let cells = [];
    let shownRow = -1;
    let start = null;
    let last = 0;
    let raf = 0;

    const font = function (weight) { return weight + ' ' + fs + 'px "JetBrains Mono", monospace'; };
    const charAt = function (x, y, row) { return CODE[((y + row) * cols + x) % CODE.length]; };

    function layout() {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = backdrop.width = art.width = Math.round(W * dpr);
      canvas.height = backdrop.height = art.height = Math.round(H * dpr);
      fs = size(W);
      lh = Math.round(fs * 1.2);
      ctx.font = font(400);
      cw = ctx.measureText('M').width;
      cols = Math.ceil(W / cw);
      rows = Math.ceil(H / lh);
      shownRow = -1;

      /* One pixel per character cell, with Duke fitted inside the stage box. */
      const area = box.getBoundingClientRect();
      const origin = canvas.getBoundingClientRect();
      const ratio = shape.image ? shape.image.width / shape.image.height : shape.text.length * .6 / .8;
      const h = Math.min(area.height, area.width / ratio);
      const w = h * ratio;
      const left = area.left - origin.left + (shape.image ? (area.width - w) / 2 : 0);
      const top = area.top - origin.top + (area.height - h) / (shape.cut ? 1 : 2); // line art stands on the bottom edge
      place = [left, top, w, h];
      const sample = document.createElement('canvas');
      sample.width = cols;
      sample.height = rows;
      const sctx = sample.getContext('2d');
      sctx.imageSmoothingQuality = 'high';
      if (shape.image) {
        sctx.drawImage(shape.image, left / cw, top / lh, w / cw, h / lh);
      } else {
        sctx.scale(1 / cw, 1 / lh);
        sctx.font = '800 ' + h / .8 + 'px "JetBrains Mono", monospace';
        sctx.fillText(shape.text, left, top + h * .94);
      }
      const px = sctx.getImageData(0, 0, cols, rows).data;

      cells = [];
      for (let i = 0; i < cols * rows; i++) {
        const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], a = px[i * 4 + 3] / 255;
        const nose = r - g > 60;
        const ink = (1 - (r + g + b) / 765) * a;
        if (!nose && ink < (shape.cut ? .01 : .3)) continue;
        const x = i % cols;
        const y = Math.floor(i / cols);
        const k = Math.max(0, Math.min(1, ((x * cw - left) / w) * .35 + ((y * lh - top) / h) * .65));
        const color = nose ? NOSE : FROM.map(function (v, n) { return Math.round(v + (TO[n] - v) * k); });
        cells.push({ x: x, y: y, color: 'rgb(' + color + ')', at: .2 + Math.random() * 1.5 });
      }
    }

    function drawBackdrop(row) {
      const g = backdrop.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.font = font(400);
      g.fillStyle = '#1b2724';
      for (let y = 0; y < rows; y++) {
        let line = '';
        for (let x = 0; x < cols; x++) line += charAt(x, y, row);
        g.fillText(line, 0, (y + 1) * lh);
      }
      shownRow = row;
    }

    function drawArt(row, t) {
      const g = art.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgb(' + FROM + ')';
      g.globalAlpha = .45;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
      g.font = font(800);
      for (let y = 0; y < rows; y++) {
        let line = '';
        for (let x = 0; x < cols; x++) line += charAt(x, y, row);
        g.fillText(line, 0, (y + 1) * lh);
      }
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(shape.image, place[0], place[1], place[2], place[3]);
      g.globalCompositeOperation = 'source-over';
      cells.forEach(function (c) { if (t < c.at) g.clearRect(c.x * cw, c.y * lh, cw + .5, lh + .5); });
    }

    function draw(t) {
      const row = reduced ? 0 : Math.floor(t);
      if (row === shownRow && t > BUILD) return;
      if (row !== shownRow) drawBackdrop(row);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(backdrop, 0, 0);
      if (shape.cut) {
        drawArt(row, t);
        ctx.drawImage(art, 0, 0);
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = font(800);
      cells.forEach(function (c) {
        if (t < c.at) return;
        const settling = t < c.at + .35;
        const code = charAt(c.x, c.y, row);
        const ch = settling || code === ' ' ? GLYPHS[(settling ? Math.random() * GLYPHS.length : c.x + c.y) % GLYPHS.length | 0] : code;
        ctx.fillStyle = c.color;
        ctx.globalAlpha = .16;
        ctx.fillRect(c.x * cw, c.y * lh + 2, cw + .5, lh + .5);
        ctx.globalAlpha = settling ? .6 : 1;
        ctx.fillText(ch, c.x * cw, (c.y + 1) * lh);
      });
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (now - last < 40) return;
      last = now;
      draw((now - start) / 1000);
    }

    const time = function () { return reduced ? BUILD : start === null ? 0 : (performance.now() - start) / 1000; };
    new ResizeObserver(function () { layout(); draw(time()); }).observe(canvas);
    if (reduced) return;
    new IntersectionObserver(function (entries) {
      cancelAnimationFrame(raf);
      if (!entries[entries.length - 1].isIntersecting) return;
      if (start === null) start = performance.now();
      raf = requestAnimationFrame(tick);
    }).observe(canvas);
  }

  const fontReady = document.fonts.load('800 11px "JetBrains Mono"').catch(function () {});

  function imageField(canvas, src, box, size, cut) {
    const image = new Image();
    image.src = src;
    Promise.all([image.decode(), fontReady])
      .then(function () { asciiField(canvas, { image: image, cut: cut }, box, size); })
      .catch(function (err) { console.warn('[ascii] image unavailable', src, err); });
  }

  imageField(document.getElementById('dukeField'), 'src/img/wave-transparent.png',
    document.getElementById('dukeStage'), function (W) { return W > 900 ? 9 : 6; });
  const avatar = document.getElementById('dukeAvatar');
  imageField(avatar, 'src/img/duke-avatar.webp', avatar, function () { return 6; });
  const vagabond = document.getElementById('vagabondArt');
  imageField(vagabond, 'src/img/vagabond-ink.webp', vagabond, function (W) { return W > 400 ? 8 : 6; }, true);
  const dragon = document.getElementById('dragonArt');
  imageField(dragon, 'src/img/dragon-ink.webp', dragon, function (W) { return W > 700 ? 8 : 6; }, true);
  fontReady.then(function () {
    document.querySelectorAll('.ascii-title').forEach(function (canvas) {
      asciiField(canvas, { text: canvas.dataset.text }, canvas, function (W) { return W > 700 ? 8 : 4; });
    });
  });

  document.querySelector('#asciiLanding .terminal').classList.add('play');
})();
