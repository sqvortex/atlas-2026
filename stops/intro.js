/* Вступление «Письмо из Минска»: после входа по слову и до титула карты.
   Конверт «Елизавете» завязан красной ниточкой восьмёркой на двух пуговицах. Лиза тянет ниточку пальцем,
   нить живая (верлет), разматывается с пуговиц, клапан открывается, выезжает карточка с приветствием
   и голосовым (media/intro/privet.ogg + media/intro/words.js; пока файлов нет, голосового просто нет).
   «В путь» — ниточка улетает и ложится в нить карты, стартует титул.
   Показывается сразу после входа по слову; ?intro в адресе — показать ещё раз (для проверки).
   Встраивание: подменяет window.LOCK_GATE, который ждёт титул карты (app.js) и музыка (music.js). */
(() => {
  'use strict';
  const FORCE = /[?&]intro(=|&|$)/.test(location.search);
  const TEST = /[?&](star|fork)=/.test(location.search);
  if (TEST || (!document.getElementById('lock') && !FORCE)) return;

  const { animate, utils } = anime;
  const stagger = anime.stagger || utils.stagger;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const D = (ms) => (REDUCE ? 0 : ms);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const play = (t, p) => new Promise((r) => animate(t, { ...p, onComplete: () => r() }));
  const el = (t, a, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const TEXT = {
    kicker: 'Почта из Минска',
    title: 'Тебе <em>письмо</em>',
    to: 'Елизавете',
    from: 'из Минска, в Нижний Новгород',
    hint: 'Потяни за ниточку',
    hi: 'Привет, котёнок',
    body: 'Я сделал для тебя кое-что. Это наш с тобой год, от твоего города до моего.',
    go: 'В путь',
  };
  const EW = 342, EH = 232;                     // конверт в своих единицах
  const B1 = [171, 124], B2 = [171, 168];       // пуговицы
  // восьмёрка вокруг пуговиц: путь кончается у нижней пуговицы, дальше свободный конец
  const WOUND = 'M171 114 C 188 116, 188 132, 171 134 C 154 136, 154 158, 171 158 C 190 158, 190 178, 171 178 C 150 178, 152 160, 171 158 C 186 156, 186 136, 171 134 C 156 132, 156 114, 171 114 C 182 114, 186 126, 178 140 C 172 152, 168 166, 171 178';

  // ---------- разметка ----------
  const root = document.createElement('div');
  root.id = 'intro';
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'inH');
  root.innerHTML = `
    <svg class="in-grat" aria-hidden="true"></svg>
    <div class="in-grain" aria-hidden="true"></div>
    <header class="in-head"><p class="in-kicker">${TEXT.kicker}</p><h1 class="in-h" id="inH">${TEXT.title}</h1></header>
    <svg class="in-back" aria-hidden="true"></svg>
    <article class="in-card" aria-hidden="true">
      <div class="in-grain" aria-hidden="true"></div>
      <p class="in-hi">${TEXT.hi}</p>
      <p class="in-tx">${TEXT.body}</p>
      <div class="in-voice"></div>
    </article>
    <svg class="in-front" aria-hidden="true"></svg>
    <svg class="in-rope" aria-hidden="true"></svg>
    <p class="in-hint" aria-hidden="true">${TEXT.hint}</p>
    <button class="in-sr" type="button">Открыть письмо</button>
    <button class="in-go" type="button">${TEXT.go}</button>
    <p class="in-coords" aria-hidden="true">53°54′ с. ш. 27°34′ в. д. &nbsp;→&nbsp; 56°19′ с. ш. 44°00′ в. д.</p>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const head = $('.in-head'), hint = $('.in-hint'), coords = $('.in-coords'), card = $('.in-card'), go = $('.in-go'), sr = $('.in-sr');
  const svgBack = $('.in-back'), svgFront = $('.in-front'), svgRope = $('.in-rope'), grat = $('.in-grat');

  // бумажное зерно
  {
    const c = document.createElement('canvas'); c.width = c.height = 220;
    const x = c.getContext('2d'), img = x.createImageData(220, 220);
    for (let i = 0; i < img.data.length; i += 4) { const v = 200 + Math.random() * 55; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 4; img.data[i + 3] = 26; }
    x.putImageData(img, 0, 0);
    root.querySelectorAll('.in-grain').forEach((g) => { g.style.backgroundImage = `url(${c.toDataURL()})`; });
  }

  // ---------- конверт: задняя стенка, лицевой карман, клапан ----------
  const back = el('g', {}, svgBack);
  const defs = el('defs', {}, svgBack);
  const sh = el('filter', { id: 'inShadow', x: '-20%', y: '-20%', width: '140%', height: '170%' }, defs);
  el('feDropShadow', { dx: 0, dy: 14, stdDeviation: 12, 'flood-color': '#1E2C40', 'flood-opacity': .22 }, sh);
  el('rect', { width: EW, height: EH, rx: 3, class: 'in-env-back', filter: 'url(#inShadow)' }, back);
  el('path', { d: `M0 0 L${EW} 0 L${EW / 2} 132 Z`, class: 'in-env-inside' }, back);
  const flapBack = el('path', { d: `M0 0 L${EW / 2} 132 L${EW} 0`, class: 'in-flap in-flap--in' }, back);   // открытый клапан (изнанка)
  flapBack.style.opacity = 0;

  const front = el('g', {}, svgFront);
  el('path', { d: `M0 0 L${EW / 2} 132 L${EW} 0 L${EW} ${EH} L0 ${EH} Z`, class: 'in-env-front' }, front);
  el('path', { d: `M0 ${EH} L148 120 Q171 104 194 120 L${EW} ${EH}`, class: 'in-env-fold' }, front);
  el('path', { d: `M0 0 L${EW / 2} 132 L${EW} 0`, class: 'in-env-fold' }, front);
  // марка-снежинка и штемпель
  const stamp = el('g', { transform: 'translate(262 22)' }, front);
  el('rect', { width: 58, height: 70, class: 'in-stamp' }, stamp);
  const perf = el('g', { class: 'in-perf' }, stamp);
  for (let i = 0; i < 10; i++) { el('circle', { cx: (i + .5) * 5.8, cy: 0, r: 2.1 }, perf); el('circle', { cx: (i + .5) * 5.8, cy: 70, r: 2.1 }, perf); }
  for (let j = 0; j < 12; j++) { el('circle', { cx: 0, cy: (j + .5) * 70 / 12, r: 2.1 }, perf); el('circle', { cx: 58, cy: (j + .5) * 70 / 12, r: 2.1 }, perf); }
  el('rect', { x: 6, y: 6, width: 46, height: 58, class: 'in-stamp-in' }, stamp);
  const rose = el('g', { transform: 'translate(11 9) scale(.36)' }, stamp);
  for (let k = 0; k < 6; k++) {
    const g = el('g', { transform: `rotate(${k * 60} 50 50)` }, rose);
    el('path', { d: 'M50 50L44.5 38L50 10L55.5 38Z', fill: k ? '#1E2C40' : '#B0213A' }, g);
    el('path', { d: 'M50 10L55.5 38L50 50Z', fill: '#000', opacity: .18 }, g);
  }
  el('circle', { cx: 50, cy: 50, r: 5, fill: '#EEF2F1', stroke: '#1E2C40', 'stroke-width': 2.5 }, rose);
  el('text', { x: 29, y: 56, 'text-anchor': 'middle', class: 'in-stamp-t' }, stamp).textContent = 'МИНСК';
  const pm = el('g', { transform: 'translate(244 74)', class: 'in-pm' }, front);
  el('circle', { r: 24 }, pm); el('circle', { r: 17, 'stroke-dasharray': '1 2' }, pm);
  el('text', { y: -7, 'text-anchor': 'middle', class: 'in-pm-t', 'letter-spacing': 1 }, pm).textContent = 'МИНСК';
  el('text', { y: 3, 'text-anchor': 'middle', class: 'in-pm-t in-pm-d' }, pm).textContent = '31·12·26';
  el('path', { d: 'M26 -10q10 -6 20 0t20 0t20 0M26 0q10 -6 20 0t20 0t20 0M26 10q10 -6 20 0t20 0t20 0' }, pm);
  // адрес
  el('text', { x: 28, y: 199, class: 'in-to' }, front).textContent = TEXT.to;
  el('text', { x: 29, y: 217, class: 'in-from' }, front).textContent = TEXT.from;
    // клапан (закрытый) поверх кармана
  const flapG = el('g', {}, front);
  el('path', { d: `M0 0 L${EW / 2} 132 L${EW} 0 Z`, class: 'in-flap' }, flapG);
  // пуговицы и намотка
  const btns = [B1, B2].map(([x, y]) => { const g = el('g', { class: 'in-btn' }, front); el('circle', { cx: x, cy: y, r: 10 }, g); el('circle', { cx: x - 2.6, cy: y, r: 1.3, class: 'in-hole' }, g); el('circle', { cx: x + 2.6, cy: y, r: 1.3, class: 'in-hole' }, g); return g; });
  const wound = el('path', { d: WOUND, class: 'in-wound' }, front);
  const WL = wound.getTotalLength();
  wound.style.strokeDasharray = `${WL} ${WL + 10}`;

  // ---------- нить: живая верёвка в экранных пикселях ----------
  const ropeSh = el('path', { class: 'in-rope-sh' }, svgRope);
  const ropeP = el('path', { class: 'in-rope-p' }, svgRope);
  const knot = el('circle', { r: 3.2, class: 'in-knot' }, svgRope);
  const ring = el('circle', { r: 10, class: 'in-ring' }, svgRope);
  ring.style.opacity = 0;

  // ---------- геометрия ----------
  let W = innerWidth, H = innerHeight, k = 1, E = { x: 0, y: 0 }, envDY = 0;
  const N = 28, P = [], O = [];
  let ropeLen = 120, unwound = 0, dragging = false, target = null, phase = 'idle', alive = true;
  const envToScreen = (x, y) => [E.x + x * k, E.y + envDY + y * k];
  function layout() {
    W = innerWidth; H = innerHeight;
    k = clamp((W - 44) / EW, .78, 1.2);
    const hb = head.getBoundingClientRect();
    E = { x: (W - EW * k) / 2, y: Math.max(hb.bottom + 44, H * 0.3) };
    [svgBack, svgFront].forEach((s) => { s.setAttribute('viewBox', `0 0 ${W} ${H}`); });
    svgRope.setAttribute('viewBox', `0 0 ${W} ${H}`);
    placeEnv();
    hint.style.top = `${Math.min(H - 110, E.y + EH * k + 150)}px`;
    // сетка атласа и рамка
    grat.setAttribute('viewBox', `0 0 ${W} ${H}`); grat.innerHTML = '';
    const g = el('g', { class: 'in-gr' }, grat), cx = W / 2, cy = E.y + EH * k / 2;
    [150, 250, 350, 470].forEach((r) => el('circle', { cx, cy, r }, g));
    el('line', { x1: cx, y1: 0, x2: cx, y2: H }, g); el('line', { x1: 0, y1: cy, x2: W, y2: cy }, g);
    el('rect', { x: 14, y: 14, width: W - 28, height: H - 28, class: 'in-neat' }, grat);
    el('rect', { x: 19, y: 19, width: W - 38, height: H - 38, class: 'in-neat in-neat--in' }, grat);
  }
  function placeEnv() {
    const t = `translate(${E.x.toFixed(2)} ${(E.y + envDY).toFixed(2)}) scale(${k.toFixed(4)})`;
    back.setAttribute('transform', t); front.setAttribute('transform', t);
  }
  // точка, где нить сходит с пуговиц
  const anchor = () => { const p = wound.getPointAtLength(Math.max(0, WL - unwound)); return envToScreen(p.x, p.y); };

  function initRope() {
    const [ax, ay] = anchor();
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const x = ax + Math.sin(t * 1.4) * 70 * t, y = ay + t * ropeLen * 0.9;
      P[i] = [x, y]; O[i] = [x, y];
    }
    for (let s = 0; s < 160; s++) step(16, true);
  }
  let tPrev = 0, hintT = 0, tug = 0;
  function step(dt, silent) {
    const seg = ropeLen / (N - 1), g = 0.32, time = performance.now();
    const [ax, ay] = anchor();
    for (let i = 1; i < N; i++) {
      const p = P[i], o = O[i];
      const vx = (p[0] - o[0]) * 0.975, vy = (p[1] - o[1]) * 0.975;
      O[i] = [p[0], p[1]];
      const wind = REDUCE ? 0 : Math.sin(time / 1300 + i * 0.35) * 0.035 * (i / N);
      p[0] += vx + wind; p[1] += vy + g;
    }
    // пока не тянут — время от времени ниточка сама подёргивается: подсказка
    if (!dragging && phase === 'idle' && tug > 0) { const q = P[N - 1]; q[1] += tug * 1.6; q[0] -= tug * 0.6; tug *= 0.86; if (tug < 0.05) tug = 0; }
    P[0] = [ax, ay];
    if (dragging && target) {
      const q = P[N - 1]; q[0] = lerp(q[0], target[0], 0.55); q[1] = lerp(q[1], target[1], 0.55);
      // нить кончилась — тянем дальше, и она сматывается с пуговиц
      const d = Math.hypot(q[0] - ax, q[1] - ay), excess = d - ropeLen * 0.96;
      if (excess > 0 && phase === 'idle') {
        const take = Math.min(excess, 18);
        unwound = Math.min(WL, unwound + take / k);
        ropeLen += take;
        wound.style.strokeDasharray = `${Math.max(0, WL - unwound)} ${WL + 10}`;
        if (unwound > WL * 0.62) finishUnwind();
      }
    }
    for (let it = 0; it < 14; it++) {
      P[0] = [ax, ay];
      for (let i = 0; i < N - 1; i++) {
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001, diff = (d - seg) / d;
        const pin0 = i === 0, pinN = dragging && i + 1 === N - 1;
        const wa = pin0 ? 0 : pinN ? 1 : 0.5, wb = pinN ? 0 : pin0 ? 1 : 0.5;
        a[0] += dx * diff * wa; a[1] += dy * diff * wa; b[0] -= dx * diff * wb; b[1] -= dy * diff * wb;
      }
      for (let i = 1; i < N; i++) { P[i][1] = Math.min(P[i][1], H - 6); }
    }
    if (!silent) drawRope();
  }
  function drawRope() {
    let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
    for (let i = 1; i < N - 1; i++) { const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2; d += `Q${P[i][0].toFixed(1)},${P[i][1].toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`; }
    d += `L${P[N - 1][0].toFixed(1)},${P[N - 1][1].toFixed(1)}`;
    ropeP.setAttribute('d', d); ropeSh.setAttribute('d', d);
    ropeP.style.strokeWidth = ropeSh.style.strokeWidth = (2.3 * k).toFixed(2);
    const e = P[N - 1]; knot.setAttribute('cx', e[0]); knot.setAttribute('cy', e[1]); ring.setAttribute('cx', e[0]); ring.setAttribute('cy', e[1]);
  }
  let raf = 0;
  function loop(t) {
    if (!alive) return;
    const dt = Math.min(32, t - (tPrev || t)); tPrev = t;
    if (!flying) step(dt);
    if (phase === 'idle' && !dragging && t > hintT) { hintT = t + 3600; pulseRing(); }
    raf = requestAnimationFrame(loop);
  }
  function pulseRing() {
    if (REDUCE) return;
    animate(ring, { r: [8 * k, 26 * k], opacity: [0.55, 0], duration: 1300, ease: 'outQuart' });
    animate(hint, { opacity: [1, 0.55, 1], duration: 1300, ease: 'inOutSine' });
  }

  // ---------- палец ----------
  const near = (x, y) => { const e = P[N - 1]; return Math.hypot(x - e[0], y - e[1]) < 46 || ropeHit(x, y); };
  const ropeHit = (x, y) => { for (let i = Math.floor(N / 2); i < N; i++) if (Math.hypot(x - P[i][0], y - P[i][1]) < 22) return true; return false; };
  root.addEventListener('pointerdown', (e) => {
    if (phase !== 'idle' || !near(e.clientX, e.clientY)) {
      // промахнулась мимо нитки — по бумаге у кончика расходится круг, подсказывая, за что тянуть (без дёрганья нити)
      if (phase === 'idle') { pulseRing(); hintT = performance.now() + 3600; }
      return;
    }
    dragging = true; target = [e.clientX, e.clientY];
    root.setPointerCapture(e.pointerId);
    animate(hint, { opacity: 0.35, duration: D(300) });
  });
  root.addEventListener('pointermove', (e) => { if (dragging) target = [e.clientX, e.clientY]; });
  const release = () => { if (!dragging) return; dragging = false; target = null; if (phase === 'idle') animate(hint, { opacity: 1, duration: D(500) }); };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);
  sr.addEventListener('click', () => { if (phase === 'idle') finishUnwind(); });

  // ---------- конверт открывается ----------
  let gateResolve;
  const done = new Promise((r) => { gateResolve = r; });
  async function finishUnwind() {
    if (phase !== 'idle') return;
    phase = 'opening'; dragging = false; target = null;
    animate(hint, { opacity: 0, translateY: 6, duration: D(400) });
    animate(head, { opacity: 0, translateY: -10, duration: D(600), ease: 'inQuad' });
    // остаток намотки сходит сам, пуговицы чуть вздрагивают
    const o = { u: unwound };
    await play(o, {
      u: WL, duration: D(700), ease: 'inOutSine',
      onUpdate: () => { const add = (o.u - unwound) * k; unwound = o.u; ropeLen += add; wound.style.strokeDasharray = `${Math.max(0, WL - unwound)} ${WL + 10}`; },
    });
    wound.style.opacity = 0;
    animate(btns, { scale: [1, 1.12, 1], duration: D(420), delay: stagger(D(80)), ease: 'outQuad' });
    btns.forEach((b) => { b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'center'; });
    // клапан откидывается назад
    const f = { s: 1 };
    await play(f, {
      s: -1, duration: D(900), ease: 'inOutCubic',
      onUpdate: () => {
        if (f.s > 0) { flapG.setAttribute('transform', `translate(0 0) scale(1 ${f.s.toFixed(3)})`); flapG.style.opacity = 1; flapBack.style.opacity = 0; btns[0].style.opacity = f.s; }
        else { flapG.style.opacity = 0; flapBack.style.opacity = 1; flapBack.setAttribute('transform', `scale(1 ${f.s.toFixed(3)})`); btns[0].style.opacity = 0; }
      },
    });
    await riseCard();
  }

  // карточка выезжает из конверта, конверт отъезжает вниз
  let cardFinal = null;
  function cardGeom() {
    const cw = Math.min(330, W - 60);
    card.style.width = `${cw}px`;
    const ch = card.offsetHeight;
    const top = Math.max(70, (H - (ch + EH * k * 0.62)) / 2);
    return { cw, ch, top, left: (W - cw) / 2 };
  }
  function placeCard(s, top, left) {
    card.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) scale(${s.toFixed(4)})`;
    // ниже кармана карточку не видно: она внутри конверта
    const envBottom = E.y + envDY + EH * k, bottom = top + card.offsetHeight * s;
    const cut = Math.max(0, (bottom - envBottom) / s);
    card.style.clipPath = `inset(0 0 ${cut.toFixed(1)}px 0)`;
  }
  async function riseCard() {
    cardFinal = cardGeom();
    const s0 = (EW - 30) * k / cardFinal.cw;
    const left0 = E.x + 15 * k, top0 = E.y + 10 * k;
    card.style.opacity = 1;
    placeCard(s0, top0, left0);
    const dyEnv = cardFinal.top + cardFinal.ch - 30 * k - E.y;   // клапан у нижнего края карточки
    const o = { t: 0 };
    await play(o, {
      t: 1, duration: D(1700), ease: 'inOutCubic',
      onUpdate: () => {
        const t = o.t, lift = clamp(t * 1.6, 0, 1), settle = clamp((t - 0.35) / 0.65, 0, 1);
        envDY = dyEnv * settle; placeEnv();
        const topOut = E.y + envDY - cardFinal.ch * s0 * 0.78;
        const top = lerp(top0 + envDY, topOut, lift * (1 - settle)) * (1 - settle) + lerp(topOut, cardFinal.top, settle) * settle;
        placeCard(lerp(s0, 1, settle), top, lerp(left0, cardFinal.left, settle));
      },
    });
    card.setAttribute('aria-hidden', 'false');
    placeCard(1, cardFinal.top, cardFinal.left);
    animate(card.querySelectorAll('.in-hi, .in-tx, .in-voice'), { opacity: [0, 1], translateY: [8, 0], duration: D(700), delay: stagger(D(160)), ease: 'outCubic' });
    go.style.top = `${E.y + envDY + EH * k * 0.58}px`;
    go.hidden = false;
    animate(go, { opacity: [0, 1], translateY: [10, 0], duration: D(700), delay: D(500), ease: 'outCubic' });
    phase = 'card';
  }

  // голосовое: появится само, когда рядом будут privet.ogg и words.js
  {
    const s = document.createElement('script');
    s.src = 'media/intro/words.js';
    s.onload = () => {
      const w = window.INTRO_WORDS;
      if (!w || !w.words || !window.StopKit) return;
      const v = window.StopKit.voice({ src: 'media/intro/privet', words: w.words, dur: w.dur, time: 'голосовое' });
      $('.in-voice').appendChild(v.el);
      introVoice = v;
      if (phase === 'card') { cardFinal = cardGeom(); placeCard(1, cardFinal.top, cardFinal.left); }
    };
    s.onerror = () => s.remove();
    document.head.appendChild(s);
  }
  let introVoice = null;

  // ---------- «В путь»: ниточка улетает и ложится в нить карты ----------
  let flying = false;
  go.addEventListener('click', async () => {
    if (phase !== 'card') return;
    phase = 'leaving';
    if (introVoice) introVoice.pause();
    animate(go, { opacity: 0, scale: .96, duration: D(300) });
    remember();
    // лист с письмом улетает вверх, а сверху по левому краю падает ниточка (stops/guide.js) и ведёт к «Начать путь»
    gateResolve();           // титул карты проявляется под улетающим листом
    if (window.GUIDE) window.GUIDE.adopt(knotPos);
    root.style.boxShadow = '0 30px 60px -24px rgba(30, 44, 64, .45)';
    await play(root, { translateY: [0, -H - 80], duration: D(1400), delay: D(150), ease: 'inOutCubic' });
    alive = false; cancelAnimationFrame(raf); root.remove();
  });
  // кончик нитки на экране (с учётом улетающего листа): отсюда общая игла (stops/thread.js) ведёт её дальше
  let lastKnot = null;
  function knotPos() {
    if (alive) { const r = knot.getBoundingClientRect(); if (r.width || r.height) lastKnot = [r.left + r.width / 2, r.top + r.height / 2]; }
    if (!lastKnot) return [innerWidth * 0.14, -80];
    return alive ? lastKnot.slice() : [lastKnot[0], -80];
  }
  window.INTRO = { knot: knotPos };
  const remember = () => { try { localStorage.setItem('liza.intro', '1'); } catch (e) { /* не страшно */ } };

  // ---------- старт ----------
  utils.set([head, hint, coords], { opacity: 0 });
  go.hidden = true;
  card.style.opacity = 0;
  layout(); initRope(); drawRope();
  addEventListener('resize', () => {
    if (!alive) return;
    layout();
    if (phase === 'card' || phase === 'leaving') { cardFinal = cardGeom(); envDY = cardFinal.top + cardFinal.ch - 30 * k - E.y; placeEnv(); placeCard(1, cardFinal.top, cardFinal.left); go.style.top = `${E.y + envDY + EH * k * 0.58}px`; }
  });

  const gate = window.LOCK_GATE || Promise.resolve();
  window.LOCK_GATE = gate.then(() => {
    // лист входа раскрылся: письмо уже лежит под ним
    animate(head, { opacity: [0, 1], translateY: [12, 0], duration: D(900), delay: D(300), ease: 'outCubic' });
    animate([hint, coords], { opacity: [0, 1], translateY: [8, 0], duration: D(700), delay: stagger(D(160), { start: D(1100) }), ease: 'outCubic' });
    hintT = performance.now() + 2200;
    return done;
  });
  raf = requestAnimationFrame(loop);
})();
