/* ============================================================
   Демонстрації на <canvas> — парабола, фокус, хвилі, антени
   Без бібліотек. Кожна модель має власний стан, який змінюють
   повзунки з app.js.
   ============================================================ */
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MONO = '"JetBrains Mono", "SF Mono", ui-monospace, Consolas, monospace';
  const SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';

  const C = {
    cyan: "#4cc9f0",
    cyanDim: "rgba(76,201,240,0.35)",
    amber: "#ffb703",
    violet: "#a78bfa",
    mint: "#34d399",
    pink: "#fb7185",
    red: "#f87171",
    text: "#dbe7fb",
    muted: "#8ea3c6",
    faint: "rgba(126,163,220,0.30)",
    grid: "rgba(126,163,220,0.10)",
    axis: "rgba(126,163,220,0.42)",
    panel: "rgba(7,13,27,0.86)"
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ru = (v, n = 1) => {
    let str = Number(v).toFixed(n);
    if (str.indexOf(".") >= 0) str = str.replace(/0+$/, "").replace(/\.$/, "");
    if (str === "-0") str = "0";
    return str.replace(".", ",");
  };

  /* ---------------- Загальні хелпери малювання ---------------- */

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  function tag(ctx, text, x, y, o) {
    o = o || {};
    const size = o.size || 11;
    const pad = o.pad == null ? 6 : o.pad;
    ctx.save();
    ctx.font = (o.weight || 600) + " " + size + "px " + (o.mono === false ? SANS : MONO);
    const tw = ctx.measureText(text).width;
    const bw = tw + pad * 2;
    const bh = size + 9;
    let bx = x;
    if (o.align === "center") bx = x - bw / 2;
    if (o.align === "right") bx = x - bw;
    let by = y - bh / 2;
    if (o.v === "top") by = y;
    if (o.v === "bottom") by = y - bh;
    roundRect(ctx, bx, by, bw, bh, 5);
    ctx.fillStyle = o.bg || C.panel;
    ctx.globalAlpha = o.bgAlpha == null ? 1 : o.bgAlpha;
    ctx.fill();
    ctx.globalAlpha = 1;
    if (o.border) {
      ctx.strokeStyle = o.border;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + pad, by + bh / 2 + 0.5);
    ctx.restore();
  }

  function glowDot(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.shadowColor = color;
    ctx.shadowBlur = r * 5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.35, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function arrow(ctx, x1, y1, x2, y2, color, width, head) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const size = head || 7;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(a - 0.42), y2 - size * Math.sin(a - 0.42));
    ctx.lineTo(x2 - size * Math.cos(a + 0.42), y2 - size * Math.sin(a + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function dashed(ctx, color, pattern) {
    ctx.setLineDash(pattern || [5, 6]);
    ctx.strokeStyle = color;
  }

  function solid(ctx) {
    ctx.setLineDash([]);
  }

  function dim(ctx, x, y, x2, y2, color, label, side) {
    // розмірна лінія з засічками й написом
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const a = Math.atan2(y2 - y, x2 - x);
    [[x, y], [x2, y2]].forEach(function (p) {
      ctx.beginPath();
      ctx.moveTo(p[0] - 4 * Math.cos(a + Math.PI / 2), p[1] - 4 * Math.sin(a + Math.PI / 2));
      ctx.lineTo(p[0] + 4 * Math.cos(a + Math.PI / 2), p[1] + 4 * Math.sin(a + Math.PI / 2));
      ctx.stroke();
    });
    if (label) {
      const mx = (x + x2) / 2 + (side === "left" ? -8 : side === "right" ? 8 : 0);
      const my = (y + y2) / 2;
      tag(ctx, label, mx, my, {
        align: side === "left" ? "right" : side === "right" ? "left" : "center",
        v: side === "top" ? "bottom" : side === "bottom" ? "top" : undefined,
        size: 10.5,
        color: color
      });
    }
    ctx.restore();
  }

  function ellipseArc(ctx, cx, cy, rx, ry, rot, from, to, color, width) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot || 0, from, to);
    ctx.stroke();
    ctx.restore();
  }

  /* ---------------- Інфраструктура сцени ---------------- */

  const registry = [];

  class Stage {
    constructor(id, draw) {
      this.canvas = document.getElementById(id);
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext("2d");
      this.draw = draw;
      this.visible = false;
      this.w = 0;
      this.h = 0;
      this.dpr = 1;
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(this.canvas.parentElement || this.canvas);
      this.resize();
      registry.push(this);
    }
    resize() {
      const r = this.canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = r.width;
      this.h = r.height;
      this.canvas.width = Math.round(r.width * this.dpr);
      this.canvas.height = Math.round(r.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    render(t) {
      if (!this.visible || !this.w) return;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.save();
      this.draw(this, ctx, REDUCED ? 0 : t);
      ctx.restore();
    }
  }

  let last = 0;
  function tick(t) {
    if (!last) last = t;
    const dt = Math.min(60, t - last);
    last = t;
    if (!registry.some(function (s) { return s.visible; })) {
      requestAnimationFrame(tick);
      return;
    }
    registry.forEach(function (s) { s.render(t); });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* ============================================================
     1. ТИТУЛЬНА СЦЕНА
     ============================================================ */

  const heroState = {
    stars: null,
    rays: []
  };
  const hero = new Stage("heroCanvas", function (s, ctx, t) {
    const w = s.w, h = s.h;
    const time = t / 1000;

    if (!heroState.stars) {
      heroState.stars = [];
      for (let i = 0; i < 150; i++) {
        heroState.stars.push({
          x: Math.random(),
          y: Math.random() * 0.85,
          r: Math.random() * 1.3 + 0.3,
          p: Math.random() * TAU
        });
      }
      for (let i = 0; i < 9; i++) heroState.rays.push({ x: -1 + (i / 8) * 2, d: Math.random() * 3 });
    }

    // зорі
    heroState.stars.forEach(function (st) {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 1.1 + st.p));
      ctx.globalAlpha = tw;
      ctx.fillStyle = st.r > 1 ? "#cfe7ff" : "#8fb2e0";
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // орбіти
    const ocx = w * 0.5, ocy = h * 0.92;
    ctx.save();
    ctx.translate(ocx, ocy);
    ctx.rotate(-0.32);
    [0.62, 0.86, 1.06].forEach(function (k, i) {
      ellipseArc(ctx, 0, 0, w * 0.62 * k, h * 0.52 * k, 0, Math.PI, TAU, "rgba(126,163,220,0.10)", 1);
    });

    // супутник
    const sa = -0.55 + Math.sin(time * 0.28) * 0.18;
    const srx = w * 0.62 * 1.06, sry = h * 0.52 * 1.06;
    const sx = Math.cos(sa) * srx, sy = Math.sin(sa) * sry;
    glowDot(ctx, sx, sy, 3.2, C.amber, 0.9);
    ctx.restore();

    // тарілка
    const cx = w * 0.5;
    const baseY = h * 0.845;
    const dishW = Math.min(w * 0.62, h * 0.95);
    const halfW = dishW / 2;
    const f = dishW * 0.17;
    const yy = function (x) { return (x * x) / (4 * f); };

    // промені з космосу
    const fy = baseY - f;
    ctx.save();
    for (let i = 0; i < heroState.rays.length; i++) {
      const ray = heroState.rays[i];
      const px = cx + ray.x * halfW * 0.98;
      const py = baseY - yy(ray.x * halfW * 0.98);
      const startX = px + (px - cx) * 0.3;
      const startY = -10;
      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx, fy);
      ctx.stroke();
      // біжуча енергія
      const period = 3.6;
      const prog = ((time + ray.d) % period) / period;
      const seg1 = Math.hypot(px - startX, py - startY);
      const seg2 = Math.hypot(cx - px, fy - py);
      const total = seg1 + seg2;
      const sdist = prog * total;
      let dx, dy;
      if (sdist < seg1) {
        const k = sdist / seg1;
        dx = lerp(startX, px, k);
        dy = lerp(startY, py, k);
      } else {
        const k = (sdist - seg1) / seg2;
        dx = lerp(px, cx, k);
        dy = lerp(py, fy, k);
      }
      ctx.globalAlpha = 0.85 * (1 - Math.abs(prog - 0.5) * 0.7);
      glowDot(ctx, dx, dy, 1.8, "#d8f4ff", 0.9);
    }
    ctx.restore();

    // сама чаша
    ctx.save();
    const yScale = dishW / 2.4;
    const grad = ctx.createLinearGradient(0, baseY - yScale * 1.2, 0, baseY);
    grad.addColorStop(0, "rgba(76,201,240,0.16)");
    grad.addColorStop(1, "rgba(76,201,240,0.01)");
    ctx.beginPath();
    ctx.moveTo(cx - halfW, baseY - yy(halfW));
    for (let x = -halfW; x <= halfW; x += 3) {
      ctx.lineTo(cx + x, baseY - yy(x));
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = "rgba(76,201,240,0.8)";
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, baseY - yy(halfW));
    for (let x = -halfW; x <= halfW; x += 2) {
      ctx.lineTo(cx + x, baseY - yy(x));
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // опромінювач
    glowDot(ctx, cx, fy, 3.4, C.amber, 1);
    const pr = 0.5 + 0.5 * Math.sin(time * 2.2);
    ctx.globalAlpha = 0.32 * (1 - pr);
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, fy, 6 + pr * 16, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // вісь
    ctx.save();
    dashed(ctx, "rgba(126,163,220,0.28)", [4, 8]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, h * 0.16);
    ctx.lineTo(cx, baseY + 24);
    ctx.stroke();
    solid(ctx);
    ctx.restore();
  });

  /* ============================================================
     УТИЛІТИ ДЛЯ ГРАФІКІВ (рівний масштаб осей, щоб парабола
     виглядала саме параболою, а не «витягнутою» кривою)
     ============================================================ */

  function makePlot(s, xMin, xMax, yMin, yMax, padL, padR, padT, padB) {
    const w = s.w, h = s.h;
    padL = padL == null ? 34 : padL;
    padR = padR == null ? 14 : padR;
    padT = padT == null ? 22 : padT;
    padB = padB == null ? 26 : padB;
    const availW = w - padL - padR;
    const availH = h - padT - padB;
    const scale = Math.min(availW / (xMax - xMin), availH / (yMax - yMin));
    const ox = padL + (availW - (xMax - xMin) * scale) / 2;
    const oy = padT + (availH - (yMax - yMin) * scale) / 2;
    return {
      canvasW: w,
      canvasH: h,
      scale: scale,
      X: (x) => ox + (x - xMin) * scale,
      Y: (y) => oy + (yMax - y) * scale,
      xMin, xMax, yMin, yMax,
      plotW: (xMax - xMin) * scale,
      plotH: (yMax - yMin) * scale,
      left: ox, top: oy
    };
  }

  function plotClip(ctx, P) {
    ctx.beginPath();
    ctx.rect(P.left, P.top, P.plotW, P.plotH);
    ctx.clip();
  }

  function drawGrid(ctx, P, stepX, stepY, labels) {
    stepX = stepX || 2; stepY = stepY || 2;
    ctx.save();
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(P.xMin / stepX) * stepX; gx <= P.xMax + 1e-9; gx += stepX) {
      ctx.beginPath(); ctx.moveTo(P.X(gx), 0); ctx.lineTo(P.X(gx), P.canvasH); ctx.stroke();
    }
    for (let gy = Math.ceil(P.yMin / stepY) * stepY; gy <= P.yMax + 1e-9; gy += stepY) {
      ctx.beginPath(); ctx.moveTo(0, P.Y(gy)); ctx.lineTo(P.canvasW, P.Y(gy)); ctx.stroke();
    }
    // осі
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.2;
    if (P.yMin <= 0 && P.yMax >= 0) {
      ctx.beginPath(); ctx.moveTo(P.left, P.Y(0)); ctx.lineTo(P.left + P.plotW, P.Y(0)); ctx.stroke();
    }
    if (P.xMin <= 0 && P.xMax >= 0) {
      ctx.beginPath(); ctx.moveTo(P.X(0), P.top); ctx.lineTo(P.X(0), P.top + P.plotH); ctx.stroke();
    }
    if (labels !== false) {
      ctx.fillStyle = "rgba(126,163,220,0.55)";
      ctx.font = "500 9.5px " + MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const baseY = P.yMin <= 0 && P.yMax >= 0 ? P.Y(0) + 5 : P.top + P.plotH + 5;
      for (let gx = Math.ceil(P.xMin / stepX) * stepX; gx <= P.xMax - 1e-9; gx += stepX) {
        if (Math.abs(gx) < 1e-9) continue;
        if (P.X(gx) < P.left + 6 || P.X(gx) > P.left + P.plotW - 6) continue;
        ctx.fillText(String(Math.round(gx * 10) / 10), P.X(gx), baseY);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const baseX = P.xMin <= 0 && P.xMax >= 0 ? P.X(0) - 5 : P.left - 4;
      for (let gy = Math.ceil(P.yMin / stepY) * stepY; gy <= P.yMax - 1e-9; gy += stepY) {
        if (Math.abs(gy) < 1e-9) continue;
        if (P.Y(gy) < P.top + 6 || P.Y(gy) > P.top + P.plotH - 6) continue;
        ctx.fillText(String(Math.round(gy * 10) / 10), baseX, P.Y(gy));
      }
      ctx.fillStyle = "rgba(190,210,240,0.6)";
      ctx.font = "italic 11px " + SANS;
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText("y", P.X(0) + 7, P.top - 2);
      ctx.textAlign = "right"; ctx.textBaseline = "bottom";
      ctx.fillText("x", P.left + P.plotW + 2, P.Y(0) - 4);
    }
    ctx.restore();
  }

  function drawParabolaCurve(ctx, P, fn, color, width, fromX, toX) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 2.4;
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(76,201,240,0.55)";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    let began = false;
    const a = fromX == null ? P.xMin : fromX;
    const b = toX == null ? P.xMax : toX;
    const steps = 260;
    for (let i = 0; i <= steps; i++) {
      const x = a + ((b - a) * i) / steps;
      const y = fn(x);
      if (!isFinite(y)) continue;
      if (!began) { ctx.moveTo(P.X(x), P.Y(y)); began = true; }
      else ctx.lineTo(P.X(x), P.Y(y));
    }
    ctx.stroke();
    ctx.restore();
  }

  /* ============================================================
     2. ПАРАБОЛА: y = a(x-h)² + k
     ============================================================ */

  const parabolaState = { a: 0.6, h: 0, k: 0 };

  const parabola = new Stage("parabolaCanvas", function (s, ctx, t) {
    const st = parabolaState;
    const P = makePlot(s, -6.2, 6.2, -3, 7, 30, 18, 18, 22);
    const yFn = (x) => st.a * (x - st.h) * (x - st.h) + st.k;

    drawGrid(ctx, P, 2, 2);

    // вісь симетрії
    if (st.a !== 0) {
      ctx.save();
      dashed(ctx, "rgba(255,183,3,0.28)", [4, 7]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(P.X(st.h), P.top);
      ctx.lineTo(P.X(st.h), P.top + P.plotH);
      ctx.stroke();
      solid(ctx);
      ctx.restore();
    }

    // парабола + легка заливка під нею
    ctx.save();
    plotClip(ctx, P);
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = P.xMin + ((P.xMax - P.xMin) * i) / 200;
      if (i === 0) ctx.moveTo(P.X(x), P.Y(yFn(x)));
      else ctx.lineTo(P.X(x), P.Y(yFn(x)));
    }
    ctx.lineTo(P.X(P.xMax), P.top + P.plotH);
    ctx.lineTo(P.X(P.xMin), P.top + P.plotH);
    ctx.closePath();
    const grd = ctx.createLinearGradient(0, P.top, 0, P.top + P.plotH);
    grd.addColorStop(0, "rgba(76,201,240,0.02)");
    grd.addColorStop(1, "rgba(76,201,240,0.13)");
    ctx.fillStyle = grd;
    ctx.fill();
    drawParabolaCurve(ctx, P, yFn, C.cyan, 2.8);
    ctx.restore();

    // корені
    if (st.a !== 0) {
      const disc = -st.k / st.a;
      if (disc > 0.0001) {
        const sq = Math.sqrt(disc);
        [-1, 1].forEach(function (sgn) {
          const rx = st.h + sgn * sq;
          if (rx < P.xMin || rx > P.xMax) return;
          glowDot(ctx, P.X(rx), P.Y(0), 3.2, C.violet, 0.95);
          tag(ctx, "x = " + ru(rx, 2), P.X(rx), P.Y(0) + 12, {
            align: "center", v: "top", color: "#d8ccff", size: 9.5, border: "rgba(167,139,250,0.3)"
          });
        });
      }
    }

    // вершина
    const pulse = 0.5 + 0.5 * Math.sin(t / 480);
    ctx.save();
    ctx.globalAlpha = 0.16 + 0.22 * (1 - pulse);
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(P.X(st.h), P.Y(st.k), 7 + pulse * 12, 0, TAU);
    ctx.stroke();
    ctx.restore();
    glowDot(ctx, P.X(st.h), P.Y(st.k), 4.2, C.amber, 1);
    tag(ctx, "V(" + ru(st.h, 1) + "; " + ru(st.k, 1) + ")", P.X(st.h) + 12, P.Y(st.k) - 18, {
      color: C.amber, size: 10.5, border: "rgba(255,183,3,0.35)"
    });

    // підказка форми
    tag(ctx, "a = " + ru(st.a, 2) + (st.a > 0 ? " · гілки вгору" : st.a < 0 ? " · гілки вниз" : " · пряма"),
      P.left + 8, P.top + 8, {
        align: "left", v: "top", color: C.muted, size: 9.5, bg: "rgba(7,13,27,0.75)"
      });
  });

  /* ============================================================
     3. ФОКУС + ВІДБИТТЯ ПРОМЕНІВ
     ============================================================ */

  const focusState = { f: 1.5, xp: 2.6, rays: true, anim: true };

  const focus = new Stage("focusCanvas", function (s, ctx, t) {
    const st = focusState;
    const f = st.f;
    const xMax = 4.4;
    const yTop = (xMax * xMax) / (4 * f);
    const P = makePlot(s, -xMax, xMax, -(f + 0.45), Math.max(yTop + 0.2, f + 1.2), 40, 16, 26, 32);
    const fy = (x) => (x * x) / (4 * f);

    drawGrid(ctx, P, 2, 2);

    // директриса
    ctx.save();
    dashed(ctx, "rgba(52,211,153,0.6)", [6, 6]);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(P.left, P.Y(-f));
    ctx.lineTo(P.left + P.plotW, P.Y(-f));
    ctx.stroke();
    solid(ctx);
    ctx.restore();
    tag(ctx, "директриса  y = −" + ru(f, 2), P.left + 8, P.Y(-f) + 11, {
      color: C.mint, size: 9.5, bg: "rgba(7,20,20,0.85)", v: "top"
    });

    // парабола
    ctx.save();
    plotClip(ctx, P);
    drawParabolaCurve(ctx, P, fy, C.cyan, 2.4);
    ctx.restore();

    // паралельні промені, що сходяться у фокус
    if (st.rays) {
      ctx.save();
      plotClip(ctx, P);
      ctx.strokeStyle = "rgba(76,201,240,0.16)";
      ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        const xx = i * 1.5;
        if (!i) continue;
        const py = fy(xx);
        if (py > P.yMax) continue;
        ctx.beginPath();
        ctx.moveTo(P.left, P.Y(py));
        ctx.lineTo(P.X(xx), P.Y(py));
        ctx.lineTo(P.X(0), P.Y(f));
        ctx.stroke();
      }
      ctx.restore();
    }

    const xp = clamp(st.xp, P.xMin + 0.25, P.xMax - 0.25);
    const yp = fy(xp);
    const Pt = { x: P.X(xp), y: P.Y(yp) };
    const F = { x: P.X(0), y: P.Y(f) };
    const Dp = { x: P.X(xp), y: P.Y(-f) };

    // |PF| і відстань до директриси
    ctx.save();
    ctx.strokeStyle = C.pink;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(Pt.x, Pt.y); ctx.lineTo(F.x, F.y); ctx.stroke();
    ctx.strokeStyle = C.mint;
    ctx.beginPath(); ctx.moveTo(Pt.x, Pt.y); ctx.lineTo(Dp.x, Dp.y); ctx.stroke();

    const mPF = { x: (Pt.x + F.x) / 2, y: (Pt.y + F.y) / 2 };
    const mPD = { x: (Pt.x + Dp.x) / 2, y: (Pt.y + Dp.y) / 2 };
    const a1 = Math.atan2(F.y - Pt.y, F.x - Pt.x) + Math.PI / 2;
    const a2 = Math.PI / 2 + Math.PI / 2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mPF.x - 5 * Math.cos(a1), mPF.y - 5 * Math.sin(a1));
    ctx.lineTo(mPF.x + 5 * Math.cos(a1), mPF.y + 5 * Math.sin(a1));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mPD.x - 5 * Math.cos(a2), mPD.y - 5 * Math.sin(a2));
    ctx.lineTo(mPD.x + 5 * Math.cos(a2), mPD.y + 5 * Math.sin(a2));
    ctx.stroke();
    ctx.restore();

    // падаючий промінь
    const src = { x: P.left + 4, y: Pt.y };
    arrow(ctx, src.x, src.y, Pt.x - 2, Pt.y, "rgba(255,183,3,0.9)", 1.7, 7);

    // рухомий імпульс по шляху
    if (st.anim) {
      const period = 2.8;
      const prog = ((t / 1000) % period) / period;
      const seg1 = Pt.x - src.x;
      const seg2 = Math.hypot(F.x - Pt.x, F.y - Pt.y);
      const total = seg1 + seg2;
      const d = prog * total;
      let px, py;
      if (d < seg1) {
        px = src.x + d; py = Pt.y;
      } else {
        const k = (d - seg1) / seg2;
        px = lerp(Pt.x, F.x, k);
        py = lerp(Pt.y, F.y, k);
      }
      glowDot(ctx, px, py, 3, "#fff3cf", 0.95);
      if (prog > 0.9) {
        const k = (prog - 0.9) / 0.1;
        ctx.save();
        ctx.globalAlpha = 0.55 * (1 - k);
        ctx.strokeStyle = C.amber;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(F.x, F.y, 8 + k * 30, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }

    glowDot(ctx, Pt.x, Pt.y, 4, C.cyan, 1);
    tag(ctx, "P", Pt.x + 10, Pt.y - 14, { color: C.cyan, size: 11 });
    glowDot(ctx, F.x, F.y, 4.6, C.pink, 1);
    tag(ctx, "F(0; " + ru(f, 2) + ")", F.x - 12, F.y - 14, {
      color: C.pink, size: 10, border: "rgba(251,113,133,0.35)"
    });
    ctx.save();
    ctx.fillStyle = C.mint;
    ctx.beginPath(); ctx.arc(Dp.x, Dp.y, 3, 0, TAU); ctx.fill();
    ctx.restore();
  });

  /* ============================================================
     4. РІВНІ ШЛЯХИ: плоский фронт → фокус
     ============================================================ */

  const pathsState = { Y: 9, f: 1.6, anim: true, boost: 0 };
  const RAY_XS = [-4.4, -3, -1.6, 0, 1.6, 3, 4.4];
  const RAY_COLORS = ["#4cc9f0", "#5ad2ea", "#7ad9e4", "#a78bfa", "#7ad9e4", "#5ad2ea", "#4cc9f0"];

  const paths = new Stage("pathsCanvas", function (s, ctx, t) {
    const st = pathsState;
    const f = st.f;
    const Ytop = st.Y;
    const xMax = 5.0;
    const yMin = -(f + 0.35);
    const yMax = Ytop + 0.35;
    const P = makePlot(s, -xMax, xMax, yMin, yMax, 30, 16, 22, 26);
    const fy = (x) => (x * x) / (4 * f);

    drawGrid(ctx, P, 2, 2);

    // чаша
    ctx.save();
    plotClip(ctx, P);
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = P.xMin + ((P.xMax - P.xMin) * i) / 200;
      if (i === 0) ctx.moveTo(P.X(x), P.Y(fy(x)));
      else ctx.lineTo(P.X(x), P.Y(fy(x)));
    }
    ctx.lineTo(P.X(P.xMax), P.top + P.plotH);
    ctx.lineTo(P.X(P.xMin), P.top + P.plotH);
    ctx.closePath();
    const grd = ctx.createLinearGradient(0, P.Y(fy(xMax)), 0, P.top + P.plotH);
    grd.addColorStop(0, "rgba(76,201,240,0.24)");
    grd.addColorStop(1, "rgba(76,201,240,0.02)");
    ctx.fillStyle = grd;
    ctx.fill();
    drawParabolaCurve(ctx, P, fy, C.cyan, 2.4);
    ctx.restore();

    // фронт хвилі
    ctx.save();
    ctx.strokeStyle = "rgba(255,183,3,0.7)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(P.left, P.Y(Ytop));
    ctx.lineTo(P.left + P.plotW, P.Y(Ytop));
    ctx.stroke();
    ctx.globalAlpha = 0.3;
    for (let px = P.left + 14; px < P.left + P.plotW; px += 44) {
      ctx.beginPath();
      ctx.moveTo(px, P.Y(Ytop) + 5);
      ctx.lineTo(px, P.Y(Ytop) + 17);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    tag(ctx, "плоский фронт хвилі  Y = " + ru(Ytop, 1), P.left + P.plotW / 2, 6, {
      color: C.amber, size: 9.5, bg: "rgba(7,13,27,0.85)", align: "center", v: "top"
    });

    const F = { x: P.X(0), y: P.Y(f) };
    const L = Ytop + f;

    RAY_XS.forEach(function (rx, i) {
      const ys = fy(rx);
      const Pp = { x: P.X(rx), y: P.Y(ys) };
      const A = { x: P.X(rx), y: P.Y(Ytop) };

      ctx.save();
      plotClip(ctx, P);
      ctx.strokeStyle = "rgba(126,163,220,0.24)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(Pp.x, Pp.y);
      ctx.lineTo(F.x, F.y);
      ctx.stroke();
      ctx.restore();

      if (st.anim) {
        const period = 4.4;
        const prog = ((((t / 1000) + st.boost) % period) + period) % period / period;
        const seg1 = Math.abs(Pp.y - A.y);
        const seg2 = Math.hypot(F.x - Pp.x, F.y - Pp.y);
        const total = seg1 + seg2;
        const d = prog * total;
        let px, py;
        if (d < seg1) {
          px = A.x; py = A.y + (d / seg1) * (Pp.y - A.y);
        } else {
          const k = (d - seg1) / seg2;
          px = lerp(Pp.x, F.x, k);
          py = lerp(Pp.y, F.y, k);
        }
        const fade = Math.sin(prog * Math.PI);
        ctx.save();
        ctx.globalAlpha = clamp(fade * 1.6, 0, 1);
        glowDot(ctx, px, py, 2.4, RAY_COLORS[i], 0.95);
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = "rgba(150,185,230,0.55)";
      ctx.beginPath(); ctx.arc(Pp.x, Pp.y, 2.1, 0, TAU); ctx.fill();
      ctx.restore();
    });

    // фокус + пульс
    const pulse = 0.5 + 0.5 * Math.sin(t / 400);
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.18 * (1 - pulse);
    ctx.strokeStyle = C.pink;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(F.x, F.y, 8 + pulse * 16, 0, TAU); ctx.stroke();
    ctx.restore();
    glowDot(ctx, F.x, F.y, 4.4, C.pink, 1);
    tag(ctx, "F", F.x + 10, F.y - 12, { color: C.pink, size: 11 });

    tag(ctx, "L = Y + f = " + ru(L, 2), P.left + P.plotW - 8, P.top + 8, {
      align: "right", v: "top", color: C.cyan, size: 9.5, border: "rgba(76,201,240,0.3)", bg: "rgba(7,13,27,0.85)"
    });
  });

  /* ============================================================
     5. ПЕРЕРІЗ ТАРІЛКИ (рівний масштаб осей)
     ============================================================ */

  const dishState = { D: 1.2, ratio: 0.35 };

  const dish = new Stage("dishCanvas", function (s, ctx, t) {
    const w = s.w, h = s.h;
    const st = dishState;
    const D = st.D;
    const f = st.ratio * D;
    const depth = (D * D) / (16 * f);
    const R = D / 2;
    const halfW = Math.max(R * 0.86, 0.3);
    const top = (halfW * halfW) / (4 * f);
    const yExt = Math.max(top, f) + 0.22 * D;     // що має влізти по висоті
    const totalH = yExt;
    const scale = Math.min((w * 0.68) / (2 * R), (h * 0.78) / totalH);
    const cx = w * 0.53;
    const bottom = h * 0.91;
    const X = (x) => cx + x * scale;
    const Y = (y) => bottom - y * scale;

    // сітка
    const step = D > 1.6 ? 0.5 : 0.25;
    ctx.save();
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (let x = -Math.ceil((w * 0.5) / scale / step) * step; x <= (w * 0.5) / scale; x += step) {
      ctx.beginPath(); ctx.moveTo(X(x), 0); ctx.lineTo(X(x), h); ctx.stroke();
    }
    for (let y = 0; y <= totalH; y += step) {
      ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(w, Y(y)); ctx.stroke();
    }
    ctx.restore();

    // вісь симетрії
    ctx.save();
    dashed(ctx, "rgba(126,163,220,0.26)", [4, 8]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X(0), 10);
    ctx.lineTo(X(0), bottom + 4);
    ctx.stroke();
    solid(ctx);
    ctx.restore();

    // чаша (дзеркало)
    ctx.save();
    const grad = ctx.createLinearGradient(0, Y(top), 0, bottom);
    grad.addColorStop(0, "rgba(76,201,240,0.42)");
    grad.addColorStop(0.55, "rgba(76,201,240,0.10)");
    grad.addColorStop(1, "rgba(76,201,240,0.02)");
    ctx.beginPath();
    ctx.moveTo(X(-R), Y(0));
    for (let x = -R; x <= R; x += R / 90) ctx.lineTo(X(x), Y((x * x) / (4 * f)));
    ctx.lineTo(X(R), Y(0));
    ctx.lineTo(X(R), bottom);
    ctx.lineTo(X(-R), bottom);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // ребра
    ctx.globalAlpha = 0.13;
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1;
    for (let i = -5; i <= 5; i++) {
      const x = (i / 5) * R;
      ctx.beginPath();
      ctx.moveTo(X(x), Y((x * x) / (4 * f)));
      ctx.lineTo(X(x), bottom);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // контур
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 3;
    ctx.shadowColor = "rgba(76,201,240,0.8)";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let x = -R; x <= R + 1e-9; x += R / 110) {
      if (x <= -R + 1e-9) ctx.moveTo(X(x), Y((x * x) / (4 * f)));
      else ctx.lineTo(X(x), Y((x * x) / (4 * f)));
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    [-1, 1].forEach(function (sg) { glowDot(ctx, X(sg * R), Y(0), 2.6, "#bdefff", 0.9); });
    ctx.restore();

    // падаючі промені → фокус
    ctx.save();
    for (let i = -2; i <= 2; i++) {
      if (!i) continue;
      const x = (i / 2.5) * R;
      const ys = (x * x) / (4 * f);
      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(x), 0);
      ctx.lineTo(X(x), Y(ys));
      ctx.stroke();
      ctx.globalAlpha = 0.32;
      ctx.strokeStyle = C.violet;
      ctx.beginPath();
      ctx.moveTo(X(x), Y(ys));
      ctx.lineTo(X(0), Y(f));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // конус опромінювача
    ctx.save();
    dashed(ctx, "rgba(255,183,3,0.24)", [4, 6]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(f));
    ctx.lineTo(X(-R), Y(0));
    ctx.moveTo(X(0), Y(f));
    ctx.lineTo(X(R), Y(0));
    ctx.stroke();
    solid(ctx);
    ctx.restore();

    // опромінювач
    const Fp = { x: X(0), y: Y(f) };
    ctx.save();
    ctx.translate(Fp.x, Fp.y);
    ctx.beginPath();
    ctx.moveTo(-7, 11);
    ctx.lineTo(7, 11);
    ctx.lineTo(3.5, -4);
    ctx.lineTo(-3.5, -4);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,183,3,0.18)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,183,3,0.95)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    glowDot(ctx, Fp.x, Fp.y, 3.4, C.amber, 1);

    // рівень краю чаші
    ctx.save();
    dashed(ctx, "rgba(126,163,220,0.22)", [3, 6]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X(-R) - 12, Y(top));
    ctx.lineTo(X(R) + 12, Y(top));
    ctx.stroke();
    solid(ctx);
    ctx.restore();

    // розміри
    // D — над чашею, з виносними лініями до країв
    const dimY = Y(top) - 20;
    ctx.save();
    dashed(ctx, "rgba(120,210,250,0.28)", [3, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X(-R), Y(0) - 8); ctx.lineTo(X(-R), dimY - 8);
    ctx.moveTo(X(R), Y(0) - 8); ctx.lineTo(X(R), dimY - 8);
    ctx.stroke();
    solid(ctx);
    ctx.restore();
    dim(ctx, X(-R), dimY, X(R), dimY, "rgba(120,210,250,0.9)", "D = " + ru(D, 2) + " м");
    // вертикальні: f (вершина → фокус) і d (вершина → край) біля осі
    dim(ctx, X(0) - 22, Y(0), X(0) - 22, Y(f), "rgba(251,113,133,0.9)", "f", "left");
    dim(ctx, X(0) + 22, Y(0), X(0) + 22, Y(top), "rgba(167,139,250,0.9)", "d", "right");

    // підписи великих об'єктів
    tag(ctx, "опромінювач у фокусі", Fp.x + 13, Fp.y - 8, {
      color: C.amber, size: 10, border: "rgba(255,183,3,0.3)", bg: "rgba(20,14,4,0.84)"
    });
    tag(ctx, "дзеркало-параболоїд", X(-R) + 6, Y(top * 0.42) + 20, {
      color: "#bfefff", size: 9.5, bg: "rgba(7,20,30,0.7)"
    });
    tag(ctx, "f = " + ru(f, 2) + " м", X(0) - 26, Y(f * 0.32), {
      align: "right", color: "#ffc4cc", size: 9.5, bg: "rgba(7,13,27,0.8)"
    });
    tag(ctx, "d = " + ru(depth, 2) + " м", X(0) + 26, Y(top * 0.36), {
      align: "left", color: "#d9ccff", size: 9.5, bg: "rgba(7,13,27,0.8)"
    });

    // інфо-блок у куті
    const bx = 12, by = 12, bw = 132, bh = 74;
    ctx.save();
    roundRect(ctx, bx, by, bw, bh, 9);
    ctx.fillStyle = "rgba(7,13,27,0.8)";
    ctx.fill();
    ctx.strokeStyle = "rgba(126,163,220,0.2)";
    ctx.stroke();
    ctx.fillStyle = "rgba(126,163,220,0.55)";
    ctx.font = "9px " + MONO;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("парабола", bx + 10, by + 8);
    ctx.fillStyle = "#d6e6ff";
    ctx.font = "500 12px " + MONO;
    ctx.fillText("y = x² / (4f)", bx + 10, by + 22);
    ctx.fillStyle = "rgba(126,163,220,0.55)";
    ctx.font = "9px " + MONO;
    ctx.fillText("f/D = " + ru(st.ratio, 2), bx + 10, by + 44);
    ctx.fillText("розкрив Ω = " + ru(2 * Math.atan(R / (f - 0)) * 180 / Math.PI, 0) + "°", bx + 10, by + 58);
    ctx.restore();
  });

  /* ============================================================
     6. ДІАГРАМА СПРЯМОВАНОСТІ / ПІДСИЛЕННЯ
     ============================================================ */

  const gainState = { D: 1.2, freq: 12, eta: 0.65 };

  function gainOf(D, freq, eta) {
    const lambda = 0.3 / freq; // c = 3e8 м/с, частота в ГГц
    const G = eta * Math.pow((Math.PI * D) / lambda, 2);
    return { lambda: lambda, G: G, dBi: 10 * Math.log10(G) };
  }

  function beamwidth(D, lambda) {
    return 70 * (lambda / D);
  }

  const gain = new Stage("gainCanvas", function (s, ctx, t) {
    const w = s.w, h = s.h;
    const st = gainState;
    const info = gainOf(st.D, st.freq, st.eta);
    const th3 = Math.min(beamwidth(st.D, info.lambda), 60);

    const cx = w / 2;
    const cy = h - 34;
    const R = Math.min(w * 0.46, (h - 62) * 0.96);

    const DB_MIN = -40;
    const rOf = (db) => R * clamp((db - DB_MIN) / -DB_MIN, 0.028, 1);

    // сітка
    ctx.save();
    ctx.strokeStyle = "rgba(126,163,220,0.13)";
    ctx.lineWidth = 1;
    [-10, -20, -30, -40].forEach(function (db) {
      ctx.beginPath();
      ctx.arc(cx, cy, rOf(db), Math.PI, TAU);
      ctx.stroke();
    });
    ctx.strokeStyle = "rgba(126,163,220,0.09)";
    for (let a = -90; a <= 90; a += 30) {
      const rad = (a * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(rad) * R, cy - Math.cos(rad) * R);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "rgba(126,163,220,0.5)";
    ctx.font = "9px " + MONO;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    [-10, -20, -30].forEach(function (db) {
      ctx.fillText(db + " дБ", cx + 5, cy - rOf(db) + 1.5);
    });
    ctx.restore();

    // діаграма: головний пелюсток (гаусіана в дБ) + бічні
    const half = (th3 * Math.PI) / 180 / 2;
    const sinHalf = Math.max(Math.sin(half), 1e-4);
    const pts = [];
    const steps = 520;
    for (let i = 0; i <= steps; i++) {
      const phi = -(Math.PI / 2) * 0.998 + (i / steps) * Math.PI * 0.996;
      const sn = Math.abs(Math.sin(phi));
      const main = -3 * Math.pow(sn / sinHalf, 2);
      // гладкі бічні пелюстки: плавний «підлога», що спадає до −40 дБ
      const skirt = -13 - 27 * Math.pow(sn, 0.7);
      const db = Math.max(main, skirt);
      pts.push({ x: cx + Math.sin(phi) * rOf(db), y: cy - Math.cos(phi) * rOf(db) });
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    pts.forEach(function (p) { ctx.lineTo(p.x, p.y); });
    ctx.closePath();
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    grd.addColorStop(0, "rgba(76,201,240,0.05)");
    grd.addColorStop(0.55, "rgba(76,201,240,0.16)");
    grd.addColorStop(1, "rgba(167,139,250,0.28)");
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1.9;
    ctx.shadowColor = "rgba(76,201,240,0.8)";
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();

    // сектор −3 дБ
    const r3 = rOf(-3);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r3, -Math.PI / 2 - half, -Math.PI / 2 + half);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,183,3,0.10)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,183,3,0.75)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    tag(ctx, "θ = " + ru(th3, 2) + "°", cx + R * 0.52, cy - R * 0.66, {
      color: C.amber, size: 10.5, border: "rgba(255,183,3,0.3)", bg: "rgba(20,14,4,0.85)"
    });

    // вставка: головний пелюсток крупним планом
    const ix = 12, iy = 10, iw = Math.min(w * 0.38, 210), ih = Math.min(h * 0.32, 120);
    ctx.save();
    roundRect(ctx, ix, iy, iw, ih, 8);
    ctx.fillStyle = "rgba(6,11,23,0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(126,163,220,0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const zoomDeg = Math.max(th3 * 2.6, 2.5);
    const gx0 = ix + 26, gx1 = ix + iw - 10, gy0 = iy + 22, gy1 = iy + ih - 18;
    const gAt = (deg) => Math.exp(-2.7726 * Math.pow(deg / (th3 / 2), 2)); // −3 дБ на θ/2
    ctx.strokeStyle = "rgba(126,163,220,0.12)";
    for (let k = 1; k <= 2; k++) {
      const yy = gy1 - (gy1 - gy0) * (k / 3);
      ctx.beginPath(); ctx.moveTo(gx0, yy); ctx.lineTo(gx1, yy); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,183,3,0.4)";
    dashed(ctx, "rgba(255,183,3,0.4)", [3, 3]);
    const yy3 = gy1 - (gy1 - gy0) * 0.5;
    ctx.beginPath(); ctx.moveTo(gx0, yy3); ctx.lineTo(gx1, yy3); ctx.stroke();
    solid(ctx);

    ctx.beginPath();
    let first = true;
    for (let i = 0; i <= 160; i++) {
      const deg = -zoomDeg + (2 * zoomDeg * i) / 160;
      const val = gAt(deg);
      const px = gx0 + ((deg + zoomDeg) / (2 * zoomDeg)) * (gx1 - gx0);
      const py = gy1 - val * (gy1 - gy0);
      if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 2;
    ctx.shadowColor = "rgba(76,201,240,0.7)";
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(126,163,220,0.6)";
    ctx.font = "9px " + MONO;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("крупно: ±" + ru(zoomDeg, 1) + "°", ix + 8, iy + 6);
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText("−3 дБ", gx1, gy1 + 14);
    ctx.textAlign = "center";
    ctx.fillText("0°", (gx0 + gx1) / 2, gy1 + 14);
    ctx.restore();
    tag(ctx, "0 дБ", cx, cy - R - 6, { align: "center", v: "bottom", color: C.muted, size: 9 });

    ctx.save();
    ctx.strokeStyle = "rgba(126,163,220,0.2)";
    ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
    ctx.fillStyle = "rgba(126,163,220,0.42)";
    ctx.font = "9px " + MONO;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("−90°", cx - R + 14, cy + 7);
    ctx.fillText("+90°", cx + R - 14, cy + 7);
    ctx.restore();
  });



  /* ============================================================
     7. НЕСУЧА ХВИЛЯ + МОДУЛЯЦІЯ
     ============================================================ */

  const waveState = { mode: "am", A: 0.8, fc: 12, fm: 1.2, depth: 0.6 };

  const wave = new Stage("waveCanvas", function (s, ctx, t) {
    const w = s.w, h = s.h;
    const st = waveState;
    const midY = h * 0.5;
    const ampPx = h * 0.34;

    // сітка осцилографа
    ctx.save();
    ctx.strokeStyle = "rgba(126,163,220,0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(126,163,220,0.2)";
    ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(w, midY); ctx.stroke();
    ctx.restore();

    const span = 3 / st.fm; // 3 періоди модуляції, секунди (умовні)
    const shift = ((t / 1000) * 0.35) / st.fm;
    const f = (x) => (x / w) * span - shift;

    const modAt = (tt) => Math.sin(TAU * st.fm * tt);
    const envAt = (tt) => st.A * (1 + st.depth * modAt(tt));

    const samples = [];
    for (let px = 0; px <= w; px += 2) {
      const tt = f(px);
      let v;
      if (st.mode === "am") {
        v = envAt(tt) * Math.sin(TAU * st.fc * tt);
      } else {
        const beta = st.depth * 5;
        v = st.A * Math.sin(TAU * st.fc * tt + beta * modAt(tt));
      }
      samples.push({ x: px, y: midY - v * ampPx, v: v });
    }

    // заповнення під кривою
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(samples[0].x, midY);
    samples.forEach(function (p) { ctx.lineTo(p.x, p.y); });
    ctx.lineTo(samples[samples.length - 1].x, midY);
    ctx.closePath();
    const grd = ctx.createLinearGradient(0, midY - ampPx, 0, midY + ampPx);
    grd.addColorStop(0, "rgba(76,201,240,0.22)");
    grd.addColorStop(0.5, "rgba(76,201,240,0.04)");
    grd.addColorStop(1, "rgba(167,139,250,0.18)");
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.restore();

    // огинаюча
    if (st.mode === "am") {
      ctx.save();
      dashed(ctx, "rgba(255,183,3,0.55)", [5, 5]);
      ctx.lineWidth = 1.2;
      [-1, 1].forEach(function (sg) {
        ctx.beginPath();
        for (let px = 0; px <= w; px += 4) {
          const e = sg * envAt(f(px)) * ampPx;
          const y = midY - e;
          if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
        }
        ctx.stroke();
      });
      solid(ctx);
      ctx.restore();
    }

    // сигнал
    ctx.save();
    ctx.beginPath();
    samples.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1.9;
    ctx.shadowColor = "rgba(76,201,240,0.85)";
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();

    // промінь «зараз»
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w - 1, 0);
    ctx.lineTo(w - 1, h);
    ctx.stroke();
    ctx.restore();

    tag(ctx, st.mode === "am" ? "АМ · амплітудна модуляція" : "ЧМ · частотна модуляція", 12, 14, {
      color: C.cyan, size: 10.5, v: "top", border: "rgba(76,201,240,0.3)"
    });

    if (st.mode === "am") {
      tag(ctx, "огинаюча", w - 12, h - 12, {
        align: "right", v: "bottom", color: C.amber, size: 9.5
      });
    } else {
      tag(ctx, "частота «дихає»", w - 12, h - 12, {
        align: "right", v: "bottom", color: C.amber, size: 9.5
      });
    }
  });

  /* ---------------- Експорт ---------------- */

  window.Demo = {
    parabola: parabola,
    focus: focus,
    paths: paths,
    dish: dish,
    gain: gain,
    wave: wave,
    hero: hero,
    state: {
      parabola: parabolaState,
      focus: focusState,
      paths: pathsState,
      dish: dishState,
      gain: gainState,
      wave: waveState
    },
    gainOf: gainOf,
    beamwidth: beamwidth,
    helpers: { ru: ru, clamp: clamp }
  };
})();
