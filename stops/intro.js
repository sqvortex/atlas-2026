/* Вступление «Письмо из Минска»: после входа по слову и до титула карты.
   Игла с компаса (lock.js → INTRO.wrap) прилетает и обматывает конверт общей нитью (stops/thread.js) крест-накрест,
   через край листа, и в перекрестье запутывается клубком; иглу уводит в бумагу под конвертом.
   Лиза тапает (или тянет) — нить по шагам протягивается в прокол: вертикальная обвязка, горизонтальная, клубок.
   Нить не дрожит: она лежит там, где прошла игла, и только скользит вдоль себя.
   Потом клапан открывается, выезжает карточка с приветствием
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
    hint: 'Ниточка запуталась. Поможешь ей&nbsp;выбраться?',
    hi: 'Привет, котёнок',
    body: 'Я сделал для тебя кое-что. Это наш с тобой год, от твоего города до моего.',
    go: 'В путь',
  };
  const EW = 342, EH = 232;                     // конверт в своих единицах
  const CX = 228, CY = 140;                     // перекрестье обвязки: правее и выше адреса, адрес нить не трогает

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

  // ---------- геометрия ----------
  let W = innerWidth, H = innerHeight, k = 1, E = { x: 0, y: 0 }, envDY = 0;
  let phase = 'wait', alive = true;
  const envToScreen = (x, y) => [E.x + x * k, E.y + envDY + y * k];
  function layout() {
    W = innerWidth; H = innerHeight;
    k = clamp((W - 44) / EW, .78, 1.2);
    const hb = head.getBoundingClientRect();
    E = { x: (W - EW * k) / 2, y: Math.max(hb.bottom + 44, H * 0.3) };
    [svgBack, svgFront].forEach((s) => { s.setAttribute('viewBox', `0 0 ${W} ${H}`); });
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
  function placeEnv() {
    const t = `translate(${E.x.toFixed(2)} ${(E.y + envDY).toFixed(2)}) scale(${k.toFixed(4)})`;
    back.setAttribute('transform', t); front.setAttribute('transform', t);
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
    th.tipKnot(true);
    // дугой сверху к верхнему краю, перегиб через край — и вниз по лицу конверта
    const f = th.tip;
    const a1 = [[Math.min(W - 24, Math.max(f[0], top[0]) + 56), Math.min(f[1], top[1]) - 70], [top[0] + 20, top[1] - 58], [top[0], top[1] - 14], [top[0], top[1] + nl]];
    await th.moveAlong(a1, { dur: 1700, ease: 'inSine' });
    th.split();
    const drop = th.dropFirst({ dur: 1500 });          // кусок с компаса втягивается следом, через край
    const l2 = bot[1] - top[1] - nl, v = (Math.PI / 2) * pathLen([f, ...a1]) / 1700;
    await th.moveAlong([[bot[0], bot[1]]], { dur: clamp(l2 / v * 1.0, 500, 1100), ease: 'outSine' });
    await th.dive({ dur: 280, ring: false });
    // из-за левого края — поперёк, над адресом, и за правый край
    await th.emerge(S(0, CY), [1, 0], { ring: false, dur: 320 });
    await th.moveAlong([S(CX - 60, CY + 1), S(EW, CY)], { dur: 1150, ease: 'inOutSine' });
    await th.dive({ dur: 280, ring: false });
    // из-под перекрестья — клубок неровных петель, потом свободный конец уходит вниз и в бумагу
    const u0 = [0.62, -0.78], th0 = Math.atan2(u0[1], u0[0]);
    await th.emerge(C, u0, { ring: false, dur: 340 });
    // петли разного размера со смещёнными центрами: два с лишним витка, конец выходит справа вниз
    const loop = [], n = 20, stp = (-th0 + 4 * Math.PI) / n, C0 = S(CX + 4, CY - 8);
    for (let i = 1; i <= n; i++) {
      const t = i / n, ang = th0 + i * stp;
      const r = (27 + 5 * Math.sin(t * Math.PI * 2.3 + 0.6) + Math.max(0, 12 - i * 4)) * k;
      const cx = C0[0] + 12 * k * Math.sin(t * Math.PI * 2 + 0.4), cy = C0[1] + 7 * k * Math.cos(t * Math.PI * 1.6);
      loop.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
    }
    hole = [E.x + (CX + 72) * k, E.y + EH * k + 58];
    await th.moveAlong([...loop, S(CX + 36, CY + 42), S(CX + 54, EH - 8), S(CX + 66, EH + 18), hole], { dur: 3800, ease: 'inOutSine', trace: true });
    await th.dive({ dur: 420 });
    await drop;
    ready();
  }
  const pathLen = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

  // нить легла: подпись и приглашение
  let inviteT = 0;
  function ready() {
    phase = 'idle';
    const th = T();
    if (th && hole) {
      const L = th.lengths(); let acc = 0;
      steps = L.map((l) => (acc += l));               // вертикальная, горизонтальная, клубок
    }
    animate([hint, coords], { opacity: [0, 1], translateY: [8, 0], duration: D(800), delay: stagger(D(160)), ease: 'outCubic' });
    invite(2600);
  }
  function invite(ms) {
    clearTimeout(inviteT);
    if (REDUCE) return;
    inviteT = setTimeout(() => {
      if (phase !== 'idle' || !alive) return;
      if (T() && hole) T().pulse(S(CX, CY), 0.5);
      animate(hint, { opacity: [1, 0.55, 1], duration: 1300, ease: 'inOutSine' });
      invite(3600);
    }, ms);
  }

  // ---------- 2. Лиза помогает: каждый тап — нить протягивается на один виток ----------
  let busy = false, queued = 0;
  async function pull() {
    if (phase !== 'idle') return;
    if (busy) { queued = Math.min(queued + 1, 2); return; }
    busy = true; invite(4200);
    const th = T();
    if (th && steps.length && stepAt < steps.length) {
      if (stepAt === 0) animate(hint, { opacity: 0.4, duration: D(400) });
      th.pulse(hole, 0.4);
      await th.pullTo(steps[stepAt], { dur: [1000, 1200, 1700][stepAt] || 1200, ease: 'inOutSine' });
      stepAt++;
    } else stepAt = steps.length;
    busy = false;
    if (stepAt >= steps.length) { if (th) th.clear(); lastKnot = hole ? hole.slice() : null; queued = 0; finishUnwind(); return; }
    if (queued) { queued--; pull(); }
  }
  root.addEventListener('pointerdown', (e) => { if (phase === 'idle') { e.preventDefault(); pull(); } });
  sr.addEventListener('click', async () => { if (phase !== 'idle') return; while (phase === 'idle') { await pull(); if (busy) break; } });

  // ---------- конверт открывается ----------
  let gateResolve;
  const done = new Promise((r) => { gateResolve = r; });
  async function finishUnwind() {
    if (phase !== 'idle') return;
    phase = 'opening'; clearTimeout(inviteT);
    animate(hint, { opacity: 0, translateY: 6, duration: D(400) });
    animate(head, { opacity: 0, translateY: -10, duration: D(600), ease: 'inQuad' });
    await wait(D(250));
    // клапан откидывается назад
    const f = { s: 1 };
    await play(f, {
      s: -1, duration: D(900), ease: 'inOutCubic',
      onUpdate: () => {
        if (f.s > 0) { flapG.setAttribute('transform', `translate(0 0) scale(1 ${f.s.toFixed(3)})`); flapG.style.opacity = 1; flapBack.style.opacity = 0; }
        else { flapG.style.opacity = 0; flapBack.style.opacity = 1; flapBack.setAttribute('transform', `scale(1 ${f.s.toFixed(3)})`); }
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
    if (phase === 'card' || phase === 'leaving') { cardFinal = cardGeom(); envDY = cardFinal.top + cardFinal.ch - 30 * k - E.y; placeEnv(); placeCard(1, cardFinal.top, cardFinal.left); go.style.top = `${E.y + envDY + EH * k * 0.58}px`; }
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
