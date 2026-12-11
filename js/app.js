/* ============================================================
   Логіка презентації: навігація, повзунки, тест
   ============================================================ */
(function () {
  "use strict";

  const D = window.Demo;
  const S = D.state;
  const ru = D.helpers.ru;
  const clamp = D.helpers.clamp;

  const slides = Array.from(document.querySelectorAll(".slide"));
  const total = slides.length;
  let index = 0;

  /* ---------------- Навігація ---------------- */

  const progressBar = document.getElementById("progressBar");
  const curNum = document.getElementById("curNum");
  const totalNum = document.getElementById("totalNum");
  const dotsWrap = document.getElementById("dots");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");

  totalNum.textContent = total;

  slides.forEach(function (s, i) {
    const b = document.createElement("button");
    b.className = "dot-btn";
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", "Слайд " + (i + 1) + ": " + (s.dataset.title || ""));
    b.innerHTML = '<span class="dot-btn__tip">' + (i + 1) + " · " + (s.dataset.title || "") + "</span>";
    b.addEventListener("click", function () { go(i); });
    dotsWrap.appendChild(b);
  });
  const dotBtns = Array.from(dotsWrap.children);

  function setVisibility() {
    D.hero.visible = index === 0;
    D.parabola.visible = index === 1;
    D.focus.visible = index === 2;
    D.paths.visible = index === 3;
    D.dish.visible = index === 4;
    D.gain.visible = index === 5;
    D.wave.visible = index === 6;
  }

  let leaveTimer = 0;

  function go(i) {
    i = clamp(i, 0, total - 1);
    if (i === index) return;

    const old = slides[index];
    const next = slides[i];

    slides.forEach(function (s) {
      if (s !== next) { s.classList.remove("is-active"); s.classList.remove("is-leaving"); }
    });
    if (old !== next) {
      old.classList.add("is-leaving");
      window.clearTimeout(leaveTimer);
      leaveTimer = window.setTimeout(function () { old.classList.remove("is-leaving"); }, 620);
      next.scrollTop = 0;
      next.classList.add("is-active");
    }

    index = i;
    curNum.textContent = i + 1;
    progressBar.style.width = ((i + 1) / total) * 100 + "%";
    dotBtns.forEach(function (b, k) {
      b.classList.toggle("is-active", k === i);
      b.setAttribute("aria-selected", k === i ? "true" : "false");
    });
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === total - 1;

    const activeDot = dotBtns[i];
    if (activeDot && activeDot.scrollIntoView) {
      activeDot.scrollIntoView({ block: "nearest", inline: "nearest" });
    }

    setVisibility();
    // канваси іноді з'являються з нульовим розміром — перерахуємо
    window.requestAnimationFrame(function () {
      [D.hero, D.parabola, D.focus, D.paths, D.dish, D.gain, D.wave].forEach(function (s) {
        if (s.visible) s.resize();
      });
    });

    // хеш для можливості поділитися слайдом
    try {
      if (history.replaceState) history.replaceState(null, "", "#slide-" + (i + 1));
    } catch (e) { /* file:// або sandbox — не критично */ }
  }

  prevBtn.addEventListener("click", function () { go(index - 1); });
  nextBtn.addEventListener("click", function () { go(index + 1); });

  document.querySelectorAll("[data-go]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const v = btn.dataset.go;
      if (v === "next") go(index + 1);
      else if (v === "first") go(0);
      else if (v === "last") go(total - 1);
    });
  });

  document.addEventListener("keydown", function (e) {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" && e.key !== "Escape") return;
    if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && tag !== "BUTTON")) {
      e.preventDefault(); go(index + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault(); go(index - 1);
    } else if (e.key === "Home") { e.preventDefault(); go(0); }
    else if (e.key === "End") { e.preventDefault(); go(total - 1); }
  });

  // свайпи (не заважаємо повзункам)
  let tx = 0, ty = 0, tracking = false;
  document.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    const t = e.target;
    if (t.closest && t.closest("input")) { tracking = false; return; }
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
    tracking = true;
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - tx;
    const dy = t.clientY - ty;
    if (Math.abs(dx) > 80 && Math.abs(dy) < 60) go(index + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // початковий слайд з хешу
  const m = /slide-(\d+)/.exec(location.hash);
  if (m) {
    const start = clamp(parseInt(m[1], 10) - 1, 0, total - 1);
    slides.forEach(function (s) { s.classList.remove("is-active"); });
    slides[start].classList.add("is-active");
    index = start;
    curNum.textContent = start + 1;
    progressBar.style.width = ((start + 1) / total) * 100 + "%";
    dotBtns.forEach(function (b, k) { b.classList.toggle("is-active", k === start); });
    prevBtn.disabled = start === 0;
    nextBtn.disabled = start === total - 1;
  } else {
    dotBtns[0].classList.add("is-active");
    prevBtn.disabled = true;
    progressBar.style.width = (1 / total) * 100 + "%";
  }
  setVisibility();

  /* ---------------- Слайд 2: парабола ---------------- */

  const aR = document.getElementById("aRange");
  const hR = document.getElementById("hRange");
  const kR = document.getElementById("kRange");
  const aOut = document.getElementById("aOut");
  const hOut = document.getElementById("hOut");
  const kOut = document.getElementById("kOut");
  const eqVertex = document.getElementById("eqVertex");
  const eqStandard = document.getElementById("eqStandard");
  const vertexOut = document.getElementById("vertexOut");
  const discOut = document.getElementById("discOut");
  const rootsOut = document.getElementById("rootsOut");

  const sign = (v) => (v < 0 ? " − " : " + ");
  const absn = (v) => ru(Math.abs(v), 2);

  function updateParabola() {
    const a = parseFloat(aR.value);
    const h = parseFloat(hR.value);
    const k = parseFloat(kR.value);
    S.parabola.a = a; S.parabola.h = h; S.parabola.k = k;

    aOut.textContent = ru(a, 2);
    hOut.textContent = ru(h, 1);
    kOut.textContent = ru(k, 1);

    const inner = h === 0 ? "x" : "(x" + sign(-h) + absn(h) + ")";
    eqVertex.textContent = "y = " + ru(a, 2) + inner + "²" + (k === 0 ? "" : sign(k) + absn(k));
    const b = -2 * a * h;
    const c = a * h * h + k;
    eqStandard.textContent = "y = " + ru(a, 2) + "x²" + sign(b) + absn(b) + "x" + sign(c) + absn(c);

    vertexOut.textContent = "(" + ru(h, 1) + "; " + ru(k, 1) + ")";

    const Dd = b * b - 4 * a * c;
    discOut.textContent = a === 0 ? "не квадратне" : ru(Dd, 2);
    if (a === 0) {
      rootsOut.textContent = "лінійне: x = " + ru(-c / b, 2);
    } else if (Dd < 0) {
      rootsOut.textContent = "коренів немає (D < 0)";
    } else if (Math.abs(Dd) < 1e-9) {
      rootsOut.textContent = "x₁ = x₂ = " + ru(-b / (2 * a), 2);
    } else {
      const r1 = (-b - Math.sqrt(Dd)) / (2 * a);
      const r2 = (-b + Math.sqrt(Dd)) / (2 * a);
      rootsOut.textContent = "x₁ = " + ru(Math.min(r1, r2), 2) + ",  x₂ = " + ru(Math.max(r1, r2), 2);
    }
  }

  [aR, hR, kR].forEach(function (r) { r.addEventListener("input", updateParabola); });
  updateParabola();

  const PARAB_PRESETS = {
    standard: [1, 0, 0],
    antenna: [0.25, 0, 0],
    wide: [0.12, 0, 1.2],
    reset: [0.6, 0, 0]
  };
  document.querySelectorAll("[data-parab-preset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const p = PARAB_PRESETS[btn.dataset.parabPreset];
      if (!p) return;
      aR.value = p[0]; hR.value = p[1]; kR.value = p[2];
      updateParabola();
    });
  });

  /* ---------------- Слайд 3: фокус ---------------- */

  const fR = document.getElementById("focusFRange");
  const pR = document.getElementById("pointXRange");
  const fOut = document.getElementById("focusFOut");
  const pOut = document.getElementById("pointXOut");
  const focusPointOut = document.getElementById("focusPointOut");
  const directrixOut = document.getElementById("directrixOut");
  const distPF = document.getElementById("distPF");
  const distPD = document.getElementById("distPD");
  const raysToggle = document.getElementById("raysToggle");
  const animToggle = document.getElementById("animToggle");

  function updateFocus() {
    const f = parseFloat(fR.value);
    const x = parseFloat(pR.value);
    S.focus.f = f; S.focus.xp = x;
    fOut.textContent = ru(f, 2);
    pOut.textContent = ru(x, 2);
    focusPointOut.textContent = "(0; " + ru(f, 2) + ")";
    directrixOut.textContent = "y = −" + ru(f, 2);
    const y = (x * x) / (4 * f);
    const dPF = Math.hypot(x, y - f);
    const dPD = y + f;
    distPF.textContent = ru(dPF, 2);
    distPD.textContent = ru(dPD, 2);
  }

  fR.addEventListener("input", updateFocus);
  pR.addEventListener("input", updateFocus);
  updateFocus();

  raysToggle.addEventListener("click", function () {
    S.focus.rays = !S.focus.rays;
    raysToggle.classList.toggle("is-on", S.focus.rays);
    raysToggle.setAttribute("aria-pressed", S.focus.rays ? "true" : "false");
    raysToggle.textContent = "Промені: " + (S.focus.rays ? "увімк." : "вимк.");
  });
  animToggle.addEventListener("click", function () {
    S.focus.anim = !S.focus.anim;
    animToggle.classList.toggle("is-on", S.focus.anim);
    animToggle.setAttribute("aria-pressed", S.focus.anim ? "true" : "false");
    animToggle.textContent = "Анімація: " + (S.focus.anim ? "увімк." : "вимк.");
  });
  document.querySelectorAll("[data-focus-preset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      fR.value = btn.dataset.focusPreset;
      updateFocus();
    });
  });

  /* ---------------- Слайд 4: рівні шляхи ---------------- */

  const frontR = document.getElementById("frontRange");
  const pathsFR = document.getElementById("pathsFRange");
  const frontOut = document.getElementById("frontOut");
  const pathsFOut = document.getElementById("pathsFOut");
  const pathsAnimToggle = document.getElementById("pathsAnimToggle");
  const pathList = document.getElementById("pathList");
  const sweepBtn = document.getElementById("pathsSweepBtn");

  const RAY_XS = [-4.4, -3, -1.6, 0, 1.6, 3, 4.4];
  const RAY_COLORS = ["#4cc9f0", "#5ad2ea", "#7ad9e4", "#a78bfa", "#7ad9e4", "#5ad2ea", "#4cc9f0"];

  function updatePaths() {
    const Y = parseFloat(frontR.value);
    const f = parseFloat(pathsFR.value);
    S.paths.Y = Y; S.paths.f = f;
    frontOut.textContent = ru(Y, 1);
    pathsFOut.textContent = ru(f, 2);

    const rows = RAY_XS.map(function (x, i) {
      const y = (x * x) / (4 * f);
      const d1 = Y - y;
      const d2 = y + f;
      return {
        x: x, y: y, d1: d1, d2: d2, L: d1 + d2, color: RAY_COLORS[i]
      };
    });

    let html = '<div class="path-item path-item--head"><span>точка x</span><span>шлях L</span></div>';
    rows.forEach(function (r) {
      html +=
        '<div class="path-item">' +
        '<span class="path-swatch" style="background:' + r.color + '"></span>' +
        '<span>x = ' + ru(r.x, 1) + " · y = " + ru(r.y, 2) + "</span>" +
        "<b>" + ru(r.L, 2) + "</b>" +
        '<span class="src">(' + ru(r.d1, 2) + " + " + ru(r.d2, 2) + ") = Y + f</span>" +
        "</div>";
    });
    pathList.innerHTML = html;
  }

  frontR.addEventListener("input", updatePaths);
  pathsFR.addEventListener("input", updatePaths);
  updatePaths();

  pathsAnimToggle.addEventListener("click", function () {
    S.paths.anim = !S.paths.anim;
    pathsAnimToggle.classList.toggle("is-on", S.paths.anim);
    pathsAnimToggle.setAttribute("aria-pressed", S.paths.anim ? "true" : "false");
    pathsAnimToggle.textContent = "Анімація: " + (S.paths.anim ? "увімк." : "вимк.");
  });
  sweepBtn.addEventListener("click", function () {
    S.paths.boost = -performance.now() / 1000;
    S.paths.anim = true;
    pathsAnimToggle.classList.add("is-on");
    pathsAnimToggle.setAttribute("aria-pressed", "true");
    pathsAnimToggle.textContent = "Анімація: увімк.";
  });

  /* ---------------- Слайд 5: тарілка ---------------- */

  const dishDR = document.getElementById("dishDRange");
  const ratioR = document.getElementById("ratioRange");
  const dishDOut = document.getElementById("dishDOut");
  const ratioOut = document.getElementById("ratioOut");
  const dishFOut = document.getElementById("dishFOut");
  const dishDepthOut = document.getElementById("dishDepthOut");
  const dishAngleOut = document.getElementById("dishAngleOut");
  const dishRatioOut = document.getElementById("dishRatioOut");
  const dishVerdict = document.getElementById("dishVerdict");
  const dishVerdictTitle = document.getElementById("dishVerdictTitle");
  const dishVerdictText = document.getElementById("dishVerdictText");

  function updateDish() {
    const Dm = parseFloat(dishDR.value);
    const ratio = parseFloat(ratioR.value);
    S.dish.D = Dm; S.dish.ratio = ratio;
    const f = ratio * Dm;
    const depth = (Dm * Dm) / (16 * f);
    const halfAngle = Math.atan(Dm / 2 / (f - depth)) * 180 / Math.PI;
    const fullAngle = Math.max(0, 2 * halfAngle);

    dishDOut.textContent = ru(Dm, 2);
    ratioOut.textContent = ru(ratio, 2);
    dishFOut.textContent = ru(f, 2) + " м";
    dishDepthOut.textContent = ru(depth, 2) + " м";
    dishAngleOut.textContent = ru(fullAngle, 0) + "°";
    dishRatioOut.textContent = ru(ratio, 2);

    let kind = "ok", title = "Класична геометрія", text =
      "Значення f/D у межах 0.25–0.5 — стандарт для супутникових антен: опромінювач зручно розмістити, втрати мінімальні.";
    if (ratio < 0.25) {
      kind = "warn";
      title = "Дуже глибока чаша";
      text = "Малий f/D: опромінювач близько до дзеркала, кут розкриву великий, частина хвилі «переливається» повз нього. Підсилення падає.";
    } else if (ratio > 0.5) {
      kind = "warn";
      title = "Дуже мілка чаша";
      text = "Великий f/D: опромінювач далеко, частина енергії проходить повз дзеркало — зростає рівень бічних пелюсток і шум.";
    } else if (ratio > 0.45) {
      kind = "ok";
      title = "Мілка, але робоча";
      text = "f/D близько 0.5 — типово для офсетних антен: менше затінення опромінювачем, але потрібен ширший опромінювач.";
    }
    if (fullAngle > 170) {
      kind = "bad";
      title = "Опромінювач не «бачить» краї";
      text = "Кут розкриву близький до 180°: ефективна апертура різко меншає. Формула G = η(πD/λ)² вже не працює з η = 0.65.";
    }

    dishVerdict.dataset.kind = kind;
    dishVerdictTitle.textContent = title;
    dishVerdictText.textContent = text;
  }

  dishDR.addEventListener("input", updateDish);
  ratioR.addEventListener("input", updateDish);
  updateDish();

  document.querySelectorAll("[data-dish-preset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      ratioR.value = btn.dataset.dishPreset;
      updateDish();
    });
  });

  /* ---------------- Слайд 6: підсилення ---------------- */

  const gDR = document.getElementById("gainDRange");
  const gFR = document.getElementById("gainFreqRange");
  const gER = document.getElementById("gainEffRange");
  const gDOut = document.getElementById("gainDOut");
  const gFOut = document.getElementById("gainFreqOut");
  const gEOut = document.getElementById("gainEffOut");
  const gainOut = document.getElementById("gainOut");
  const lambdaOut = document.getElementById("lambdaOut");
  const beamOut = document.getElementById("beamOut");
  const spotOut = document.getElementById("spotOut");

  function updateGain() {
    const Dm = parseFloat(gDR.value);
    const freq = parseFloat(gFR.value);
    const eta = parseFloat(gER.value);
    S.gain.D = Dm; S.gain.freq = freq; S.gain.eta = eta;

    const info = D.gainOf(Dm, freq, eta);
    const th = D.beamwidth(Dm, info.lambda);
    const orbit = freq > 6 ? 35786 : 550; // км — GEO або LEO
    const spot = 2 * orbit * Math.tan((th * Math.PI) / 180 / 2);

    gDOut.textContent = ru(Dm, 2);
    gFOut.textContent = ru(freq, 1);
    gEOut.textContent = ru(eta, 2);
    gainOut.textContent = ru(info.dBi, 1);
    lambdaOut.textContent = info.lambda >= 1
      ? ru(info.lambda, 2) + " м"
      : ru(info.lambda * 100, 2) + " см";
    beamOut.textContent = ru(th, 2) + "°";
    spotOut.textContent = "≈ " + (spot >= 10 ? Math.round(spot) : ru(spot, 1)) + " км";
  }

  [gDR, gFR, gER].forEach(function (r) { r.addEventListener("input", updateGain); });
  updateGain();

  const GAIN_PRESETS = {
    starlink: [0.6, 12, 0.6],
    vsat: [1.2, 14, 0.65],
    deep: [5, 5, 0.7]
  };
  document.querySelectorAll("[data-gain-preset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const p = GAIN_PRESETS[btn.dataset.gainPreset];
      if (!p) return;
      gDR.value = p[0]; gFR.value = p[1]; gER.value = p[2];
      updateGain();
    });
  });

  /* ---------------- Слайд 7: несуча хвиля ---------------- */

  const ampR = document.getElementById("ampRange");
  const carrierR = document.getElementById("carrierRange");
  const modR = document.getElementById("modRange");
  const depthR = document.getElementById("depthRange");
  const ampOut = document.getElementById("ampOut");
  const carrierOut = document.getElementById("carrierOut");
  const modOut = document.getElementById("modOut");
  const depthOut = document.getElementById("depthOut");
  const depthLabel = document.getElementById("depthLabel");
  const waveFormula = document.getElementById("waveFormula");
  const waveWarn = document.getElementById("waveWarn");

  function updateWave() {
    const A = parseFloat(ampR.value);
    const fc = parseFloat(carrierR.value);
    const fm = parseFloat(modR.value);
    const m = parseFloat(depthR.value);
    S.wave.A = A; S.wave.fc = fc; S.wave.fm = fm; S.wave.depth = m;

    ampOut.textContent = ru(A, 2);
    carrierOut.textContent = ru(fc, 0);
    modOut.textContent = ru(fm, 1);
    depthOut.textContent = ru(m, 2);

    const fmLabel = ru(fm, 1);

    if (S.wave.mode === "am") {
      depthLabel.innerHTML = "m <small>— глибина АМ</small>";
      waveFormula.innerHTML = "s(t) = " + ru(A, 2) + "(1 + " + ru(m, 2) + "·sin 2π·" + fmLabel +
        "t) · sin 2π·" + ru(fc, 0) + "t";
      waveWarn.hidden = m <= 1;
    } else {
      depthLabel.innerHTML = "β <small>— індекс ЧМ</small>";
      waveFormula.innerHTML = "s(t) = " + ru(A, 2) + "·sin( 2π·" + ru(fc, 0) + "t + " +
        ru(m * 5, 1) + "·sin 2π·" + fmLabel + "t )";
      waveWarn.hidden = true;
    }
  }

  [ampR, carrierR, modR, depthR].forEach(function (r) { r.addEventListener("input", updateWave); });
  updateWave();

  document.querySelectorAll("[data-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      S.wave.mode = btn.dataset.mode;
      document.querySelectorAll("[data-mode]").forEach(function (b) {
        const on = b === btn;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      updateWave();
    });
  });

  /* ---------------- Слайд 8: приклади ---------------- */

  const FACTS = [
    "Діаметр 0.6 м на 12 ГГц — це приблизно 34 дБі: сигнал у 2500 разів сильніший за ізотропний.",
    "FAST має 4450 активних панелей, які разом формують у фокусі ділянку параболоїда.",
    "Радар із променем 1° на 100 км «малює» на землі пляму ≈1.7 км.",
    "Густина потоку від супутника — порядку 10⁻¹⁴ Вт/м². Тарілка збирає це в опромінювач, бо це єдина точка, де все додається в фазі.",
    "Радіорелейна лінія на 20 км: тарілки 1.8 м, підсилення ≈ 40 дБі кожна.",
    "Параболічний концентратор 2 м фокусує сонячне світло майже в точку — там плавиться метал."
  ];

  const exampleCards = Array.from(document.querySelectorAll(".example"));
  const factText = document.getElementById("factText");
  exampleCards.forEach(function (card, i) {
    card.addEventListener("click", function () {
      const willOpen = !card.classList.contains("is-open");
      exampleCards.forEach(function (c) { c.classList.remove("is-open"); });
      if (willOpen) card.classList.add("is-open");
      factText.textContent = FACTS[i] || FACTS[0];
    });
  });

  /* ---------------- Слайд 9: тест ---------------- */

  const QUESTIONS = [
    {
      q: "Яке рівняння описує параболу з фокусом F(0; 2)?",
      options: ["y = x² / 2", "y = x² / 8", "y = 2x²", "y = x² / 4"],
      correct: 1,
      explain: "Канонічне рівняння y = x²/(4f). Якщо f = 2, то 4f = 8, отже y = x²/8."
    },
    {
      q: "Тарілка має діаметр D = 1.2 м і f/D = 0.35. Яка фокусна відстань?",
      options: ["0.35 м", "1.2 м", "0.3 м", "0.42 м"],
      correct: 3,
      explain: "f = (f/D) · D = 0.35 · 1.2 = 0.42 м. Глибина при цьому d = D²/16f ≈ 0.21 м."
    },
    {
      q: "Що станеться з шириною променя θ ≈ 70°·λ/D, якщо діаметр тарілки збільшити вдвічі?",
      options: ["Промінь стане вдвічі ширшим", "Не зміниться", "Промінь стане вдвічі вужчим", "Промінь зникне"],
      correct: 2,
      explain: "θ обернено пропорційний D: більша тарілка — вужчий промінь і більше підсилення G = η(πD/λ)²."
    }
  ];

  const quizList = document.getElementById("quizList");
  const quizScore = document.getElementById("quizScore");
  const quizVerdict = document.getElementById("quizVerdict");
  const quizReset = document.getElementById("quizReset");
  let answered = 0, right = 0;

  const VERDICTS = {
    0: "Нуль із трьох. Прокрути назад до слайда про фокус — там уся суть.",
    1: "Є база — переглянь слайд про фокус ще раз.",
    2: "Добре! Одне питання ще гуляє.",
    3: "Ідеально: формула, геометрія і фізика на місці."
  };

  function buildQuiz() {
    answered = 0; right = 0;
    quizScore.textContent = "0";
    quizVerdict.textContent = VERDICTS[0];
    quizList.innerHTML = "";
    QUESTIONS.forEach(function (item, qi) {
      const el = document.createElement("div");
      el.className = "question";
      let html =
        '<div class="question__head">' +
        '<span class="question__num">Q' + (qi + 1) + "</span>" +
        '<p class="question__text">' + item.q + "</p>" +
        "</div>" +
        '<div class="options">';
      item.options.forEach(function (opt, oi) {
        html += '<button class="option" type="button" data-q="' + qi + '" data-o="' + oi + '">' +
          '<span class="option__key">' + "ABCD"[oi] + "</span>" + opt + "</button>";
      });
      html += "</div>";
      el.innerHTML = html;
      quizList.appendChild(el);

      el.querySelectorAll(".option").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (el.dataset.done) return;
          el.dataset.done = "1";
          const oi = parseInt(btn.dataset.o, 10);
          const ok = oi === item.correct;
          el.classList.add(ok ? "is-correct" : "is-wrong");
          el.querySelectorAll(".option").forEach(function (b, k) {
            b.disabled = true;
            if (k === item.correct) b.classList.add("is-correct");
            if (k === oi && !ok) b.classList.add("is-wrong");
          });
          const p = document.createElement("p");
          p.className = "question__explain";
          p.textContent = (ok ? "Правильно. " : "Не зовсім. ") + item.explain;
          el.appendChild(p);
          answered++;
          if (ok) right++;
          quizScore.textContent = String(right);
          quizVerdict.textContent = answered === QUESTIONS.length
            ? VERDICTS[right]
            : "Відповідей: " + answered + " з " + QUESTIONS.length + ".";
        });
      });
    });
  }
  buildQuiz();
  quizReset.addEventListener("click", buildQuiz);

  // Попередня перевірка Demo на місці
  if (!D) {
    console.warn("Demo module не завантажився");
  }
})();
