// Project the reply, request trace and quality comparison at different depths.
(() => {
  const cover = document.querySelector('.ops-cover');
  const stage = cover.querySelector('.ops-art');
  const pulse = stage.querySelector('.flow-pulse');
  const toggle = cover.querySelector('.flow-toggle');
  const canvas = cover.querySelector('.ops-flow');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const scene = stage.querySelector('.ops-scene');
  const reply = scene.querySelector('.ops-reply');
  const score = scene.querySelector('.ops-score');
  const curve = scene.querySelector('#trace-line');
  const marker = scene.querySelector('.trace-light');
  const length = curve.getTotalLength();
  scene.querySelector('.trace-area').setAttribute('d', curve.getAttribute('d') + 'V237H38Z');

  const { sin, PI } = Math;
  let width, height, cx, cy, scale, band, mobile;
  let time = 0, elapsed = 0, pan = 0, tilt = 0, scroll = 0;
  let targetX = 0, targetY = 0, targetScroll = 0;
  let visible = false, frame = 0, last = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;

  function resize() {
    const box = cover.getBoundingClientRect();
    const art = stage.getBoundingClientRect();
    if (!box.width) return;
    width = box.width;
    height = box.height;
    mobile = matchMedia('(max-width: 760px)').matches;
    cx = art.left - box.left + art.width * .5;
    cy = art.top - box.top + art.height * .69;
    scale = art.width / 8;
    // Limit the animated surface on large and high-density displays.
    const density = Math.min(devicePixelRatio, 1.5, Math.max(.8, 1080 / width));
    canvas.width = width * density;
    canvas.height = height * density;
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    band = ctx.createLinearGradient(0, 0, width, 0);
    band.addColorStop(0, '#baff62');
    band.addColorStop(.29, '#179c68');
    band.addColorStop(.56, '#36f58f');
    band.addColorStop(.76, '#35a379');
    band.addColorStop(1, '#a5fd54');
    if (visible) update();
  }

  function light(x, y, r) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 8);
    halo.addColorStop(0, '#f3ffb4');
    halo.addColorStop(.1, '#ceff88d9');
    halo.addColorStop(.25, '#abff685c');
    halo.addColorStop(1, '#5dff8b00');
    ctx.save();
    ctx.fillStyle = halo;
    ctx.fillRect(x - 8 * r, y - 8 * r, 16 * r, 16 * r);
    ctx.restore();
  }

  // The background tracks pass behind the pedestal, below the copy.
  function traces() {
    const base = mobile ? cy : height * .92;
    ctx.strokeStyle = band;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 12; i++) {
      const f = i / 12;
      const shift = sin(time * .36 + f * 3) + tilt;
      ctx.globalAlpha = .08 + .12 * f;
      ctx.beginPath();
      ctx.moveTo(-2, base + (f - .4) * scale * 1.4);
      ctx.bezierCurveTo(cx * .40, base + (1.8 - f * 2 + shift * .6) * scale,
        cx * .65, cy + (2.3 + f * 1.6 + pan * .6) * scale, cx, cy + f * scale);
      ctx.bezierCurveTo(cx + 2 * scale, cy - (1 + 1.8 * f) * scale,
        width - 2 * scale, cy + (2 - 4 * f + shift) * scale, width + 2, cy - (.4 + 2.8 * f) * scale);
      ctx.stroke();
    }
    ctx.fillStyle = '#aeffba';
    for (let i = 1; i <= 106; i++) {
      const depth = (i * .618) % 1;
      const x = cx + (sin(i * 61) * 5.9 + pan * depth * .55) * scale;
      const y = cy + (sin(7 * i) * 4.1 - 1.4 + sin(time * .4 + i) * .28 + tilt * depth) * scale;
      ctx.globalAlpha = (.58 + .33 * sin(i + time)) * depth;
      if (mobile ? y < cy - scale * 4.2 : x < width * .48) continue;
      if (i % 13 === 0) light(x, y, 1.9);
      else ctx.fillRect(x, y, 2 * depth, 2 * depth);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    traces();

    const yaw = pan * 5 + sin(time * .6) * 1.6;
    const pitch = -tilt * 4 + scroll * 5;
    // A single request goes from the chat bubble through the chart to the comparison.
    const phase = Math.min(1, elapsed / 2.6);
    const progress = Math.max(0, Math.min(1, (phase - .12) / .72));
    const point = curve.getPointAtLength(length * progress);
    scene.style.setProperty('--yaw', yaw + 'deg');
    scene.style.setProperty('--pitch', pitch + 'deg');
    marker.setAttribute('cx', point.x);
    marker.setAttribute('cy', point.y);
    marker.style.opacity = progress === 1 ? 0 : Math.min(1, sin(progress * PI) * 6);
    const launch = sin(Math.min(1, phase / .24) * PI);
    const complete = sin(Math.max(0, (phase - .74) / .26) * PI);
    reply.style.translate = `0 ${sin(time * 1.3) * 1.2 - launch * 1.4}cqw`;
    score.style.translate = `0 ${sin(time * 1.3 + 2.3) - complete * 1.4}cqw`;
    score.style.scale = 1 + complete * .05;
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < 1000 / 30 - 1) return;
    const dt = Math.min((now - last) / 1000, .08);
    last = now;
    time += dt;
    elapsed = (elapsed + dt) % 5;
    pan += (targetX - pan) * dt * 6;
    tilt += (targetY - tilt) * dt * 6;
    scroll += (targetScroll - scroll) * dt * 8;
    draw();
  }

  function update() {
    cancelAnimationFrame(frame);
    toggle.hidden = false;
    pulse.hidden = paused;
    toggle.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused ? '배경 애니메이션 재생' : '배경 애니메이션 일시 정지');
    if (!visible || document.hidden || !width) return;
    draw();
    if (!paused) frame = requestAnimationFrame(animate);
  }

  stage.addEventListener('pointermove', event => {
    if (paused || event.pointerType === 'touch') return;
    const box = stage.getBoundingClientRect();
    targetX = (event.clientX - box.left) / box.width * 2 - 1;
    targetY = (event.clientY - box.top) / box.height * 2 - 1;
  });
  stage.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  pulse.addEventListener('click', () => { elapsed = 0; });
  toggle.addEventListener('click', () => { paused = !paused; update(); });
  reduced.addEventListener('change', () => { paused = reduced.matches; update(); });
  document.addEventListener('visibilitychange', update);
  function onScroll() {
    if (visible && height) targetScroll = Math.min(1, Math.max(0, window.scrollY / height));
  }
  document.addEventListener('scroll', onScroll, { passive: true });
  new ResizeObserver(resize).observe(cover);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    onScroll();
    update();
  }).observe(cover);
})();
