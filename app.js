(() => {
  const canvas = document.getElementById('parabolaCanvas');
  const ctx = canvas.getContext('2d');
  const focus = document.getElementById('focus');
  const diameter = document.getElementById('diameter');
  const frequency = document.getElementById('frequency');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let phase = 0;

  function draw() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }
    const w = rect.width, h = rect.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const f = +focus.value, D = +diameter.value;
    const half = D / 2, depth = D * D / (16 * f);
    const cx = w * .52, top = 37, bottom = h - 46;
    const scale = Math.min((w * .61) / D, (bottom - top) / Math.max(depth, .8));
    const vertexY = bottom - depth * scale;
    const fx = cx, fy = vertexY + f * scale;
    const xOf = x => cx + x * scale;
    const yOf = x => vertexY + x * x / (4 * f) * scale;

    ctx.strokeStyle = '#ffffff0d'; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) { const y = top + i * (bottom - top) / 4; ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(w - 14, y); ctx.stroke(); }
    ctx.setLineDash([3, 6]); ctx.strokeStyle = '#ffffff25'; ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, bottom); ctx.stroke(); ctx.setLineDash([]);

    // Parallel incident waves, reflected along the focus-directed rays.
    const samples = 7;
    for (let i = 0; i < samples; i++) {
      const x = -half + (i + .5) * D / samples;
      const px = xOf(x), py = yOf(x);
      const dx = fx - px, dy = fy - py, len = Math.hypot(dx, dy);
      const ux = dx / len, uy = dy / len;
      const incomingLen = Math.min(47, Math.max(24, w * .075));
      const rayAlpha = .46 + .38 * Math.sin(phase + i * .7);
      ctx.globalAlpha = rayAlpha;
      ctx.strokeStyle = '#b5ff72'; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(px, py - incomingLen); ctx.lineTo(px, py); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + ux * Math.min(len, incomingLen * 2.5), py + uy * Math.min(len, incomingLen * 2.5)); ctx.stroke();
      ctx.fillStyle = '#b5ff72'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 3, py - 7); ctx.lineTo(px + 3, py - 7); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const x = -half + D * i / 120; i ? ctx.lineTo(xOf(x), yOf(x)) : ctx.moveTo(xOf(x), yOf(x)); }
    ctx.strokeStyle = '#b5ff72'; ctx.lineWidth = 2.5; ctx.shadowColor = '#b5ff72'; ctx.shadowBlur = 12; ctx.stroke(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.ellipse(cx, vertexY, 4, 4, 0, 0, Math.PI * 2); ctx.fillStyle = '#eaf1e8'; ctx.fill();
    ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fillStyle = '#b5ff72'; ctx.shadowColor = '#b5ff72'; ctx.shadowBlur = 13; ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#b5ff72'; ctx.font = '11px "DM Mono", monospace'; ctx.fillText('F', fx + 10, fy + 4);
    ctx.fillStyle = '#64717d'; ctx.font = '9px "DM Mono", monospace'; ctx.fillText('ВЕРШИНА', cx + 9, vertexY + 4);
    ctx.fillStyle = '#56636e'; ctx.fillText('D = ' + D.toFixed(1) + ' м', cx + half * scale + 8, bottom + 17);
    ctx.strokeStyle = '#76858b55'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xOf(-half), bottom + 5); ctx.lineTo(xOf(half), bottom + 5); ctx.stroke();

    document.getElementById('focusOut').textContent = f.toFixed(1) + ' м';
    document.getElementById('diameterOut').textContent = D.toFixed(1) + ' м';
    document.getElementById('frequencyOut').textContent = (+frequency.value).toFixed(1) + ' ГГц';
    document.getElementById('depthOut').innerHTML = depth.toFixed(2) + ' <small>м</small>';
    document.getElementById('equation').textContent = 'f = ' + f.toFixed(1) + ' м';
    [focus, diameter, frequency].forEach(el => {
      const pct = (el.value - el.min) / (el.max - el.min) * 100;
      el.style.background = `linear-gradient(90deg,#b5ff72 ${pct}%,#34404a ${pct}%)`;
    });
  }
  function animate() { if (!reducedMotion) phase += .025; draw(); if (!reducedMotion) requestAnimationFrame(animate); }
  [focus, diameter, frequency].forEach(el => el.addEventListener('input', draw));
  document.getElementById('reset').addEventListener('click', () => { focus.value = 2; diameter.value = 4; frequency.value = 2.4; draw(); });
  window.addEventListener('resize', draw);
  document.querySelector('.menu-toggle').addEventListener('click', () => document.querySelector('.nav nav').classList.toggle('open'));
  document.querySelectorAll('.nav nav a').forEach(link => link.addEventListener('click', () => document.querySelector('.nav nav').classList.remove('open')));
  animate();
})();