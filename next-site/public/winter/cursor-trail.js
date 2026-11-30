(() => {
  const eligibility = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const life = 320;
  let canvas, ctx, frame = 0, last;
  const sparks = [];

  function resize() {
    if (!canvas) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = undefined;
    sparks.length = 0;
    ctx?.clearRect(0, 0, innerWidth, innerHeight);
  }

  function draw(now) {
    frame = 0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    while (sparks.length && now - sparks[0].time >= life) sparks.shift();
    for (const point of sparks) {
      const age = Math.max(0, (now - point.time) / life);
      const size = point.size * (1 - .58 * age);
      ctx.save();
      ctx.translate(point.x, point.y + 7 * age);
      ctx.rotate(point.angle);
      ctx.globalAlpha = .92 * (1 - age) ** 1.4;
      ctx.lineWidth = .9;
      ctx.strokeStyle = '#8d693e';
      ctx.fillStyle = point.ice ? '#fff9eb' : '#efd3a4';
      ctx.beginPath();
      ctx.moveTo(0, -size);
      for (let i = 1; i < 8; i++) {
        const a = i * Math.PI / 4;
        const r = i % 2 ? size * .29 : size;
        ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (sparks.length) frame = requestAnimationFrame(draw);
  }

  function follow(event) {
    if (!eligibility.matches || event.pointerType !== 'mouse') return;
    if (!document.querySelector('[data-winter-cursor]')) {
      if (frame) clear();
      return;
    }
    if (!canvas) {
      const layer = document.createElement('canvas');
      ctx = layer.getContext('2d');
      if (!ctx) return;
      layer.setAttribute('aria-hidden', 'true');
      layer.dataset.winterTrail = '';
      layer.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2000;';
      document.body.append(layer);
      canvas = layer;
      resize();
    }
    const { clientX: x, clientY: y } = event;
    const gap = last ? Math.hypot(x - last.x, y - last.y) : 0;
    if (last && gap < 8) return;
    const time = performance.now();
    const count = last && gap < 180 ? Math.min(7, Math.floor(gap / 8)) : 1;
    for (let step = 1; step <= count; step++) {
      const t = step / count;
      const start = last && count > 1 ? last : { x, y };
      sparks.push({
        x: start.x + (x - start.x) * t + (Math.random() - .5) * 5,
        y: start.y + (y - start.y) * t + (Math.random() - .5) * 5,
        size: 3 + Math.random() * 3,
        angle: Math.random() * Math.PI / 2,
        ice: Math.random() > .5,
        time,
      });
    }
    if (sparks.length > 60) sparks.splice(0, sparks.length - 60);
    last = { x, y };
    if (!frame) frame = requestAnimationFrame(draw);
  }

  // Do not replace the native cursor or draw anything without a mouse.
  window.addEventListener('pointermove', follow, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('blur', clear);
  document.documentElement.addEventListener('pointerleave', () => { last = undefined; });
  eligibility.addEventListener('change', clear);
})();
