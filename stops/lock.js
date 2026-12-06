/* Вход «Компас без севера»: под стеклом компаса карта, Минск в центре, Нижний Новгород у края.
   Сначала стекло схватывает мороз и стрелка застывает. С каждой верной буквой лёд отступает от центра,
   по стеклу стекают капли, стрелка с усилием дёргается ближе к Нижнему. Ошибка или стёртая буква —
   стекло снова подмерзает. На слове лёд сходит совсем, стрелка встаёт точно на её город,
   и от Минска к нему прошивается красная нить. Иней рисуется один раз в canvas, анимируется только порог таяния.
   Слово — «котёнок» (через ё). «котенок» тоже открывает, но сначала над «е» дошиваются точки.
   В коде лежат только хэши слова и его начал. ?lock в адресе — показать вход ещё раз (для проверки).
   Анимации: anime.js v4. Карта ждёт window.LOCK_GATE и запускает свой титул после входа. */
(() => {
  'use strict';
  const { animate, utils } = anime;
  const stagger = anime.stagger || utils.stagger;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const KEY = 'liza.unlocked';
  const FORCE = /[?&]lock(=|&|$)/.test(location.search);
  const HASH_YO = 8535162144377153;   // через ё
  const HASH_E = 3466269805754862;    // через е
  // хэши начал слова (е и ё — одна буква): 1, 2, … 7 букв
  const PREFIX = [5002279834055500, 430870366326746, 5402244118730149, 3130482085778771, 2432361804120824, 4493078165339136, 8321964919723015];

  let release;
  window.LOCK_GATE = new Promise((r) => { release = r; });
  const lock = document.getElementById('lock');
  const remembered = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const remember = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* приватный режим: спросим в следующий раз */ } };
  if (!lock || (remembered() && !FORCE)) { if (lock) lock.remove(); release(); return; }
  document.documentElement.classList.remove('unlocked');

  // ---------- утилиты ----------
  const $ = (s) => lock.querySelector(s);
  const D = (ms) => (REDUCE ? 0 : ms);
  const wait = (ms) => new Promise((r) => setTimeout(r, D(ms)));
  const play = (t, p) => new Promise((r) => animate(t, { ...p, onComplete: () => r() }));
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const f = (v) => v.toFixed(1);
  const norm = (s) => s.normalize('NFC').toLowerCase().replace(/\s+/g, '');
  const cyrb53 = (str, seed = 2026) => {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  };
  const check = (v) => { const h = cyrb53(norm(v)); return h === HASH_YO ? 'yo' : h === HASH_E ? 'e' : null; };
  // сколько первых букв верны и нет ли после них лишнего
  const prefix = (v) => {
    const n = norm(v).replace(/ё/g, 'е');
    let k = 0;
    while (k < n.length && k < PREFIX.length && cyrb53('p' + n.slice(0, k + 1)) === PREFIX[k]) k++;
    return { k, broken: k < n.length };
  };

  // ---------- элементы ----------
  const svg = $('.lk-cmp'), grat = $('.lk-grat'), head = $('.lk-head'), word = $('.lk-word'), foot = $('.lk-foot');
  const input = $('.lk-input'), msg = $('.lk-msg'), btn = $('.lk-btn');
  const caret = document.createElement('i'); caret.className = 'lk-caret'; word.appendChild(caret);
  const ph = document.createElement('span'); ph.className = 'lk-ph'; ph.textContent = 'напиши здесь'; word.appendChild(ph);
  let phOn = true;
  const showPh = (on) => {
    if (on === phOn) return; phOn = on;
    if (on) { ph.style.display = ''; animate(ph, { opacity: [0, 1], translateX: [-6, 0], duration: D(420), ease: 'outCubic' }); }
    else animate(ph, { opacity: 0, duration: D(160), ease: 'inQuad', onComplete: () => { if (!phOn) ph.style.display = 'none'; } });
  };

  // бумажное зерно, как на карте
  {
    const c = document.createElement('canvas'); c.width = c.height = 220;
    const x = c.getContext('2d'), img = x.createImageData(220, 220);
    for (let i = 0; i < img.data.length; i += 4) { const v = 200 + Math.random() * 55; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 4; img.data[i + 3] = 26; }
    x.putImageData(img, 0, 0);
    $('.lk-grain').style.backgroundImage = `url(${c.toDataURL()})`;
  }

  // ---------- география: азимутальная проекция с центром в Минске ----------
  // в ней направление из центра на любую точку = настоящий пеленг, поэтому стрелка смотрит ровно на город
  const rad = Math.PI / 180;
  const MINSK = [53.902, 27.562];
  const polar = ([la, lo]) => {
    const [f1, l1, f2, l2] = [MINSK[0], MINSK[1], la, lo].map((v) => v * rad);
    const y = Math.sin(l2 - l1) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(l2 - l1);
    const c = Math.acos(clamp(Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(l2 - l1), -1, 1));
    return { b: ((Math.atan2(y, x) / rad) + 360) % 360, km: c * 6371 };
  };
  const NN = polar([56.327, 44.006]);           // ≈69°, ≈1077 км
  const B = NN.b;
  const MOSCOW = polar([55.756, 37.617]);
  // реки по городам на их берегах (приблизительно, для узнаваемости)
  const RIVERS = [
    // Волга: Ржев — Тверь — Дубна — Углич — Рыбинск — Ярославль — Кострома — Кинешма — Юрьевец — Городец — Нижний — Лысково — Чебоксары
    [[56.26, 34.33], [56.86, 35.92], [56.73, 37.17], [57.53, 38.33], [58.05, 38.83], [57.63, 39.87], [57.77, 40.93], [57.44, 42.17], [57.32, 43.11], [56.65, 43.47], [56.33, 44.0], [56.03, 45.03], [56.13, 47.25]],
    // Ока: Орёл — Калуга — Серпухов — Коломна — Рязань — Касимов — Муром — Павлово — Нижний
    [[52.97, 36.07], [53.81, 36.13], [54.51, 36.25], [54.92, 37.41], [55.1, 38.77], [54.63, 39.74], [54.94, 41.39], [55.57, 42.05], [55.96, 43.07], [56.33, 44.0]],
    // Днепр: Смоленск — Орша — Могилёв — Рогачёв — Речица
    [[54.78, 32.05], [54.51, 30.42], [53.9, 30.33], [53.09, 30.05], [52.36, 30.39], [51.94, 30.8]],
    // Западная Двина: Витебск — Полоцк — Даугавпилс
    [[55.19, 30.2], [55.49, 28.78], [55.87, 26.54], [56.5, 25.0]],
  ];

  // ---------- рисунок ----------
  let W, H, cx, cy, R, K, needleG, shadowG, herG, herDot, herLab, pulse, route, routeLen, tail, tailA;
  const st = { base: 0, tr: 0 };
  const pt = (p, s = K) => { const t = p.b * rad; return [cx + Math.sin(t) * p.km * s, cy - Math.cos(t) * p.km * s]; };

  function drawGrat() {
    grat.textContent = '';
    grat.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const ax = W * 0.5, ay = -H * 1.25, g = el('g', { class: 'lk-gr' }, grat);
    for (let r = 0; r < 9; r++) el('circle', { cx: ax, cy: ay, r: H * 1.25 + H * (r + 0.5) / 7.5 }, g);
    for (let a = -36; a <= 36; a += 6) {
      const t = a * rad;
      el('line', { x1: ax + Math.sin(t) * H * 1.25, y1: ay + Math.cos(t) * H * 1.25, x2: ax + Math.sin(t) * H * 3, y2: ay + Math.cos(t) * H * 3 }, g);
    }
    el('rect', { class: 'lk-neat', x: 12, y: 12, width: W - 24, height: H - 24 }, grat);
    el('rect', { class: 'lk-neat lk-neat--in', x: 17, y: 17, width: W - 34, height: H - 34 }, grat);
  }

  function layout() {
    W = lock.clientWidth; H = lock.clientHeight;
    drawGrat();
    const hh = head.offsetHeight, fh = foot.offsetHeight, wh = word.offsetHeight;
    R = clamp(Math.min(W * 0.42, (H - hh - fh - wh - 176) / 2), 112, 220);
    cx = W / 2;
    cy = clamp(H * 0.46, hh + R + 64, H - R - fh - wh - 84);
    head.style.top = f(cy - R - 30 - hh) + 'px';
    word.style.top = f(cy + R + 34) + 'px';
    foot.style.top = f(cy + R + 34 + wh + 34) + 'px';
    input.style.top = f(cy - R) + 'px'; input.style.height = f(2 * R + wh + 70) + 'px';
    svg.style.transformOrigin = fx.style.transformOrigin = labs.style.transformOrigin = `${f(cx)}px ${f(cy)}px`;
    K = (R * 0.7) / NN.km;   // Нижний — на 0.7 радиуса
    draw();
    buildIce();
  }

  function draw() {
    svg.textContent = ''; labs.textContent = '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); labs.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const defs = el('defs', {}, svg);
    defs.innerHTML = `
      <radialGradient id="lkCard" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#FBFCFC"/><stop offset=".85" stop-color="#EEF2F1"/><stop offset="1" stop-color="#DCE3E5"/></radialGradient>
      <radialGradient id="lkCap" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#C9D2D9"/><stop offset="1" stop-color="#7D8B9A"/></radialGradient>
      <linearGradient id="lkGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="lkVig" cx="50%" cy="50%" r="50%"><stop offset=".78" stop-color="#1E2C40" stop-opacity="0"/><stop offset="1" stop-color="#1E2C40" stop-opacity=".16"/></radialGradient>
      <clipPath id="lkClip"><circle cx="${cx}" cy="${cy}" r="${R * 0.8}"/></clipPath>
      <filter id="lkSh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#1E2C40" flood-opacity=".25"/></filter>
      <filter id="lkNs"><feGaussianBlur stdDeviation="2.4"/></filter>`;

    // корпус и шкала: только риски и стороны света, без цифр
    el('circle', { class: 'lk-bezel', cx, cy, r: R, filter: 'url(#lkSh)' }, svg);
    el('circle', { class: 'lk-bezel-in', cx, cy, r: R * 0.965 }, svg);
    const tk = el('g', {}, svg), step = R > 160 ? 2 : 3;
    for (let a = 0; a < 360; a += step) {
      if (a % 90 === 0) continue;
      const big = a % 30 === 0, t = a * rad, r1 = R * 0.8, r2 = r1 + R * (big ? 0.075 : 0.04);
      el('line', { class: big ? 'lk-tick lk-tick--m' : 'lk-tick', x1: cx + Math.sin(t) * r1, y1: cy - Math.cos(t) * r1, x2: cx + Math.sin(t) * r2, y2: cy - Math.cos(t) * r2 }, tk);
    }
    [['С', 0], ['В', 90], ['Ю', 180], ['З', 270]].forEach(([s, a]) => {
      const t = a * rad, r3 = R * 0.885;
      el('text', { class: 'lk-cd' + (a ? '' : ' lk-cd--n'), x: cx + Math.sin(t) * r3, y: cy - Math.cos(t) * r3, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': f(Math.max(13, R * 0.1)) }, svg).textContent = s;
    });

    // под стеклом — карта
    el('circle', { class: 'lk-card', cx, cy, r: R * 0.8 }, svg);
    const map = el('g', { 'clip-path': 'url(#lkClip)' }, svg);
    // сетка широт и долгот в той же проекции
    const gg = el('g', { class: 'lk-mgr' }, map);
    for (let la = 46; la <= 64; la += 2) { const d = []; for (let lo = 10; lo <= 60; lo += 1) d.push(pt(polar([la, lo]))); el('path', { d: 'M' + d.map((p) => p.map(f)).join('L') }, gg); }
    for (let lo = 14; lo <= 58; lo += 4) { const d = []; for (let la = 44; la <= 66; la += 1) d.push(pt(polar([la, lo]))); el('path', { d: 'M' + d.map((p) => p.map(f)).join('L') }, gg); }
    // реки
    const rg = el('g', { class: 'lk-river' }, map);
    RIVERS.forEach((line) => {
      const p = line.map((c) => pt(polar(c)));
      let d = `M${p[0].map(f)}`;
      for (let i = 1; i < p.length; i++) { const m = [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2]; d += ` Q${p[i - 1].map(f)} ${m.map(f)}`; }
      d += ` L${p[p.length - 1].map(f)}`;
      el('path', { d }, rg);
    });
    // кольца расстояний: 500 и 1000 км
    [500, 1000].forEach((km) => el('circle', { class: 'lk-ring', cx, cy, r: km * K }, map));
    el('circle', { class: 'lk-vig', cx, cy, r: R * 0.8 }, svg);

    // маршрут-нить Минск → Нижний (прошивается на верном слове)
    const nn = pt(NN), tip0 = pt({ b: B, km: (R * 0.1) / K });
    route = el('path', { class: 'lk-route', d: `M${tip0.map(f)} L${nn.map(f)}` }, svg);
    routeLen = route.getTotalLength();
    route.style.strokeDasharray = `0 ${routeLen + 20}`;
    route.style.visibility = 'hidden';

    // города
    const city = (p, cls, name, dx, dy, anc) => {
      const g = el('g', { class: cls, transform: `translate(${p.map(f)})` }, labs);
      const dot = el('circle', { class: 'lk-city-dot', r: cls.includes('her') ? 4.6 : 3.2 }, g);
      const lab = el('text', { class: 'lk-city-lab', x: dx, y: dy, 'text-anchor': anc }, g); lab.textContent = name;
      return { g, dot, lab };
    };
    {
      const u = R / 113;
      if (tailA) tailA.pause();
      const tg = el('g', { transform: `translate(${nn.map(f)})` }, labs);
      tail = el('path', { class: 'lk-tail', d: `M0,0 C${f(5 * u)},${f(9 * u)} ${f(15 * u)},${f(9 * u)} ${f(13 * u)},${f(19 * u)} S${f(3 * u)},${f(27 * u)} ${f(9 * u)},${f(34 * u)}` }, tg);
      const sw = { a: -5 };
      tailA = REDUCE ? null : animate(sw, { a: 7, duration: 2400, loop: true, alternate: true, ease: 'inOutSine', onUpdate: () => tail.setAttribute('transform', `rotate(${sw.a.toFixed(2)})`) });
    }
    const ms = pt(MOSCOW);
    city(ms, 'lk-city lk-city--mos', 'Москва', 4, 21, 'middle');
    const fs = Math.max(13, R * 0.085);
    const her = city(nn, 'lk-city lk-city--her', 'Нижний Новгород', -9, -fs * 0.5, 'end');
    herG = her.g; herDot = her.dot; herLab = her.lab;
    herLab.setAttribute('font-size', f(fs));
    pulse = el('circle', { class: 'lk-pulse', cx: nn[0], cy: nn[1], r: 5, opacity: 0 }, labs);
    const mn = el('text', { class: 'lk-city-lab lk-city-lab--me', x: cx + R * 0.05, y: cy + R * 0.06 + 16, 'text-anchor': 'start' }, labs); mn.textContent = 'Минск';

    // стрелка с тенью
    const needle = (g, shadow) => {
      const L = R * 0.6, w = R * 0.065;
      if (shadow) { el('path', { d: `M0,${-L} L${w},0 L0,${L} L${-w},0Z`, fill: '#1E2C40', opacity: 0.26, filter: 'url(#lkNs)' }, g); return; }
      el('path', { class: 'lk-n-red', d: `M0,${-L} L${-w},0 L0,0Z` }, g); el('path', { class: 'lk-n-red-dk', d: `M0,${-L} L${w},0 L0,0Z` }, g);
      el('path', { class: 'lk-n-ink-lt', d: `M0,${L} L${-w},0 L0,0Z` }, g); el('path', { class: 'lk-n-ink', d: `M0,${L} L${w},0 L0,0Z` }, g);
      el('path', { class: 'lk-n-edge', d: `M0,${-L} L${w},0 L0,${L} L${-w},0Z` }, g);
    };
    shadowG = el('g', {}, svg); needle(shadowG, true);
    needleG = el('g', {}, svg); needle(needleG);
    el('circle', { class: 'lk-cap', cx, cy, r: R * 0.06 }, svg);
    el('circle', { cx, cy, r: R * 0.02, fill: '#1E2C40' }, svg);
    // стекло: блик
    el('path', { d: `M${cx - R * 0.74},${cy - R * 0.1} A${R * 0.76},${R * 0.76} 0 0 1 ${cx + R * 0.1},${cy - R * 0.74} A${R * 0.9},${R * 0.9} 0 0 0 ${cx - R * 0.74},${cy - R * 0.1}Z`, fill: 'url(#lkGlass)', 'pointer-events': 'none' }, svg);
    setNeedle();
  }

  function setNeedle() {
    const a = (st.base + st.tr).toFixed(2);
    needleG.setAttribute('transform', `rotate(${a} ${cx} ${cy}) translate(${cx} ${cy})`);
    shadowG.setAttribute('transform', `translate(${f(R * 0.035)} ${f(R * 0.05)}) rotate(${a} ${cx} ${cy}) translate(${cx} ${cy})`);
  }

  // ---------- лёд ----------
  // th — порог таяния: иней остаётся там, где «порядок таяния» пикселя больше th.
  // 0 — всё замёрзло, 1.25 — растаяло совсем. Порядок: от центра к краю неровным фронтом, ободок последним.
  const ice = { th: 1.25 };
  const ICE_OFF = 1.25;
  const iceCv = document.createElement('canvas'); iceCv.className = 'lk-ice'; iceCv.setAttribute('aria-hidden', 'true');
  const fx = document.createElementNS(NS, 'svg'); fx.setAttribute('class', 'lk-fx'); fx.setAttribute('aria-hidden', 'true');
  // города и кончик нити — поверх инея, чтобы названия читались и на замёрзшем стекле
  const labs = document.createElementNS(NS, 'svg'); labs.setAttribute('class', 'lk-labs'); labs.setAttribute('aria-hidden', 'true');
  svg.after(iceCv, labs, fx);
  const ictx = iceCv.getContext('2d');
  let IN, iRGB, iA, iM, iImg, i32, sparks = [], lastTh = -1, raf = 0;

  const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const GRID = new Float32Array(64 * 64); { const q = rng(31); for (let i = 0; i < GRID.length; i++) GRID[i] = q(); }
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) * 64, y1 = ((yi + 1) & 63) * 64;
    const a = GRID[y0 + x0], b = GRID[y0 + x1], c = GRID[y1 + x0], d = GRID[y1 + x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, o) => { let s = 0, a = 0.5, fr = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * fr + i * 17.3, y * fr - i * 9.1); n += a; fr *= 2.03; a *= 0.5; } return s / n; };

  function buildIce() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const S = Math.ceil(R * 2.1), X = cx - S / 2, Y = cy - S / 2;
    IN = Math.round(S * dpr);
    iceCv.width = iceCv.height = IN;
    Object.assign(iceCv.style, { left: f(X) + 'px', top: f(Y) + 'px', width: S + 'px', height: S + 'px', transformOrigin: `${f(cx - X)}px ${f(cy - Y)}px` });
    const off = document.createElement('canvas'); off.width = off.height = IN;
    const g = off.getContext('2d');
    const img = g.createImageData(IN, IN), d = img.data;
    iM = new Uint8Array(IN * IN);
    const c0 = IN / 2, k = 1 / (R * dpr);   // пиксели → доли радиуса компаса
    for (let y = 0; y < IN; y++) for (let x = 0; x < IN; x++) {
      const ux = (x - c0) * k, uy = (y - c0) * k, r = Math.hypot(ux, uy);
      if (r > 1.05) continue;
      const i = y * IN + x, n = fbm(ux * 3.2 + 5, uy * 3.2 + 5, 4), nf = vnoise(ux * 40, uy * 40);
      let a;
      if (r < 0.8) {   // стекло: молочная наледь, у края гуще, вдоль кромки — валик льда
        a = 0.6 + 0.24 * sm(0.2, 0.8, r) + (n - 0.5) * 0.5 + 0.2 * Math.exp(-(((r - 0.785) / 0.028) ** 2)) + (nf - 0.5) * 0.1;
      } else {         // ободок: зернистая изморозь
        a = (0.6 + (n - 0.5) * 0.55 + (nf - 0.5) * 0.45) * (1 - sm(0.985, 1.05, r));
      }
      a = clamp(a, 0, 0.92);
      const w = clamp(0.55 + (n - 0.5) * 0.9 + (nf - 0.5) * 0.3, 0, 1);   // белее или голубее
      d[i * 4] = 206 + 46 * w; d[i * 4 + 1] = 222 + 31 * w; d[i * 4 + 2] = 234 + 20 * w; d[i * 4 + 3] = a * 255;
      iM[i] = clamp(r * 0.88 + (fbm(ux * 2.2 - 3, uy * 2.2 + 7, 3) - 0.5) * 0.36 + (r > 0.8 ? 0.07 : 0), 0, 1) * 255;
    }
    g.putImageData(img, 0, 0);

    // морозные узоры: ветки растут от кромки стекла внутрь, отростки под 60°, как у льда
    const q = rng(2026), px = 1 / (R * dpr), strokes = [];
    // стебель плавно изгибается, отростки частые и короткие, к концу ветки мельчают — как перо инея
    const fern = (x, y, ang, len, w, depth) => {
      const seg = 5 + depth * 2, pts = [[x, y]], curv = (q() - 0.5) * 0.16;
      let a = ang;
      for (let st2 = 1; st2 <= seg; st2++) {
        a += curv + (q() - 0.5) * 0.08;
        x += Math.cos(a) * len / seg; y += Math.sin(a) * len / seg; pts.push([x, y]);
        if (depth > 0 && st2 < seg) {
          const bl = len * (1 - st2 / seg) * (depth > 1 ? 0.42 : 0.5) * (0.55 + q() * 0.5);
          for (const sd of [1, -1]) if (q() < 0.8) fern(x, y, a + sd * (Math.PI / 3) * (0.85 + q() * 0.3), bl, w * 0.6, depth - 1);
        }
      }
      strokes.push({ pts, w, o: depth > 1 ? 1 : depth ? 0.85 : 0.6 });
    };
    for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2 + q() * 0.35; fern(Math.cos(t) * 0.79, Math.sin(t) * 0.79, t + Math.PI + (q() - 0.5) * 0.8, 0.26 + q() * 0.26, 1.7 * px, 2); }
    for (let i = 0; i < 9; i++) { const t = q() * Math.PI * 2, r0 = 0.12 + q() * 0.48, sz = 0.04 + q() * 0.04, a0 = q() * 6, x = Math.cos(t) * r0, y = Math.sin(t) * r0; for (let j = 0; j < 6; j++) fern(x, y, a0 + j * Math.PI / 3, sz, 1.1 * px, 1); }
    g.save(); g.translate(c0, c0); g.scale(R * dpr, R * dpr);
    g.beginPath(); g.arc(0, 0, 0.8, 0, Math.PI * 2); g.clip();
    g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (s, w, dy) => { g.globalAlpha = s.o; g.lineWidth = w; g.beginPath(); s.pts.forEach(([x, y], j) => (j ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy))); g.stroke(); };
    g.strokeStyle = 'rgba(58, 86, 116, .3)'; strokes.forEach((s) => line(s, s.w * 1.7, 0.9 * px));   // тень даёт рельеф
    g.strokeStyle = 'rgba(255, 255, 255, .96)'; strokes.forEach((s) => line(s, s.w, 0));         // светлая грань
    g.globalAlpha = 1;
    g.restore();

    const all = g.getImageData(0, 0, IN, IN).data;
    iRGB = new Uint32Array(IN * IN); iA = new Uint8Array(IN * IN);
    for (let i = 0, j = 0; i < iA.length; i++, j += 4) { iRGB[i] = all[j] | (all[j + 1] << 8) | (all[j + 2] << 16); iA[i] = all[j + 3]; }
    iImg = ictx.createImageData(IN, IN); i32 = new Uint32Array(iImg.data.buffer);

    // искры инея: вспыхивают, пока на их месте есть лёд
    sparks.forEach((sp) => sp.a && sp.a.pause());
    fx.textContent = '';
    fx.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el('defs', {}, fx).innerHTML = `<clipPath id="lkFxClip"><circle cx="${cx}" cy="${cy}" r="${R * 0.79}"/></clipPath>`;
    sparks = [];
    const sq = rng(77);
    for (let i = 0; i < 15; i++) {
      const t = sq() * Math.PI * 2, rr = 0.3 + sq() * 0.66, x = cx + Math.cos(t) * rr * R, y = cy + Math.sin(t) * rr * R;
      const ix = Math.round((x - X) * dpr), iy = Math.round((y - Y) * dpr), m = iM[iy * IN + ix] / 255;
      const s = R * (0.022 + sq() * 0.022);
      const gw = el('g', { class: 'lk-spark', transform: `translate(${f(x)} ${f(y)})` }, fx);
      const gi = el('g', {}, gw);
      el('path', { d: `M0,${-s} Q0,0 ${s},0 Q0,0 0,${s} Q0,0 ${-s},0 Q0,0 0,${-s}Z` }, gi);
      el('circle', { r: f(s * 0.16) }, gi);
      utils.set(gi, { opacity: 0, scale: 0.2 });
      const a = REDUCE ? null : animate(gi, { opacity: [0, 1, 0], scale: [0.2, 1, 0.2], rotate: [0, 45], duration: 1300 + sq() * 900, delay: sq() * 3500, loop: true, loopDelay: 2200 + sq() * 3000, ease: 'inOutSine' });
      sparks.push({ g: gw, m, a });
    }
    lastTh = -1; paintIce(true);
  }

  const LF = new Uint16Array(256), LW = new Uint16Array(256);
  function paintIce(now) {
    if (now) { if (raf) cancelAnimationFrame(raf); raf = 0; drawIce(); return; }
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawIce(); });
  }
  function drawIce() {
    const th = ice.th;
    if (th === lastTh || !i32) return;
    lastTh = th;
    // мягкий фронт и влажная полоса сразу за ним: стекло там ещё мокрое
    for (let m = 0; m < 256; m++) {
      const v = m / 255, lf = sm(th - 0.05, th + 0.05, v);
      LF[m] = lf * 256;
      LW[m] = v < th + 0.05 ? (1 - lf) * Math.exp(-(((th - v) / 0.08) ** 2)) * 256 : 0;
    }
    const WET = 0xBEAC96;   // rgb(150,172,190) в порядке ABGR
    for (let i = 0, n = i32.length; i < n; i++) {
      const a = iA[i];
      if (!a) { i32[i] = 0; continue; }
      const m = iM[i], lf = LF[m];
      if (lf > 4) i32[i] = iRGB[i] | (((a * lf) >> 8) << 24);
      else { const w = LW[m]; i32[i] = w ? WET | (((w * (34 + (a >> 2))) >> 8) << 24) : 0; }
    }
    ictx.putImageData(iImg, 0, 0);
    for (const sp of sparks) sp.g.style.opacity = clamp((sp.m - th) / 0.07, 0, 1).toFixed(2);
  }

  let iceA;
  const thawTo = (t, ms, ease = 'outCubic') => {
    if (iceA) iceA.pause();
    return new Promise((r) => { iceA = animate(ice, { th: t, duration: D(ms), ease, onUpdate: () => paintIce(), onComplete: () => { paintIce(); r(); } }); });
  };
  // сколько льда сходит на k верных букв (всего букв 7, на седьмой — вход)
  const lvl = (k) => (k ? 0.12 + 0.56 * Math.min(k, 6) / 6 : 0);

  // капля: собирается у кромки льда и сбегает по стеклу, оставляя мокрый след
  const dropPath = (r) => `M0,${f(-r * 1.55)} C${f(r * 0.45)},${f(-r * 0.7)} ${f(r)},${f(-r * 0.15)} ${f(r)},${f(r * 0.3)} A${f(r)},${f(r)} 0 0 1 ${f(-r)},${f(r * 0.3)} C${f(-r)},${f(-r * 0.15)} ${f(-r * 0.45)},${f(-r * 0.7)} 0,${f(-r * 1.55)}Z`;
  function drip(n) {
    if (REDUCE) return;
    for (let j = 0; j < n; j++) {
      const rf = clamp(ice.th / 0.88, 0.14, 0.74) * R;
      const t = (Math.random() - 0.5) * 2.4, x0 = cx + Math.sin(t) * rf, y0 = cy - Math.cos(t) * rf;
      const yb = cy + Math.sqrt(Math.max(0, (R * 0.76) ** 2 - (x0 - cx) ** 2));
      const L = Math.min(R * (0.16 + Math.random() * 0.22), yb - y0 - 8);
      if (L < 12) continue;
      const r = R * (0.018 + Math.random() * 0.01), ph = Math.random() * 6;
      const g = el('g', { 'clip-path': 'url(#lkFxClip)' }, fx);
      const sh = el('path', { class: 'lk-drop-trail-sh', 'stroke-width': f(r * 1.5) }, g);
      const tr = el('path', { class: 'lk-drop-trail', 'stroke-width': f(r * 0.8) }, g);
      const dg = el('g', { transform: `translate(${f(x0)} ${f(y0)})` }, g);
      const body = el('g', {}, dg);
      el('path', { class: 'lk-drop-body', d: dropPath(r) }, body);
      el('ellipse', { class: 'lk-drop-hi', cx: f(-r * 0.32), cy: f(r * 0.12), rx: f(r * 0.2), ry: f(r * 0.34), opacity: 0.9 }, body);
      utils.set(body, { scale: 0 });
      const o = { p: 0 }, pts = [];
      const delay = 120 + j * 280 + Math.random() * 200;
      animate(body, { scale: [0, 1], duration: 380, delay, ease: 'outBack(2)' });
      animate(o, {
        p: 1, duration: 1500 + Math.random() * 900, delay: delay + 300, ease: 'inQuad',
        onUpdate: () => {
          const x = x0 + Math.sin(o.p * 6 + ph) * r * 0.5, y = y0 + L * o.p;
          pts.push(`${f(x)},${f(y)}`);
          const d = `M${f(x0)},${f(y0)}L${pts.join('L')}`;
          sh.setAttribute('d', d); tr.setAttribute('d', d);
          dg.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
        },
        onComplete: () => play(g, { opacity: 0, duration: 700, ease: 'inQuad' }).then(() => g.remove()),
      });
    }
  }

  // ---------- движение стрелки ----------
  let moveA, trA, wander, idle = true, goal = 0;
  const moveTo = (T, ms, ease) => { if (moveA) moveA.pause(); return new Promise((r) => { moveA = animate(st, { base: T, duration: D(ms), ease, onUpdate: setNeedle, onComplete: () => r() }); }); };
  const tremble = (amp, ms = 700) => { if (trA) trA.pause(); trA = animate(st, { tr: [{ to: amp }, { to: -amp * 0.8 }, { to: amp * 0.55 }, { to: -amp * 0.35 }, { to: amp * 0.15 }, { to: 0 }], duration: D(ms), ease: 'inOutSine', onUpdate: setNeedle }); };
  // в покое стрелка чуть гуляет вокруг цели — тем свободнее, чем меньше на стекле льда
  const startWander = () => { clearInterval(wander); if (REDUCE) return; wander = setInterval(() => { const amp = 10 * clamp(ice.th, 0, 1) ** 1.5; if (idle && amp > 0.6) moveTo(goal + (Math.random() - 0.5) * amp, 1700, 'inOutSine'); }, 1900); };
  // замёрзшая стрелка смотрит в никуда, не на север; с буквами доворачивает к Нижнему кратчайшим путём
  const REST = 206;
  const DELTA = ((B - REST + 540) % 360) - 180;
  const turn = () => 360 * Math.round((st.base - REST) / 360);   // не крутиться лишний круг
  const aim = (k) => turn() + REST + DELTA * Math.min(k, 7) / 7;
  const settle = (T, ms, ease) => { goal = T; idle = false; return moveTo(T, ms, ease).then(() => { idle = true; }); };
  // Нижний чуть оживает, когда стрелка к нему ближе
  const warm = (k) => animate(herG, { opacity: 0.45 + 0.55 * (k / 7), duration: D(500), ease: 'outCubic' });

  // ---------- ввод ----------
  let busy = false, attempts = 0, phase = 'intro', chs = [];

  function render() {
    const v = input.value.slice(0, 16);
    let i = 0;
    while (i < chs.length && i < v.length && chs[i].dataset.c === v[i]) i++;
    chs.splice(i).forEach((s) => play(s, { opacity: 0, translateY: 6, duration: D(240), ease: 'inQuad' }).then(() => s.remove()));
    for (let j = i; j < v.length; j++) {
      const s = document.createElement('span'); s.className = 'lk-ch'; s.dataset.c = v[j]; s.textContent = v[j] === ' ' ? ' ' : v[j];
      word.insertBefore(s, caret); chs.push(s);
      animate(s, { opacity: [0, 1], scale: [1.35, 1], translateY: [-6, 0], duration: D(420), ease: 'outBack(2)' });
    }
    showPh(!v.length);
    const p = prefix(v);
    const stiff = 1 - clamp(ice.th, 0, 1);   // насколько стрелку ещё держит лёд
    if (!v.length) { warm(0); thawTo(0, 1500); tremble(4, 500); settle(aim(0), 1400, 'outElastic(1, .7)'); return; }
    if (!p.broken) {
      const lv = lvl(p.k), up = lv > ice.th + 0.02;
      warm(p.k);
      thawTo(lv, up ? 1400 : 1500, up ? 'outQuart' : 'outCubic');
      if (up) drip(p.k > 3 ? 2 : 1);
      // лёд держит: сначала частая дрожь, потом рывок
      tremble(Math.max(1.5, 3 + 6 * stiff - p.k * 0.5), 420 + 260 * stiff);
      settle(aim(p.k), 1300, `outElastic(1, ${(0.45 + 0.25 * stiff).toFixed(2)})`);
    } else {
      warm(0);
      thawTo(lvl(p.k) * 0.45, 1300);
      tremble(10, 900);
      settle(aim(0) + (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 50), 1500, 'outElastic(1, .6)');
    }
  }

  let msgText = '';
  function setMsg(t) {
    if (t === msgText) return;
    msgText = t;
    animate(msg, { opacity: 0, duration: D(160), onComplete: () => { msg.textContent = t; animate(msg, { opacity: [0, 1], translateY: [4, 0], duration: D(360), ease: 'outCubic' }); } });
  }

  input.addEventListener('input', () => {
    if (busy) return;
    if (input.value.length > 16) input.value = input.value.slice(0, 16);
    render();
    const r = check(input.value);
    if (r) { busy = true; input.readOnly = true; setTimeout(() => success(r === 'e'), D(160)); }
  });

  function submit() {
    if (busy) return;
    if (!norm(input.value)) { input.focus(); return; }
    const r = check(input.value);
    if (r) { busy = true; input.readOnly = true; success(r === 'e'); } else wrong();
  }
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  btn.addEventListener('click', (e) => { e.stopPropagation(); submit(); });
  lock.addEventListener('click', () => { if (!busy && phase === 'ready') input.focus(); });

  let blink;
  input.addEventListener('focus', () => {
    // высота листа закреплена: если окно сжимается под клавиатуру, рисунок не масштабируется скачком
    lock.style.height = H + 'px';
    lock.classList.add('is-focus');
    if (!blink) blink = animate(caret, { opacity: [1, 0.12], duration: 600, loop: true, alternate: true, ease: 'inOutSine', autoplay: false });
    utils.set(caret, { opacity: 1 }); if (!REDUCE) blink.play();
  });
  input.addEventListener('blur', () => { lock.classList.remove('is-focus'); if (!kb) lock.style.height = ''; if (blink) blink.pause(); utils.set(caret, { opacity: 0 }); });

  // неверно: стрелку сбивает, буквы осыпаются, без красных ошибок
  async function wrong() {
    busy = true; attempts++;
    setMsg(attempts >= 3 ? 'Запомни: через ё' : attempts === 2 ? 'Тоже нет. Подумай ещё' : 'Нет, не так. Попробуй ещё раз');
    tremble(14, 600); warm(0);
    thawTo(0, 1600, 'outCubic');   // стекло снова схватывает
    settle(aim(0) + 360, 1900, 'outElastic(1, .6)');
    const all = chs.splice(0);
    await play(all, { opacity: 0, translateY: 8, rotate: () => (Math.random() - 0.5) * 20, duration: D(300), delay: stagger(D(35), { from: 'last' }), ease: 'inQuad' });
    all.forEach((s) => s.remove());
    input.value = '';
    showPh(true);
    busy = false;
    input.focus();
  }

  async function success(viaE) {
    input.blur(); utils.set(caret, { opacity: 0 });
    remember();
    animate(btn, { opacity: 0, duration: D(300) });
    if (!viaE) setMsg('');
    clearInterval(wander); idle = false;
    // «котенок»: точки над «е» дошиваются сразу, вместе с подсказкой, пока тает лёд (раньше 2,5 с ничего не происходило)
    if (viaE) {
      const e = chs.find((s) => s.dataset.c === 'е' || s.dataset.c === 'Е');
      if (e) {
        const knots = [0, 1].map((k) => { const i = document.createElement('i'); i.className = `lk-knot lk-knot--${k}`; e.appendChild(i); return i; });
        animate(knots, { scale: [0, 1], opacity: [0, 1], duration: D(520), delay: stagger(D(170), { start: D(120) }), ease: 'outBack(3)' });
      }
      setMsg('Через ё, котёнок');
    }
    const T = B + 360 * Math.round((st.base - B) / 360);
    tremble(3, 500); warm(7);
    // лёд сходит весь, по стеклу бегут капли, стрелка освобождается и встаёт на её город
    thawTo(ICE_OFF, 2000, 'inOutSine');
    drip(4);
    await moveTo(T, 1900, 'outElastic(1, .35)');
    // нить прошивается от Минска к её городу, город загорается
    herG.classList.add('is-found');
    animate(tail, { opacity: 0, duration: D(500), ease: 'inQuad', onComplete: () => tailA && tailA.pause() });
    route.style.visibility = '';
    const o = { p: 0 };
    await play(o, { p: 1, duration: D(1100), ease: 'inOutSine', onUpdate: () => { route.style.strokeDasharray = `${f(routeLen * o.p)} ${f(routeLen + 20)}`; } });
    route.style.strokeDasharray = '';
    route.classList.add('is-sewn');
    animate(herDot, { scale: [1, 1.7, 1], duration: D(700), ease: 'outBack(3)' });
    animate(herLab, { translateY: [6, 0], opacity: [0.6, 1], duration: D(600), ease: 'outCubic' });
    animate(pulse, { r: [5, R * 0.3], opacity: [0.9, 0], duration: D(1200), ease: 'outCubic' });
    await wait(viaE ? 1300 : 1100);
    // одна нить (stops/thread.js): из Нижнего на компасе выходит игла и уводит нить в нитку конверта
    sewOut();
    phase = 'open';
    lock.classList.add('is-open');
    // сначала уходит компас: сжимается в её город, откуда вышла игла; только потом растворяется лист и виден конверт
    // (раньше полупрозрачный компас долго лежал поверх конверта)
    const nn = pt(NN);
    [svg, labs, fx].forEach((n) => { n.style.transformOrigin = `${f(nn[0])}px ${f(nn[1])}px`; });
    iceCv.style.transformOrigin = `${f(nn[0] - parseFloat(iceCv.style.left))}px ${f(nn[1] - parseFloat(iceCv.style.top))}px`;
    animate([head, word, foot], { opacity: 0, translateY: 10, duration: D(420), ease: 'inQuad' });
    animate([svg, iceCv, labs, fx], { scale: 0.55, opacity: 0, duration: D(650), ease: 'inCubic' });
    setTimeout(release, D(600));
    await play(lock, { opacity: 0, duration: D(700), delay: D(650), ease: 'inQuad' });
    lock.remove();
  }

  // игла выходит из её города на компасе, ведёт нить к кончику нитки на конверте и уходит в него
  async function sewOut() {
    const TH = window.THREAD; if (!TH) return;
    // конверт сам ведёт иглу: она обматывает его крест-накрест и запутывается (stops/intro.js)
    if (window.INTRO && window.INTRO.wrap) {
      window.INTRO.claim();
      TH.setTheme('');
      await TH.emerge(pt(NN), [0.3, -0.95]);
      return window.INTRO.wrap();
    }
    const nn = pt(NN), knot = window.INTRO && window.INTRO.knot ? window.INTRO.knot() : null;
    const to = knot || [nn[0] - 30, nn[1] + 60];
    const dx = to[0] - nn[0], dy = to[1] - nn[1], l = Math.hypot(dx, dy) || 1;
    TH.setTheme('');
    await TH.emerge(nn, [dx / l * 0.5 + 0.3, dy / l * 0.5 + 0.5]);
    const mid = [(nn[0] + to[0]) / 2 + Math.min(70, Math.abs(dx) * 0.3), (nn[1] + to[1]) / 2];
    await TH.moveAlong([mid, to], { dur: 1500 });
    await TH.dive({ dur: 380 });
    await TH.pullThrough({ dur: 650 });
  }

  // ---------- старт ----------
  layout();
  utils.set([head, foot], { opacity: 0 });
  utils.set(caret, { opacity: 0 });
  utils.set(herG, { opacity: 0.45 });
  st.base = REST + 95; setNeedle();
  utils.set([svg, labs], { opacity: 0 });

  const go = async () => {
    layout(); setNeedle();
    animate([svg, labs], { opacity: [0, 1], scale: [0.94, 1], duration: D(900), ease: 'outCubic' });
    // вопрос виден сразу, вместе с компасом: экран входа не пустой
    animate(head, { opacity: [0, 1], translateY: [12, 0], duration: D(900), delay: D(150), ease: 'outCubic' });
    // мороз схватывает стекло от кромки к центру, стрелка вязнет и застывает
    await wait(350);
    goal = REST; idle = false;
    thawTo(0, 2600, 'outQuart');
    await moveTo(REST, 2600, 'outQuart');
    idle = true;
    animate(foot, { opacity: [0, 1], translateY: [8, 0], duration: D(700), ease: 'outCubic' });
    phase = 'ready';
    startWander();
    if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);

  addEventListener('resize', () => {
    // пока открыта клавиатура, окно Telegram сжимается: компас не перерисовываем рывком, его плавно ведёт fitKb
    if (phase !== 'ready' || busy || chs.length || kb || document.activeElement === input) return;
    layout();
  });

  // ---------- клавиатура (iPhone, в т.ч. браузер Telegram) ----------
  // экран не сжимается под клавиатурой, поэтому сами поднимаем вопрос, компас, поле и подсказку
  // в видимую часть (visualViewport): компас уменьшается, кнопку заменяет «→» на клавиатуре
  const vv = window.visualViewport, q = $('.lk-q'), kicker = $('.lk-kicker');
  let kb = false, kbRaf = 0, inTop = '', inH = '', kbA;
  const KB_MS = 460;
  // сдвиг и масштаб компаса задаём сами одной строкой: порядок «сдвиг, потом масштаб» важен
  const kbT = { y: 0, s: 1 };
  const moveFlock = (y, s, o) => {
    if (kbA) kbA.pause();
    const fl = [svg, iceCv, labs, fx];
    kbA = animate(kbT, { y, s, ...o, onUpdate: () => { const t = `translateY(${f(kbT.y)}px) scale(${kbT.s.toFixed(4)})`; fl.forEach((n) => { n.style.transform = t; }); } });
  };
  function fitKb() {
    kbRaf = 0;
    if (!vv || phase !== 'ready' || !document.contains(lock)) return;
    const hv = vv.height, top = vv.offsetTop, on = H - hv > 120;
    if (!on && !kb) return;
    if (on) {
      if (!kb) { inTop = input.style.top; inH = input.style.height; }
      kb = true; lock.classList.add('is-kb');
      const pad = 10, qs = 0.84, hq = q.offsetHeight * qs, ww = 72, mh = 26;
      const y0 = top + pad;
      const avail = top + hv - 8 - mh - ww - 12 - 10 - hq - y0;
      const s = clamp(avail / (2 * R), 0.42, 1);
      const cy2 = y0 + hq + 10 + s * R, wTop = cy2 + s * R + 12;
      const headTop = parseFloat(head.style.top), wordTop = parseFloat(word.style.top), footTop = parseFloat(foot.style.top);
      const o = { duration: D(KB_MS), ease: 'outCubic' };
      animate(head, { translateY: y0 - (headTop + q.offsetTop), ...o });
      animate(q, { scale: qs, ...o });
      animate(kicker, { opacity: 0, ...o, duration: D(240) });
      moveFlock(cy2 - cy, s, o);
      animate(word, { translateY: wTop - wordTop, ...o });
      animate(foot, { translateY: wTop + ww + 2 - footTop, ...o });
      if (!busy) animate(btn, { opacity: 0, ...o, duration: D(200) });
      input.style.top = f(wTop) + 'px'; input.style.height = ww + 'px';
    } else {
      kb = false; lock.classList.remove('is-kb');
      if (document.activeElement !== input) lock.style.height = '';
      const o = { duration: D(KB_MS), ease: 'outCubic' };
      animate([head, word, foot], { translateY: 0, ...o });
      animate(q, { scale: 1, ...o });
      animate(kicker, { opacity: 1, ...o });
      moveFlock(0, 1, o);
      if (!busy) animate(btn, { opacity: 1, ...o });
      input.style.top = inTop; input.style.height = inH;
    }
  }
  const kbLater = () => { if (!kbRaf) kbRaf = requestAnimationFrame(fitKb); };
  if (vv) { vv.addEventListener('resize', kbLater); vv.addEventListener('scroll', kbLater); }
  // на iOS клавиатура закрывается не сразу: сверяемся ещё раз после её анимации
  input.addEventListener('blur', () => setTimeout(kbLater, 350));
  input.addEventListener('focus', () => setTimeout(kbLater, 350));
})();
