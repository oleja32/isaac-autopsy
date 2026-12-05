// Fits the game's paper sheets and popup strips to any box at exactly 2x, without stretching a single pixel.
//
// A box narrower than the sheet gets a vertical band cut out of the sheet's middle; a wider box gets a band
// copied in next to itself. isaac-autopsy-tools/build_theme.py picked, for every band length, the spot where the columns
// on both sides of the cut look alike, so the join can't be seen. Heights work the same way with rows.
// The result is painted as the element's background; until then the element shows a flat paper colour.
(() => {
  const THEME = window.ISAAC_THEME;
  if (!THEME) return;
  const SCALE = 2;
  const KINDS = [
    // [selector, sheet, image]  - first match wins
    ['.diary', 'paper', 'assets/theme/paper-tan.webp'],
    ['.paper', 'paper', 'assets/theme/paper.webp'],
    ['.tabs button[aria-selected="false"]', 'strip-white', 'assets/theme/strip-white.webp'],
    ['.tools input[type="search"]', 'strip-white', 'assets/theme/strip-white.webp'],
    ['.btn, .tabs button', 'strip', 'assets/theme/strip.webp'],
  ];
  const SELECTOR = KINDS.map((k) => k[0]).join(', ');

  const images = {};
  const image = (src) => images[src] || (images[src] = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  }));

  // [srcStart, dstStart, length] runs of consecutive source indices
  function runs(idx) {
    const out = [];
    idx.forEach((s, d) => {
      const last = out[out.length - 1];
      if (last && s === last[0] + last[2] && d === last[1] + last[2]) last[2]++;
      else out.push([s, d, 1]);
    });
    return out;
  }

  // How to build one torn edge t pixels long from a sheet edge n pixels long (see isaac-autopsy-tools/build_theme.py):
  // up to n, a precomputed path of runs with exact joins; past n, the sheet plus copied-in bands whose
  // joins are exact.
  function edgeRuns(t, n, plan) {
    if (t <= n) {
      const fit = plan.fit[t] && plan.fit[t].length ? plan.fit[t] : plan.fit.find((f, len) => len >= t && f.length);
      let d = 0;
      return fit.map(([s, len]) => { const r = [s, d, Math.min(len, t - d)]; d += len; return r; }).filter((r) => r[2] > 0);
    }
    const idx = Array.from({ length: n }, (_, i) => i);
    const bands = plan.ins.map((a, len) => [len, a]).filter(([len, a]) => len > 0 && a >= 0).sort((x, y) => y[0] - x[0]);
    let left = t - n;
    while (left > 0) {
      const pick = bands.find(([len]) => len <= left);
      if (!pick) break;
      const [len, a] = pick;
      const band = [];
      for (let i = a; i < a + len; i++) band.push(i);
      idx.splice(idx.indexOf(a + len), 0, ...band);
      left -= len;
    }
    while (idx.length < t) idx.splice(idx.length >> 1, 0, idx[idx.length >> 1]);  // never needed in practice
    return runs(idx);
  }

  const kindOf = (el) => KINDS.find(([sel]) => el.matches(sel));

  // Soaks a fitted sheet's torn edges in blood, like the game's completion note once Delirium is beaten
  // (data-blood="1" on the element). Colours are the game's: dark blood at the edge, red further in,
  // a pale pink soak line where it runs into the paper, a few spatters; the outline turns dark red where
  // the blood reaches it. How far it reaches wanders smoothly along the edge (seeded, so it never jumps).
  function bleed(canvas, w, h) {
    const ctx = canvas.getContext('2d');
    const im = ctx.getImageData(0, 0, w, h);
    const d = im.data;
    const at = (x, y) => (y * w + x) * 4;
    // any light, solid pixel takes blood: the paper itself, its lighter flecks and the pale lip along the
    // bottom edge; the dark outline is handled separately and the see-through shadow stays shadow
    const isPaper = (i) => d[i + 3] === 255 && 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] >= 140;
    // distance (in sheet pixels) from every paper pixel to the nearest non-paper pixel
    const dist = new Int32Array(w * h).fill(-1);
    const queue = new Int32Array(w * h);
    let qh = 0, qt = 0;
    for (let p = 0; p < w * h; p++) if (!isPaper(p * 4)) { dist[p] = 0; queue[qt++] = p; }
    while (qh < qt) {
      const p = queue[qh++], x = p % w, y = (p / w) | 0;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (dist[n] < 0) { dist[n] = dist[p] + 1; queue[qt++] = n; }
      }
    }
    // smooth value noise (two octaves) from a fixed seed
    let seed = 1234567;
    const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const grid = (cell) => {
      const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
      const g = Array.from({ length: gw * gh }, rand);
      return (x, y) => {
        const fx = x / cell, fy = y / cell, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0;
        const v = (i, j) => g[(y0 + j) * gw + (x0 + i)];
        const s = (t) => t * t * (3 - 2 * t);
        return (v(0, 0) * (1 - s(tx)) + v(1, 0) * s(tx)) * (1 - s(ty)) + (v(0, 1) * (1 - s(tx)) + v(1, 1) * s(tx)) * s(ty);
      };
    };
    const big = grid(14), small = grid(4);
    const DARK = [72, 7, 7], MID = [123, 12, 13], RED = [146, 15, 15], SOAK = [186, 109, 112];
    const set = (i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    const bloody = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (dist[p] <= 0) continue;
        // patchy like the game: deep blotches (up to ~11 sheet px, inside the text margin) with clean stretches
        const depth = 12 * Math.pow(big(x, y), 2.2) + 2.5 * small(x, y) - 1.2;
        if (depth <= 0) continue;
        const r = dist[p] / depth;
        if (r > 1.08) continue;
        const i = p * 4;
        set(i, r < 0.35 ? DARK : r < 0.6 ? MID : r <= 1 ? RED : SOAK);
        bloody[p] = 1;
      }
    }
    // the grey outline turns dark red next to blood, through its whole thickness (two passes, each
    // pass reaching one pixel further into the outline)
    for (let pass = 0; pass < 2; pass++) {
      const reddened = [];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x, i = p * 4;
          if (dist[p] !== 0 || d[i + 3] !== 255 || bloody[p]) continue;
          if (bloody[p - 1] || bloody[p + 1] || bloody[p - w] || bloody[p + w]) { set(i, (x + y) % 3 ? DARK : [90, 9, 9]); reddened.push(p); }
        }
      }
      for (const p of reddened) bloody[p] = 1;
    }
    // a few spatters just inside the soaked band
    const drops = Math.round((w + h) / 18);
    for (let k = 0; k < drops; k++) {
      const x = 2 + ((rand() * (w - 4)) | 0), y = 2 + ((rand() * (h - 4)) | 0), p = y * w + x;
      const depth = 12 * Math.pow(big(x, y), 2.2);
      if (depth < 3 || dist[p] < depth + 2 || dist[p] > depth + 7) continue;
      const size = rand() < 0.3 ? 2 : 1;
      for (let j = 0; j < size; j++) for (let i2 = 0; i2 < size; i2++) if (dist[p + j * w + i2] > 0) set((p + j * w + i2) * 4, RED);
    }
    ctx.putImageData(im, 0, 0);
  }

  async function paint(el) {
    const kind = kindOf(el);
    if (!kind) return;
    const [, sheetName, src] = kind;
    const meta = THEME[sheetName];
    const img = await image(src);
    if (!img || !el.isConnected) return;
    const w = Math.max(1, Math.ceil(el.offsetWidth / SCALE));
    const h = Math.max(1, Math.ceil(el.offsetHeight / SCALE));
    const blood = el.dataset.blood === '1';
    const key = `${src}|${w}x${h}|${blood ? 'blood' : ''}`;
    if (el.dataset.paper === key) return;
    const [T, R, B, L] = meta.edge;
    const H = meta.h;
    // 1) width: the top edge and the bottom edge are each cut where their own outline lines up
    //    (the plain paper in between follows the top edge's cuts)
    const wide = document.createElement('canvas');
    wide.width = w;
    wide.height = H;
    const wctx = wide.getContext('2d');
    wctx.imageSmoothingEnabled = false;
    for (const [sx, dx, cw] of edgeRuns(w, meta.w, meta.top)) wctx.drawImage(img, sx, 0, cw, H - B, dx, 0, cw, H - B);
    for (const [sx, dx, cw] of edgeRuns(w, meta.w, meta.bottom)) wctx.drawImage(img, sx, H - B, cw, B, dx, H - B, cw, B);
    // 2) height: the same with the left and right edges (strips have no side edges to fit)
    let canvas = wide;
    if (meta.left) {
      canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (const [sy, dy, ch] of edgeRuns(h, H, meta.left)) ctx.drawImage(wide, 0, sy, w - R, ch, 0, dy, w - R, ch);
      for (const [sy, dy, ch] of edgeRuns(h, H, meta.right)) ctx.drawImage(wide, w - R, sy, R, ch, w - R, dy, R, ch);
    }
    if (blood) bleed(canvas, w, h);
    el.dataset.paper = key;
    // swap the new sheet in only once the browser has decoded it; setting an undecoded image as the
    // background blanks the box for a moment (the sheet "blinks" when a box changes size)
    const url = await new Promise((resolve) => canvas.toBlob((b) => resolve(b ? URL.createObjectURL(b) : canvas.toDataURL())));
    const ready = new Image();
    ready.src = url;
    try { await ready.decode(); } catch (e) { /* show it anyway */ }
    if (el.dataset.paper !== key || !el.isConnected) {   // a newer paint has started meanwhile
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      return;
    }
    const old = el.dataset.paperUrl;
    el.style.backgroundImage = `url(${url})`;
    el.style.backgroundSize = `${w * SCALE}px ${h * SCALE}px`;
    el.classList.add('papered');
    el.dataset.paperUrl = url;
    // free the previous sheet once the new one is on screen
    if (old && old.startsWith('blob:')) requestAnimationFrame(() => requestAnimationFrame(() => URL.revokeObjectURL(old)));
  }

  // repaint when a box changes size, when new boxes appear, and when a tab is selected
  const pending = new Set();
  let queued = false;
  const queue = (el) => {
    pending.add(el);
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const list = [...pending];
      pending.clear();
      list.forEach(paint);
    });
  };
  const resize = new ResizeObserver((entries) => entries.forEach((e) => queue(e.target)));
  const watch = (el) => {
    if (el.dataset.paperWatched) return;
    el.dataset.paperWatched = '1';
    resize.observe(el);
    queue(el);
  };
  const scan = (root) => {
    if (root.matches && root.matches(SELECTOR)) watch(root);
    if (root.querySelectorAll) root.querySelectorAll(SELECTOR).forEach(watch);
  };
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes') { delete m.target.dataset.paper; queue(m.target); }
      m.addedNodes.forEach(scan);
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected', 'data-blood'] });
  scan(document.body);
  // the pixel fonts change box sizes once they load
  if (document.fonts) document.fonts.ready.then(() => document.querySelectorAll(SELECTOR).forEach(queue));
})();
