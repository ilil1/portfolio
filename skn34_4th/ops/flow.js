// The light trails share a closed 3D path. Project them locally so the hero works offline.
(() => {
  const cover = document.querySelector('.ops-cover');
  const stage = cover.querySelector('.ops-art');
  const pulse = stage.querySelector('.flow-pulse');
  const toggle = cover.querySelector('.flow-toggle');
  const canvas = cover.querySelector('.ops-flow');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { sin, cos, PI } = Math;
  const tau = 2 * PI;
  const samples = 144;
  const strandCount = 59;
  const strands = Array.from({ length: strandCount }, (_, i) => {
    const f = i * 2 / (strandCount - 1) - 1;
    const points = new Float32Array(3 * samples);
    for (let j = 0; j < samples; j++) {
      const t = tau * j / samples;
      const a = 1 + .35 * f * cos(3 * t - 1.22);
      const b = 2.04 + .70 * f;
      points[j * 3] = a * sin(t) + b * sin(2 * t);
      points[j * 3 + 1] = a * cos(t) - b * cos(2 * t);
      points[j * 3 + 2] = -1.18 * sin(3 * t) + .50 * sin(f * 2.3 + 3 * t - 1.22);
    }
    return { points, opacity: .31 + .15 * sin(17 * f) + .06 * cos(3 * f) };
  });

  let width, height, cx, cy, scale, ink, band, mobile;
  let time = 0, flash = 2, pan = 0, tilt = 0, scroll = 0;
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
    cy = art.top - box.top + art.height * .52;
    scale = art.width / (mobile ? 8.35 : 7.33);
    // Limit the animated surface on large and high-density displays.
    const density = Math.min(devicePixelRatio, 1.5, Math.max(.8, 1080 / width));
    canvas.width = width * density;
    canvas.height = height * density;
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ink = ctx.createLinearGradient(cx - 2.5 * scale, cy - 2 * scale, cx + 3 * scale, cy + 2 * scale);
    ink.addColorStop(0, '#d2ff50');
    ink.addColorStop(.36, '#68fc55');
    ink.addColorStop(.64, '#05bf61');
    ink.addColorStop(1, '#43ffb6');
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

  // Fan out the incoming traces below the copy, behind the loop.
  function traces() {
    const base = mobile ? cy : height * .91;
    ctx.strokeStyle = band;
    for (let i = 0; i < 19; i++) {
      const f = i / 18;
      const shift = sin(time * .36 + f * 3) + tilt;
      ctx.lineWidth = i % 6 ? 1.05 : 1.65;
      ctx.globalAlpha = .105 + .125 * f;
      ctx.beginPath();
      ctx.moveTo(-2, base + (f - .4) * scale * 2.2);
      ctx.bezierCurveTo(cx * .47, base + (2.4 - f * 3.8 + shift * .7) * scale,
        cx * .62, cy + (2.8 + f * 2 + pan * .8) * scale, cx, cy + f * scale);
      ctx.bezierCurveTo(cx + 2 * scale, cy - (1 + 1.8 * f) * scale,
        width - 2 * scale, cy + (3 - 5 * f + shift) * scale, width + 2, cy - (.65 + 2.8 * f) * scale);
      ctx.stroke();
    }
    ctx.fillStyle = '#aeffba';
    for (let i = 1; i <= 164; i++) {
      const depth = (i * .618) % 1;
      const x = cx + (sin(i * 61) * 5.9 + pan * depth * .55) * scale;
      const y = cy + (sin(7 * i) * 4.1 + sin(time * .4 + i) * .28 + tilt * depth) * scale;
      ctx.globalAlpha = (.58 + .33 * sin(i + time)) * depth;
      if (mobile ? y < cy - scale * 4.2 : x < width * .48) continue;
      if (i % 17 === 0) light(x, y, 1.9);
      else ctx.fillRect(x, y, 2 * depth, 2 * depth);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    traces();
    // Rotate in three axes, then project each strand with a perspective camera.
    const yaw = .31 + .40 * pan + .12 * sin(time * .47);
    const pitch = -.4 + .34 * tilt + .64 * scroll + .12 * sin(time * .32);
    const roll = -.39 + .13 * sin(time * .26) - .57 * scroll;
    const sy = sin(yaw), cyaw = cos(yaw), sp = sin(pitch), cp = cos(pitch);
    const sr = sin(roll), cr = cos(roll);
    const wave = flash < 1 ? sin(PI * flash) : 0;
    const size = scale * (1 - .14 * scroll + wave * .04);
    const weight = Math.min(1, scale / 74);
    ctx.strokeStyle = ink;
    ctx.fillStyle = '#deffc8';
    for (const [i, strand] of strands.entries()) {
      const pts = strand.points;
      const spark = ((time * .063 + i * .732) % 1) * samples;
      const cursor = Math.floor(spark);
      const mix = spark - cursor;
      let prevX, prevY;
      ctx.beginPath();
      for (let j = 0; j <= samples; j++) {
        const index = (j % samples) * 3;
        const x = pts[index], y = pts[index + 1], z = pts[index + 2];
        const u = x * cyaw - z * sy, v = z * cyaw + x * sy;
        const m = y * cp - v * sp, depth = y * sp + v * cp;
        const zoom = size * 13 / (13 - depth);
        const px = cx + zoom * (u * cr - m * sr);
        const py = cy + zoom * (u * sr + m * cr);
        ctx.lineTo(px, py);
        if (j === cursor + 1) {
          // Interpolate between samples to keep particles moving smoothly.
          const lx = prevX + (px - prevX) * mix;
          const ly = prevY + (py - prevY) * mix;
          ctx.globalAlpha = .63 + depth * .1;
          if (i % 8 === 0) light(lx, ly, 3.3 * weight);
          else ctx.fillRect(lx, ly, weight * 2, weight * 2);
        }
        if (wave && Math.abs(j / samples - flash) < .022) {
          ctx.globalAlpha = wave * .6;
          ctx.fillRect(px, py, 3 * weight, 3 * weight);
          if (i % 7 === 0 && j === Math.round(flash * samples)) light(px, py, 6 * weight);
        }
        prevX = px;
        prevY = py;
      }
      ctx.globalAlpha = strand.opacity * (1 + .23 * sin(time + i * .56));
      ctx.lineWidth = (i % 6 ? 1.4 : 2.0) * weight;
      ctx.stroke();
    }
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < 1000 / 30 - 1) return;
    const dt = Math.min((now - last) / 1000, .08);
    last = now;
    time += dt;
    flash += dt / 1.55;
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

  cover.addEventListener('pointermove', event => {
    if (paused) return;
    const box = cover.getBoundingClientRect();
    targetX = (event.clientX - box.left) / box.width * 2 - 1;
    targetY = (event.clientY - box.top) / box.height * 2 - 1;
  });
  cover.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  pulse.addEventListener('click', () => { flash = 0; });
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
