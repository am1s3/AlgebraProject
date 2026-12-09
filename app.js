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
  // A larger animated cross-section makes the wave reflection visible at a glance.
  const waveCanvas = document.getElementById('waveCanvas');
  const waveCtx = waveCanvas.getContext('2d');
  const waveToggle = document.getElementById('waveToggle');
  const waveStatus = document.getElementById('waveStatus');
  let wavePhase = 0, wavePaused = reducedMotion;
  if (reducedMotion) { waveToggle.innerHTML = '▶ <span>РУХАТИ</span>'; waveStatus.textContent = 'АНІМАЦІЮ ПРИЗУПИНЕНО'; }
  function drawWave() {
    const box = waveCanvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (waveCanvas.width !== Math.round(box.width * dpr) || waveCanvas.height !== Math.round(box.height * dpr)) {
      waveCanvas.width = Math.round(box.width * dpr); waveCanvas.height = Math.round(box.height * dpr);
    }
    const c = waveCtx, w = box.width, h = box.height;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const f = +focus.value, D = +diameter.value, half = D / 2, depth = D * D / (16 * f);
    const cx = w * .51, top = 36, base = h - 43;
    const scale = Math.min(w * .57 / D, (base - top) / Math.max(depth, .9));
    const vy = base - depth * scale, fx = cx, fy = vy + f * scale;
    const px = x => cx + x * scale, py = x => vy + x * x / (4 * f) * scale;
    // Faint construction grid and parabolic symmetry axis.
    c.strokeStyle = '#ffffff0d'; c.lineWidth = 1;
    for (let i = 0; i < 5; i++) { const y = top + i * (base - top) / 4; c.beginPath(); c.moveTo(18, y); c.lineTo(w - 18, y); c.stroke(); }
    c.setLineDash([3, 7]); c.strokeStyle = '#ffffff22'; c.beginPath(); c.moveTo(cx, top); c.lineTo(cx, base); c.stroke(); c.setLineDash([]);
    // Parallel incoming wavefronts move toward the reflector.
    const spacing = 43;
    for (let k = 0; k < 5; k++) {
      const yy = top + ((wavePhase * 46 + k * spacing) % (base - top - 16));
      c.strokeStyle = '#e9f0e7'; c.globalAlpha = .13 + .52 * Math.max(0, 1 - (yy - top) / (base - top)); c.lineWidth = 1;
      c.beginPath(); c.moveTo(cx - half * scale - 38, yy); c.lineTo(cx + half * scale + 38, yy); c.stroke();
    }
    c.globalAlpha = 1;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = -half + (i + .5) * D / n, ax = px(x), ay = py(x);
      const dx = fx - ax, dy = fy - ay, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      // Incoming ray and reflected ray, with a traveling luminous pulse.
      c.strokeStyle = '#d9e3e1'; c.globalAlpha = .22; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, top); c.lineTo(ax, ay); c.stroke();
      c.strokeStyle = '#b5ff72'; c.globalAlpha = .46; c.beginPath(); c.moveTo(ax, ay); c.lineTo(fx, fy); c.stroke();
      const pulseT = ((wavePhase * .48 + i / n) % 1);
      const bx = ax + ux * len * pulseT, by = ay + uy * len * pulseT;
      c.globalAlpha = .9; c.fillStyle = '#caff9c'; c.shadowColor = '#b5ff72'; c.shadowBlur = 11;
      c.beginPath(); c.arc(bx, by, 2.2, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      c.globalAlpha = 1;
    }
    c.beginPath();
    for (let i = 0; i <= 140; i++) { const x = -half + D * i / 140; i ? c.lineTo(px(x), py(x)) : c.moveTo(px(x), py(x)); }
    c.strokeStyle = '#b5ff72'; c.lineWidth = 3; c.shadowColor = '#b5ff72'; c.shadowBlur = 14; c.stroke(); c.shadowBlur = 0;
    c.fillStyle = '#e6eee8'; c.font = '9px "DM Mono", monospace'; c.fillText('ПАРАЛЕЛЬНІ ФРОНТИ', Math.max(15, cx - half * scale - 40), top - 13);
    c.fillStyle = '#63727c'; c.font = '9px "DM Mono", monospace'; c.fillText('ПАРАБОЛІЧНИЙ РЕФЛЕКТОР', 17, base + 22);
    c.fillStyle = '#b5ff72'; c.font = '11px "DM Mono", monospace'; c.fillText('ФОКУС F', fx + 11, fy + 4);
    c.beginPath(); c.arc(fx, fy, 5, 0, Math.PI * 2); c.fillStyle = '#b5ff72'; c.shadowColor = '#b5ff72'; c.shadowBlur = 15; c.fill(); c.shadowBlur = 0;
    const waveLen = (300 / (+frequency.value)).toFixed(0);
    c.fillStyle = '#71808a'; c.font = '9px "DM Mono", monospace'; c.textAlign = 'right'; c.fillText('λ ≈ ' + waveLen + ' мм  ·  ν = ' + (+frequency.value).toFixed(1) + ' ГГц', w - 17, h - 15); c.textAlign = 'left';
  }
  const carrierCanvas = document.getElementById('carrierCanvas');
  const carrierCtx = carrierCanvas.getContext('2d');
  const carrierAmp = document.getElementById('carrierAmp');
  const carrierFreq = document.getElementById('carrierFreq');
  const carrierPhase = document.getElementById('carrierPhase');
  const carrierToggle = document.getElementById('carrierToggle');
  let carrierTime = 0, carrierPaused = reducedMotion;
  if (reducedMotion) { carrierToggle.innerHTML = '▶ <span>ПУСК</span>'; document.getElementById('carrierState').textContent = 'АНІМАЦІЮ ПРИЗУПИНЕНО'; }
  function drawCarrier() {
    const box = carrierCanvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (carrierCanvas.width !== Math.round(box.width * dpr) || carrierCanvas.height !== Math.round(box.height * dpr)) {
      carrierCanvas.width = Math.round(box.width * dpr); carrierCanvas.height = Math.round(box.height * dpr);
    }
    const c = carrierCtx, w = box.width, h = box.height;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const A = +carrierAmp.value, hz = +carrierFreq.value, phi = +carrierPhase.value * Math.PI / 180;
    const left = 47, right = w - 20, mid = h / 2, ampScale = Math.min((h * .36) / 2, 70);
    // Oscilloscope grid and zero reference.
    c.lineWidth = 1; c.strokeStyle = '#ffffff0d';
    for (let i = 0; i <= 10; i++) { const x = left + i * (right - left) / 10; c.beginPath(); c.moveTo(x, 18); c.lineTo(x, h - 20); c.stroke(); }
    for (let i = -2; i <= 2; i++) { const y = mid + i * ampScale; c.beginPath(); c.moveTo(left, y); c.lineTo(right, y); c.stroke(); }
    c.strokeStyle = '#ffffff3b'; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(left, mid); c.lineTo(right, mid); c.stroke(); c.setLineDash([]);
    // Axis labels and amplitude markers.
    c.fillStyle = '#75828c'; c.font = '9px "DM Mono", monospace'; c.fillText('+A', 13, mid - A * ampScale + 3); c.fillText('0', 27, mid + 3); c.fillText('−A', 13, mid + A * ampScale + 3);
    c.fillStyle = '#596773'; c.fillText('0', left - 3, h - 5); c.fillText('0.5 с', (left + right) / 2 - 13, h - 5); c.fillText('1.0 с', right - 24, h - 5);
    // Bright sinusoidal carrier with a moving phase and a live sample point.
    c.beginPath();
    const total = 1;
    for (let i = 0; i <= 900; i++) {
      const t = i / 900 * total;
      const x = left + t * (right - left);
      const y = mid - A * ampScale * Math.sin(2 * Math.PI * hz * t + phi - carrierTime);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.strokeStyle = '#b5ff72'; c.lineWidth = 2.3; c.shadowColor = '#b5ff72'; c.shadowBlur = 12; c.stroke(); c.shadowBlur = 0;
    const sampleT = ((carrierTime / (2 * Math.PI * hz)) % total + total) % total;
    const sx = left + sampleT * (right - left), sy = mid - A * ampScale * Math.sin(2 * Math.PI * hz * sampleT + phi - carrierTime);
    c.beginPath(); c.arc(sx, sy, 4, 0, Math.PI * 2); c.fillStyle = '#eaffd8'; c.shadowColor = '#b5ff72'; c.shadowBlur = 13; c.fill(); c.shadowBlur = 0;
    // Highlight the current period as a dimension line.
    const periodWidth = (right - left) / hz;
    if (periodWidth > 25) { c.strokeStyle = '#b5ff7270'; c.beginPath(); c.moveTo(left, 13); c.lineTo(Math.min(left + periodWidth, right), 13); c.stroke(); c.fillStyle = '#b5ff72'; c.fillText('T', left + Math.min(periodWidth, right - left) / 2 - 3, 10); }
    document.getElementById('carrierAmpOut').textContent = A.toFixed(1);
    document.getElementById('carrierFreqOut').textContent = hz + ' Гц';
    document.getElementById('carrierPhaseOut').textContent = carrierPhase.value + '°';
    document.getElementById('periodOut').innerHTML = (1 / hz).toFixed(2) + ' <small>с</small>';
    [carrierAmp, carrierFreq, carrierPhase].forEach(el => {
      const pct = (el.value - el.min) / (el.max - el.min) * 100;
      el.style.background = `linear-gradient(90deg,#b5ff72 ${pct}%,#34404a ${pct}%)`;
    });
  }
  function animateCarrier() { if (!carrierPaused) carrierTime += .035 * (+carrierFreq.value / 3); drawCarrier(); requestAnimationFrame(animateCarrier); }
  [carrierAmp, carrierFreq, carrierPhase].forEach(el => el.addEventListener('input', drawCarrier));
  carrierToggle.addEventListener('click', () => {
    carrierPaused = !carrierPaused;
    carrierToggle.innerHTML = carrierPaused ? '▶ <span>ПУСК</span>' : 'Ⅱ <span>ПАУЗА</span>';
    document.getElementById('carrierState').textContent = carrierPaused ? 'АНІМАЦІЮ ПРИЗУПИНЕНО' : 'СИГНАЛ АКТИВНИЙ';
  });
  document.getElementById('carrierReset').addEventListener('click', () => { carrierAmp.value = 1; carrierFreq.value = 3; carrierPhase.value = 0; carrierTime = 0; drawCarrier(); });
  window.addEventListener('resize', drawCarrier);
  animateCarrier();
  function animateWave() { if (!wavePaused) wavePhase += .014; drawWave(); requestAnimationFrame(animateWave); }
  waveToggle.addEventListener('click', () => {
    wavePaused = !wavePaused;
    waveToggle.innerHTML = wavePaused ? '▶ <span>ПУСК</span>' : 'Ⅱ <span>ПАУЗА</span>';
    waveStatus.textContent = wavePaused ? 'АНІМАЦІЮ ПРИЗУПИНЕНО' : 'ХВИЛЯ РУХАЄТЬСЯ';
  });
  [focus, diameter, frequency].forEach(el => el.addEventListener('input', drawWave));
  window.addEventListener('resize', drawWave);
  animateWave();
  animate();
})();