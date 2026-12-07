/* Вступление «Письмо из Минска»: после входа по слову и до титула карты.
   Игла с компаса (lock.js → INTRO.wrap) прилетает и обматывает конверт общей нитью (stops/thread.js) крест-накрест,
   через край листа, и в перекрестье завязывает бантик; кончик уходит в бумагу под конвертом.
   Один жест: Лиза тянет за кончик (тап или потянуть) — бантик развязывается одним движением за 1,2 с.
   Нить не дрожит: она лежит там, где прошла игла, и только скользит вдоль себя.
   Потом клапан открывается, выезжает карточка с приветствием
   и голосовым (media/intro/privet.ogg; включается в media/intro/words.js, пока там null — голосового нет, без 404).
   «В путь» — письмо уезжает в конверт, клапан закрывается, конверт уменьшается и становится маркой в углу титула.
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
    hint: 'Потяни за кончик, и&nbsp;бантик развяжется',
    hi: 'Привет, котёнок',
    body: 'Я сделал для тебя <span class="in-nb">кое-что</span>. Это наш с тобой год, от твоего города до моего.',
    go: 'В путь',
  };
  const EW = 342, EH = 232;                     // конверт в своих единицах
  const CX = 214, CY = 110;                     // перекрестье обвязки: правее и выше адреса, над маркой; адрес и марку нить не трогает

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
    <p class="in-hint" aria-hidden="true">${TEXT.hint}</p>
    <button class="in-sr" type="button">Открыть письмо</button>
    <button class="in-go" type="button">${TEXT.go}</button>
    <p class="in-coords" aria-hidden="true">53°54′ с. ш. 27°34′ в. д. &nbsp;→&nbsp; 56°19′ с. ш. 44°00′ в. д.</p>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const head = $('.in-head'), hint = $('.in-hint'), coords = $('.in-coords'), card = $('.in-card'), go = $('.in-go'), sr = $('.in-sr');
  const svgBack = $('.in-back'), svgFront = $('.in-front'), grat = $('.in-grat');
  // карточка ниже кармана не видна: её обрезает рамка, которая едет вместе с конвертом (transform),
  // а не clip-path, меняющийся в каждом кадре (он заставлял заново рисовать карточку с тенями на каждом кадре)
  const cardClip = document.createElement('div');
  cardClip.className = 'in-cardclip';
  card.before(cardClip); cardClip.appendChild(card);

  // бумажное зерно
  {
    const c = document.createElement('canvas'); c.width = c.height = 220;
    const x = c.getContext('2d'), img = x.createImageData(220, 220);
    for (let i = 0; i < img.data.length; i += 4) { const v = 200 + Math.random() * 55; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 4; img.data[i + 3] = 26; }
    x.putImageData(img, 0, 0);
    root.querySelectorAll('.in-grain').forEach((g) => { g.style.backgroundImage = `url(${c.toDataURL()})`; });
    window.__inGrain = c.toDataURL();
  }

  // ---------- конверт: задняя стенка, лицевой карман, клапан ----------
  const back = el('g', {}, svgBack);
  const defs = el('defs', {}, svgBack);
  // мягкая тень конверта: плотная у края и широкая рассеянная
  const sh = el('filter', { id: 'inShadow', x: '-25%', y: '-25%', width: '150%', height: '180%' }, defs);
  el('feDropShadow', { dx: 0, dy: 2, stdDeviation: 1.6, 'flood-color': '#1E2C40', 'flood-opacity': .16, result: 'a' }, sh);
  el('feDropShadow', { dx: 0, dy: 16, stdDeviation: 14, 'flood-color': '#1E2C40', 'flood-opacity': .2 }, sh);
  el('rect', { width: EW, height: EH, rx: 2.5, class: 'in-env-back', filter: 'url(#inShadow)' }, back);
  el('path', { d: `M0 0 L${EW} 0 L${EW / 2} 132 Z`, class: 'in-env-inside' }, back);
  // клапаны — на своих слоях: при открывании двигается только слой (transform), конверт с тенями не перерисовывается в каждом кадре
  const svgFlapIn = el('svg', { class: 'in-flapin', 'aria-hidden': 'true' });
  svgBack.after(svgFlapIn);
  svgFlapIn.style.opacity = 0;
  const flapInG = el('g', {}, svgFlapIn);
  const flapBack = el('path', { d: `M0 0 L${EW / 2} 132 L${EW} 0`, class: 'in-flap in-flap--in' }, flapInG);   // открытый клапан (изнанка)

  const front = el('g', {}, svgFront);
  const fdefs = el('defs', {}, svgFront);
  // бумажное волокно конверта (тот же шум, что у листа, но крупнее и теплее)
  const grainPat = el('pattern', { id: 'inPaper', width: 120, height: 120, patternUnits: 'userSpaceOnUse' }, fdefs);
  const grainImg = el('image', { width: 120, height: 120, preserveAspectRatio: 'none' }, grainPat);
  const fsh = el('filter', { id: 'inFlapSh', x: '-10%', y: '-10%', width: '120%', height: '140%' }, fdefs);
  el('feDropShadow', { dx: 0, dy: 1.6, stdDeviation: 1.8, 'flood-color': '#3A2E1E', 'flood-opacity': .2 }, fsh);
  const pocket = `M0 0 L${EW / 2} 132 L${EW} 0 L${EW} ${EH} L0 ${EH} Z`;
  el('path', { d: pocket, class: 'in-env-front' }, front);
  // боковые клапаны и нижний — чуть разные по тону, как склеенная бумага
  el('path', { d: `M0 0 L150 146 L0 ${EH} Z`, class: 'in-env-side' }, front);
  el('path', { d: `M${EW} 0 L192 146 L${EW} ${EH} Z`, class: 'in-env-side in-env-side--r' }, front);
  el('path', { d: `M0 ${EH} L150 146 Q171 136 192 146 L${EW} ${EH} Z`, class: 'in-env-bottom', filter: 'url(#inFlapSh)' }, front);
  el('path', { d: pocket, class: 'in-env-paper', fill: 'url(#inPaper)' }, front);
  el('path', { d: pocket, class: 'in-env-edge' }, front);
  // адрес: три строки, как на настоящем конверте, левее нити
  el('text', { x: 26, y: 180, class: 'in-to' }, front).textContent = TEXT.to;
  const fromT = el('text', { x: 27, y: 200, class: 'in-from' }, front);
  TEXT.from.split(', ').forEach((line, i, a) => {
    const t = el('tspan', { x: 27, dy: i ? 15 : 0 }, fromT);
    t.textContent = line + (i < a.length - 1 ? ',' : '');
  });
  // марка-снежинка внизу справа, целиком на кармане; штемпель гасит её угол
  const stamp = el('g', { transform: 'translate(272 148)', class: 'in-stamp-g' }, front);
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
  el('circle', { cx: 50, cy: 50, r: 5, fill: '#FBF8F1', stroke: '#1E2C40', 'stroke-width': 2.5 }, rose);
  el('text', { x: 29, y: 56, 'text-anchor': 'middle', class: 'in-stamp-t' }, stamp).textContent = 'МИНСК';
  const pm = el('g', { transform: 'translate(276 180) rotate(-8)', class: 'in-pm' }, front);
  el('circle', { r: 23 }, pm); el('circle', { r: 16.5, 'stroke-dasharray': '1 2' }, pm);
  el('text', { y: -6, 'text-anchor': 'middle', class: 'in-pm-t', 'letter-spacing': 1 }, pm).textContent = 'МИНСК';
  el('text', { y: 4, 'text-anchor': 'middle', class: 'in-pm-t in-pm-d' }, pm).textContent = '31·12·26';
  el('path', { d: 'M25 -9q8 -5 16 0t16 0M25 0q8 -5 16 0t16 0M25 9q8 -5 16 0t16 0' }, pm);
  // клапан (закрытый) поверх кармана, с тенью на карман
  const svgFlap = el('svg', { class: 'in-flap-l', 'aria-hidden': 'true' });
  svgFront.after(svgFlap);
  const flapTopG = el('g', {}, svgFlap);
  const flapG = el('g', {}, flapTopG);
  el('path', { d: `M0 0 L${EW / 2} 132 L${EW} 0 Z`, class: 'in-flap', filter: 'url(#inFlapSh)' }, flapG);
  el('path', { d: `M0 0 L${EW / 2} 132 L${EW} 0 Z`, class: 'in-env-paper', fill: 'url(#inPaper)' }, flapG);
  // нить перегибается через край конверта и уходит за него: короткий загиб и вмятина на кромке
  const edgeG = el('g', { class: 'in-edges' }, flapTopG);   // метки на кромке лежат и на клапане — тот же слой
  const edgeMark = (x, y, nx, ny) => {
    const g = el('g', { opacity: 0 }, edgeG);
    el('ellipse', { cx: x + nx * 1.2, cy: y + ny * 1.2, rx: ny ? 3.4 : 1.3, ry: nx ? 3.4 : 1.3, class: 'in-edge-dent' }, g);
    el('path', { d: `M${x - nx * 1.5} ${y - ny * 1.5} Q${x + nx * 2.6} ${y + ny * 2.6} ${x + nx * 1.4 + ny * 1.8} ${y + ny * 1.4 + nx * 1.8}`, class: 'in-edge-turn' }, g);
    return g;
  };
  const EDGE = { top: edgeMark(CX, 0, 0, -1), bot: edgeMark(CX, EH, 0, 1), left: edgeMark(0, CY, -1, 0), right: edgeMark(EW, CY, 1, 0) };
  grainImg.setAttribute('href', window.__inGrain); delete window.__inGrain;
  const edge = (n, on, ms = 260) => animate(EDGE[n], { opacity: on ? 1 : 0, duration: D(ms), ease: 'outQuad' });

  // ---------- геометрия ----------
  let W = innerWidth, H = innerHeight, k = 1, E = { x: 0, y: 0 }, envDY = 0;
  let phase = 'wait', alive = true;
  const envToScreen = (x, y) => [E.x + x * k, E.y + envDY + y * k];
  function layout() {
    W = innerWidth; H = innerHeight;
    k = clamp((W - 48) / EW, .74, 1.15);
    const hb = head.getBoundingClientRect();
    // конверт — по центру экрана; под ним кончик нити и подпись, сверху заголовок
    E = { x: (W - EW * k) / 2, y: clamp((H - EH * k) / 2, hb.bottom + 28, Math.max(hb.bottom + 28, H - EH * k - 200)) };
    [svgBack, svgFront, svgFlapIn, svgFlap].forEach((s) => { s.setAttribute('viewBox', `0 0 ${W} ${H}`); });
    cardClip.style.height = `${H * 4}px`;
    envKey = '';
    placeEnv();
    hint.style.top = `${Math.min(H - 118, E.y + EH * k + 84)}px`;
    // сетка атласа и рамка
    grat.setAttribute('viewBox', `0 0 ${W} ${H}`); grat.innerHTML = '';
    const g = el('g', { class: 'in-gr' }, grat), cx = W / 2, cy = E.y + EH * k / 2;
    [150, 250, 350, 470].forEach((r) => el('circle', { cx, cy, r }, g));
    el('line', { x1: cx, y1: 0, x2: cx, y2: H }, g); el('line', { x1: 0, y1: cy, x2: W, y2: cy }, g);
    el('rect', { x: 14, y: 14, width: W - 28, height: H - 28, class: 'in-neat' }, grat);
    el('rect', { x: 19, y: 19, width: W - 38, height: H - 38, class: 'in-neat in-neat--in' }, grat);
  }
  // конверт стоит на месте в своих слоях; сдвиг вниз (envDY) и откидывание клапана — transform самих слоёв
  let envKey = '', flapS = 1, flapInS = 0;
  function placeEnv() {
    const t = `translate(${E.x.toFixed(2)} ${E.y.toFixed(2)}) scale(${k.toFixed(4)})`;
    if (t !== envKey) {
      envKey = t;
      [back, front, flapInG, flapTopG].forEach((g) => g.setAttribute('transform', t));
      [svgFlapIn, svgFlap].forEach((s) => { s.style.transformOrigin = `0 ${E.y.toFixed(2)}px`; });
    }
    const dy = `translateY(${envDY.toFixed(2)}px)`;
    svgBack.style.transform = svgFront.style.transform = dy;
    svgFlap.style.transform = `${dy} scaleY(${flapS.toFixed(4)})`;
    svgFlapIn.style.transform = `${dy} scaleY(${flapInS.toFixed(4)})`;
  }
  const S = (x, y) => envToScreen(x, y);
  const T = () => window.THREAD;

  // ---------- 1. игла обматывает конверт ----------
  let claimed = false, hole = null, steps = [], stepAt = 0;
  async function wrap() {
    claimed = true;
    const th = T();
    if (!th) { ready(); return; }
    const nl = th.NL, top = S(CX, 0), bot = S(CX, EH), C = S(CX, CY);
    th.tipKnot(false);
    // по правому полю вверх и по просвету между заголовком и конвертом к верхнему краю, перегиб через край —
    // и вниз по лицу конверта. Заголовок «Тебе письмо» нить не перечёркивает.
    const f = th.tip;
    const hb = head.getBoundingClientRect(), gapY = Math.min(top[1] - 10, Math.max(hb.bottom + 10, (hb.bottom + top[1]) / 2));
    const mx = Math.max(f[0] + 18, Math.min(W - 18, E.x + EW * k + 22));
    const a1 = [[mx, Math.max(gapY + 34, f[1] - 26)], [mx - 4, gapY + 12], [mx - 30, gapY], [top[0] + 34, gapY], [top[0] + 3, top[1] - 12], [top[0], top[1] + nl]];
    await th.moveAlong(a1, { dur: 1700, ease: 'inSine' });
    th.split();
    edge('top', true);
    const drop = th.dropFirst({ dur: 1500 });          // кусок с компаса втягивается следом, через край
    const l2 = bot[1] - top[1] - nl, v = (Math.PI / 2) * pathLen([f, ...a1]) / 1700;
    await th.moveAlong([[bot[0], bot[1]]], { dur: clamp(l2 / v * 1.0, 500, 1100), ease: 'outSine' });
    await th.dive({ dur: 280, ring: false });
    edge('bot', true);
    // из-за левого края — поперёк, над адресом, и за правый край
    edge('left', true);
    await th.emerge(S(0, CY), [1, 0], { ring: false, dur: 320 });
    await th.moveAlong([S(CX - 60, CY + 1), S(EW, CY)], { dur: 1150, ease: 'inOutSine' });
    await th.dive({ dur: 280, ring: false });
    edge('right', true);
    // из-под перекрестья — бантик: две петли восьмёркой (левая чуть меньше), кончик свисает вниз
    const A1 = 44, A2 = 38, B = 25, L = 17;
    const bow = (u) => {                              // u: 2π → 0; петли приподняты, как у настоящего банта
      const A = u > Math.PI ? A2 : A1, sn = Math.sin(u), cs = Math.cos(u);
      return [A * sn, -B * sn * cs - L * sn * sn];
    };
    const d0 = [-A2, B], dl = Math.hypot(d0[0], d0[1]);
    await th.emerge(C, [d0[0] / dl, d0[1] / dl], { ring: false, dur: 340 });
    showHint(1400);                                     // подпись появляется, пока бантик ещё вяжется
    const loop = [], n = 44;
    for (let i = 1; i <= n; i++) { const q = bow(Math.PI * 2 * (1 - i / n)); loop.push(S(CX + q[0], CY + q[1])); }
    // кончик: вниз, левее вертикали и правее адреса, за нижний край и в бумагу под конвертом
    hole = [E.x + (CX - 30) * k, E.y + EH * k + 46];
    await th.moveAlong([...loop, S(CX - 14, CY + 22), S(CX - 24, EH - 14), S(CX - 28, EH + 18), hole], { dur: 3000, ease: 'inOutSine', trace: true });
    await th.dive({ dur: 420 });
    await drop;
    ready();
  }
  const pathLen = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

  // нить легла: подпись и приглашение
  let inviteT = 0, hintShown = false;
  function showHint(delay) {
    if (hintShown) return; hintShown = true;
    animate([hint, coords], { opacity: [0, 1], translateY: [8, 0], duration: D(900), delay: stagger(D(180), { start: D(delay) }), ease: 'outCubic' });
  }
  function ready() {
    phase = 'idle';
    const th = T();
    if (th && hole) {
      const L = th.lengths(); let acc = 0;
      steps = L.map((l) => (acc += l));               // вертикальная, горизонтальная, клубок
    }
    showHint(0);
    invite(2600);
  }
  function invite(ms) {
    clearTimeout(inviteT);
    if (REDUCE) return;
    inviteT = setTimeout(() => {
      if (phase !== 'idle' || !alive) return;
      if (T() && hole) T().pulse(hole, 0.55);           // кончик зовёт: за него и тянуть
      animate(hint, { opacity: [1, 0.55, 1], duration: 1300, ease: 'inOutSine' });
      invite(3600);
    }, ms);
  }

  // ---------- 2. один жест: Лиза тянет за кончик — бантик развязывается одним движением ----------
  const STUB = 38;                                     // кончик нити, который остаётся лежать у прокола
  // кончик лежит на листе под конвертом (конверт потом наезжает на него)
  const stubHost = document.createElement('div');
  stubHost.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  root.insertBefore(stubHost, svgBack);
  async function untie() {
    if (phase !== 'idle') return;
    phase = 'untie'; clearTimeout(inviteT);
    animate(hint, { opacity: 0, translateY: 6, duration: D(400) });
    const th = T();
    if (th && steps.length) {
      if (window.StopKit && window.StopKit.haptic) window.StopKit.haptic();
      th.pulse(hole, 0.5);
      const dur = 1200, total = steps[steps.length - 1], f1 = steps[0] / total, f2 = (steps[1] || total) / total;
      // нить уходит с кромок по очереди: сначала вертикальная обвязка, потом горизонтальная
      const at = (f) => D(dur * (0.18 + 0.82 * f));
      edge('top', false, 200); setTimeout(() => edge('bot', false, 220), at(f1 * 0.8));
      setTimeout(() => edge('left', false, 200), at(f1)); setTimeout(() => edge('right', false, 220), at(f2 * 0.9));
      await th.pullTo(Math.max(0, total - STUB), { dur: D(dur), ease: 'inOutSine' });
      th.commit(stubHost); th.clear();
      // 07.12: кончик у прокола не остаётся висеть по центру — тихо тает
      animate(stubHost, { opacity: [1, 0], duration: D(700), delay: D(150), ease: 'inQuad' });
    }
    lastKnot = hole ? hole.slice() : null;
    phase = 'idle'; finishUnwind();
  }
  root.addEventListener('pointerdown', (e) => { if (phase === 'idle') { e.preventDefault(); untie(); } });
  sr.addEventListener('click', () => untie());

  // ---------- конверт открывается ----------
  let gateResolve;
  const done = new Promise((r) => { gateResolve = r; });
  async function finishUnwind() {
    if (phase !== 'idle') return;
    phase = 'opening'; clearTimeout(inviteT);
    animate(hint, { opacity: 0, translateY: 6, duration: D(400) });
    animate(head, { opacity: 0, translateY: -10, duration: D(600), ease: 'inQuad' });
    root.classList.add('is-moving');
    await wait(D(120));
    // клапан откидывается назад
    const f = { s: 1 };
    await play(f, {
      s: -1, duration: D(760), ease: 'inOutSine',
      onUpdate: () => {
        if (f.s > 0) { flapS = f.s; flapInS = 0; svgFlap.style.opacity = 1; svgFlapIn.style.opacity = 0; }
        else { flapS = 0; flapInS = f.s; svgFlap.style.opacity = 0; svgFlapIn.style.opacity = 1; }
        placeEnv();
      },
    });
    await riseCard();
    root.classList.remove('is-moving');
  }

  // карточка выезжает из конверта, конверт отъезжает вниз.
  // Низ карточки остаётся в кармане, ниже вершины V: внутренность конверта не видна, карточка «торчит» из него.
  // Текст стоит выше линии кармана; «В путь» — под конвертом, отдельно от адреса; к кнопке тянется ниточка.
  const TUCK = 150;                               // глубина карточки в кармане (единицы конверта; вершина V = 132)
  const TXT_FLOOR = 12;                           // текст кончается выше этой линии конверта (ниже — V-линия и марка)
  const GO_GAP = 26;                              // от нижнего края конверта до кнопки
  let cardFinal = null;
  const hiEl = card.querySelector('.in-hi');
  function cardGeom() {
    const cw = Math.min(330, W - 60, EW * k - 28);   // уже конверта: боками в кармане
    card.style.width = `${cw}px`;
    hiEl.style.fontSize = `${clamp((cw - 56) / 7.6, 24, 36).toFixed(1)}px`;   // «Привет, котёнок» в одну строку
    card.style.paddingBottom = `${Math.round(28 + (TUCK - TXT_FLOOR) * k)}px`;
    const ch = card.offsetHeight, gh = go.offsetHeight || 47;
    const total = (ch - TUCK * k) + EH * k + GO_GAP + gh;    // видимая часть карточки + конверт + кнопка
    const top = Math.max(36, (H - total) / 2 - 10);
    return { cw, ch, top, left: (W - cw) / 2 };
  }
  function placeCard(s, top, left) {
    // ниже кармана карточку не видно: она внутри конверта. Нижний край рамки — нижний край конверта
    const off = E.y + envDY + EH * k - H * 4;
    cardClip.style.transform = `translateY(${off.toFixed(1)}px)`;
    card.style.transform = `translate(${left.toFixed(1)}px, ${(top - off).toFixed(1)}px) scale(${s.toFixed(4)})`;
  }
  async function riseCard() {
    cardFinal = cardGeom();
    const s0 = (EW - 30) * k / cardFinal.cw;
    const left0 = E.x + 15 * k, top0 = E.y + 10 * k;
    card.style.opacity = 1;
    placeCard(s0, top0, left0);
    const dyEnv = cardFinal.top + cardFinal.ch - TUCK * k - E.y;   // низ карточки уходит в карман
    const o = { t: 0 };
    await play(o, {
      t: 1, duration: D(1350), ease: 'inOutSine',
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
    // текст выезжает вместе с карточкой; второй раз его не проявляем (раньше он гас и мигал, карточка подпрыгивала)
    placeGo();
    go.hidden = false;
    animate(go, { opacity: [0, 1], translateY: [10, 0], duration: D(700), delay: D(500), ease: 'outCubic' });
    phase = 'card';
    await wait(D(700));
    drawTail(true);
  }
  function placeGo() {
    const t = E.y + envDY + EH * k + GO_GAP;
    go.style.top = `${t}px`;
    // на низком экране кнопка не должна наезжать на координаты: тогда они тихо гаснут
    const clash = t + (go.offsetHeight || 47) > coords.getBoundingClientRect().top - 10;
    animate(coords, { opacity: clash ? 0 : 1, duration: D(400) });
  }
  // всё на место без анимации (поворот экрана, появилось голосовое)
  function settleCard() {
    cardFinal = cardGeom();
    envDY = cardFinal.top + cardFinal.ch - TUCK * k - E.y; placeEnv();
    placeCard(1, cardFinal.top, cardFinal.left);
    placeGo();
    drawTail(false);
  }

  // ниточка: строчка по полю карточки уходит в карман, выходит из-под нижнего края конверта и ныряет под «В путь»
  const tailSvg = el('svg', { class: 'in-tail th-paper', 'aria-hidden': 'true' });
  root.insertBefore(tailSvg, hint);
  const tailMask = el('mask', { id: 'inTailMask', maskUnits: 'userSpaceOnUse' }, el('defs', {}, tailSvg));
  const tailM = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 10, 'stroke-linecap': 'round' }, tailMask);
  const tailG = el('g', { class: 'th-rope', mask: 'url(#inTailMask)' }, tailSvg);
  const tailParts = ['sh', 'base', 'ply', 'hi'].map((c) => el('path', { class: 'th-rope__' + c }, tailG));
  let tailOn = false;
  function drawTail(animated) {
    if (!cardFinal || go.hidden) return;
    tailSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const eb = E.y + envDY + EH * k;
    const sx = cardFinal.left + 22.3, sy = eb - 2;                  // под строчкой карточки
    const bx = W / 2 - 64, by = eb + GO_GAP + (go.offsetHeight || 47) / 2;
    const ex = bx + 18;                                           // кончик прячется под кнопку
    const f = (v) => v.toFixed(1);
    const d = `M${f(sx)} ${f(sy)} C${f(sx)} ${f(by - 4)} ${f(bx - 30)} ${f(by + 2)} ${f(ex)} ${f(by)}`;
    tailParts.forEach((p) => p.setAttribute('d', d)); tailM.setAttribute('d', d);
    tailMask.setAttribute('x', 0); tailMask.setAttribute('y', 0); tailMask.setAttribute('width', W); tailMask.setAttribute('height', H);
    lastKnot = [bx, by];
    // ниточка «выползает» из-под конверта к кнопке: маска прорисовывается вдоль пути
    if (!animated || REDUCE || tailOn) { tailM.style.strokeDasharray = ''; tailM.style.strokeDashoffset = ''; tailOn = true; return; }
    tailOn = true;
    const len = tailM.getTotalLength() + 12, o = { v: len };
    tailM.style.strokeDasharray = `${len} ${len}`; tailM.style.strokeDashoffset = len;
    animate(o, { v: 0, duration: 1100, ease: 'inOutSine', onUpdate: () => { tailM.style.strokeDashoffset = o.v; } });
  }

  // голосовое «Привет, котёнок»: media/intro/words.js лежит всегда (без 404); пока в нём INTRO_WORDS = null — голосового нет.
  // Когда Владислав запишет privet.ogg (+ privet.mp3 для iPhone) и в words.js появятся слова — карточка покажет плеер.
  {
    const s = document.createElement('script');
    s.src = 'media/intro/words.js';
    s.onload = () => {
      const w = window.INTRO_WORDS;
      if (!w || !w.words || !window.StopKit) return;
      const v = window.StopKit.voice({ src: 'media/intro/privet', words: w.words, dur: w.dur, time: 'голосовое' });
      $('.in-voice').appendChild(v.el);
      introVoice = v;
      if (phase === 'card') settleCard();
    };
    s.onerror = () => s.remove();
    document.head.appendChild(s);
  }
  let introVoice = null;

  // ---------- «В путь»: письмо уезжает в конверт, конверт становится маркой в углу титула ----------
  // Matched cut без наплыва: лист атласа под письмом тот же, что у титула; уходят только сетка и рамка,
  // а сам конверт уменьшается и ложится маркой в левый верхний угол листа карты.
  const STAMP_W = 46, STAMP_H = 56;
  function stampSpot() {
    const safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0;
    return { x: 30 + STAMP_W / 2, y: safe + 30 + STAMP_H / 2 };      // левый верхний угол: справа кнопка музыки
  }
  function makeStamp() {
    const n = document.createElement('div');
    n.className = 'atlas-stamp'; n.setAttribute('aria-hidden', 'true');
    let perf = '';
    for (let i = 0; i < 10; i++) perf += `<circle cx="${((i + .5) * 5.8).toFixed(1)}" cy="0" r="2.1"/><circle cx="${((i + .5) * 5.8).toFixed(1)}" cy="70" r="2.1"/>`;
    for (let j = 0; j < 12; j++) perf += `<circle cx="0" cy="${((j + .5) * 70 / 12).toFixed(1)}" r="2.1"/><circle cx="58" cy="${((j + .5) * 70 / 12).toFixed(1)}" r="2.1"/>`;
    let rose = '';
    for (let k = 0; k < 6; k++) rose += `<g transform="rotate(${k * 60} 50 50)"><path d="M50 50L44.5 38L50 10L55.5 38Z" fill="${k ? '#1E2C40' : '#B0213A'}"/><path d="M50 10L55.5 38L50 50Z" fill="#000" opacity=".18"/></g>`;
    n.innerHTML = `<svg viewBox="-3 -3 64 76"><rect width="58" height="70" class="in-stamp"/><g class="in-perf">${perf}</g>
      <rect x="6" y="6" width="46" height="58" class="in-stamp-in"/><g transform="translate(11 9) scale(.36)">${rose}<circle cx="50" cy="50" r="5" fill="#FBF8F1" stroke="#1E2C40" stroke-width="2.5"/></g>
      <text x="29" y="56" text-anchor="middle" class="in-stamp-t">МИНСК</text>
      <g class="in-pm" transform="translate(6 62) rotate(-8)"><circle r="17"/><circle r="12" stroke-dasharray="1 2"/><text y="2" text-anchor="middle" class="in-pm-t in-pm-d">31·12·26</text></g></svg>`;
    return n;
  }
  go.addEventListener('click', async () => {
    if (phase !== 'card') return;
    phase = 'leaving';
    if (introVoice) introVoice.pause();
    animate(go, { opacity: 0, scale: .96, duration: D(300) });
    remember();
    gateResolve();
    if (window.GUIDE) window.GUIDE.adopt(knotPos);
    root.classList.add('is-moving');
    animate([head, hint, coords, tailSvg, stubHost, ...root.querySelectorAll(':scope > svg.th-paper')], { opacity: 0, duration: D(450), ease: 'inQuad' });
    // 1) письмо уезжает обратно в карман
    if (cardFinal) {
      const top0 = cardFinal.top, dy = E.y + envDY + 136 * k - top0, o = { t: 0 };
      await play(o, { t: 1, duration: D(700), ease: 'inOutCubic', onUpdate: () => placeCard(1, top0 + o.t * dy, cardFinal.left) });
    }
    card.style.opacity = 0;
    // 2) клапан закрывается
    const f = { s: -1 };
    await play(f, {
      s: 1, duration: D(560), ease: 'inOutSine',
      onUpdate: () => {
        if (f.s > 0) { flapS = f.s; flapInS = 0; svgFlap.style.opacity = 1; svgFlapIn.style.opacity = 0; }
        else { flapS = 0; flapInS = f.s; svgFlap.style.opacity = 0; svgFlapIn.style.opacity = 1; }
        placeEnv();
      },
    });
    // 3) лист письма становится листом атласа (тот же цвет бумаги), конверт летит в угол и уменьшается до марки
    const wrapEl = document.createElement('div');
    wrapEl.className = 'in-envwrap';
    svgBack.before(wrapEl);
    [svgBack, svgFlapIn, cardClip, svgFront, svgFlap].forEach((n) => wrapEl.appendChild(n));
    const cx = E.x + EW * k / 2, cy = E.y + envDY + EH * k / 2, spot = stampSpot();
    wrapEl.style.transformOrigin = `${cx.toFixed(1)}px ${cy.toFixed(1)}px`;
    const sc = (STAMP_W + 18) / (EW * k);
    animate([grat, ...root.querySelectorAll(':scope > .in-grain')], { opacity: 0, duration: D(900), ease: 'inOutSine' });
    animate(root, { backgroundColor: ['rgba(238,242,241,1)', 'rgba(238,242,241,0)'], duration: D(900), delay: D(150), ease: 'inOutSine' });
    await play(wrapEl, { translateX: spot.x - cx, translateY: spot.y - cy, scale: sc, rotate: 5, duration: D(1150), ease: 'inOutCubic' });
    // 4) на месте конверта — марка: она остаётся на титуле
    const stamp = makeStamp();
    stamp.style.left = `${(spot.x - STAMP_W / 2).toFixed(1)}px`; stamp.style.top = `${(spot.y - STAMP_H / 2).toFixed(1)}px`;
    stamp.style.width = `${STAMP_W}px`; stamp.style.height = `${STAMP_H}px`;
    (document.getElementById('app') || document.body).appendChild(stamp);
    animate(stamp, { opacity: [0, 1], scale: [1.18, 1], rotate: [5, 4], duration: D(420), ease: 'outCubic' });
    await play(wrapEl, { opacity: 0, duration: D(320), ease: 'inQuad' });
    alive = false; root.remove();
  });
  // кончик нитки на экране (с учётом улетающего листа): отсюда общая игла (stops/thread.js) ведёт её дальше
  let lastKnot = null;
  function knotPos() {
    if (!lastKnot) return [innerWidth * 0.14, -80];
    return alive ? lastKnot.slice() : [lastKnot[0], -80];
  }
  window.INTRO = { knot: knotPos, wrap, claim: () => { claimed = true; } };
  const remember = () => { try { localStorage.setItem('liza.intro', '1'); } catch (e) { /* не страшно */ } };

  // ---------- старт ----------
  utils.set([head, hint, coords], { opacity: 0 });
  go.hidden = true;
  card.style.opacity = 0;
  layout();
  addEventListener('resize', () => {
    if (!alive) return;
    layout();
    if (phase === 'card' || phase === 'leaving') settleCard();
  });

  const gate = window.LOCK_GATE || Promise.resolve();
  window.LOCK_GATE = gate.then(() => {
    // лист входа раскрылся: письмо уже лежит под ним
    animate(head, { opacity: [0, 1], translateY: [12, 0], duration: D(900), delay: D(300), ease: 'outCubic' });
    // без входа (?intro): игла прилетает из-за правого края сама
    setTimeout(() => {
      if (claimed) return;
      const th = T();
      if (th) { th.setTheme(''); th.placeAt([W + 60, E.y - 150], [-0.75, 0.66]); th.newRun(); }
      wrap();
    }, D(700));
    return done;
  });
})();
