// Main-menu ambience: the wall pans a little as you scroll, and the menu fly buzzes around.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- wall pan: top of the page shows the top of the wall, bottom shows the bottom (±20vh) ----
  const wall = document.getElementById('wall');
  const pan = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    wall.style.setProperty('--pan', `${((0.5 - p) * 40).toFixed(3)}vh`);
  };
  if (!reduced) { addEventListener('scroll', pan, { passive: true }); addEventListener('resize', pan); pan(); }

  // ---- the fly ----
  const meta = window.ISAAC_SPRITES && window.ISAAC_SPRITES.fly;
  if (reduced || !meta) return;
  const [n, w, h, fps] = meta;
  const fly = document.createElement('div');
  fly.id = 'fly';
  fly.setAttribute('aria-hidden', 'true');
  fly.style.cssText = `--w:${w}px;--h:${h}px;--n:${n};--d:${(n / fps).toFixed(2)}s`;
  document.body.appendChild(fly);

  // wanders toward a random spot, wobbling on the way, and picks a new spot when it gets close
  let x = innerWidth * 0.8, y = innerHeight * 0.3, vx = 0, vy = 0, tx = x, ty = y, last = performance.now();
  const pick = () => { tx = 40 + Math.random() * (innerWidth - 80); ty = 40 + Math.random() * (innerHeight - 80); };
  pick();
  const step = (now) => {
    const dt = Math.min(3, (now - last) / 16.67);  // in 60 fps frames
    last = now;
    const dx = tx - x, dy = ty - y;
    if (dx * dx + dy * dy < 900 || Math.random() < 0.004 * dt) pick();
    vx += (dx * 0.0025 + (Math.random() - 0.5) * 1.6) * dt;
    vy += (dy * 0.0025 + (Math.random() - 0.5) * 1.6) * dt;
    const damp = Math.pow(0.93, dt);
    vx *= damp; vy *= damp;
    const sp = Math.hypot(vx, vy), max = 6;
    if (sp > max) { vx *= max / sp; vy *= max / sp; }
    x = Math.max(20, Math.min(innerWidth - 20, x + vx * dt));
    y = Math.max(20, Math.min(innerHeight - 20, y + vy * dt));
    fly.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
})();
