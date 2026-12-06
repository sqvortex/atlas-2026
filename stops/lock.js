/* Вход «Компас ищет её»: под стеклом компаса карта, Минск в центре, Нижний Новгород у края.
   С каждой верной буквой стрелка поворачивается ближе к Нижнему, на ошибке уходит в сторону,
   на слове встаёт точно на её город, и от Минска к нему прошивается красная нить.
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
  let W, H, cx, cy, R, K, needleG, shadowG, herG, herDot, herLab, pulse, route, routeLen;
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
    R = clamp(Math.min(W * 0.42, (H - hh - fh - wh - 150) / 2), 112, 220);
    cx = W / 2;
    cy = clamp(H * 0.46, hh + R + 70, H - R - fh - wh - 70);
    head.style.top = f(cy - R - 34 - hh) + 'px';
    word.style.top = f(cy + R + 26) + 'px';
    foot.style.top = f(cy + R + 26 + wh + 26) + 'px';
    input.style.top = f(cy - R) + 'px'; input.style.height = f(2 * R + wh + 40) + 'px';
    svg.style.transformOrigin = `${f(cx)}px ${f(cy)}px`;
    K = (R * 0.7) / NN.km;   // Нижний — на 0.7 радиуса
    draw();
  }

  function draw() {
    svg.textContent = '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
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
      const g = el('g', { class: cls, transform: `translate(${p.map(f)})` }, svg);
      const dot = el('circle', { class: 'lk-city-dot', r: cls.includes('her') ? 4.6 : 3.2 }, g);
      const lab = el('text', { class: 'lk-city-lab', x: dx, y: dy, 'text-anchor': anc }, g); lab.textContent = name;
      return { g, dot, lab };
    };
    const ms = pt(MOSCOW);
    city(ms, 'lk-city lk-city--mos', 'Москва', 4, 21, 'middle');
    const fs = Math.max(13, R * 0.085);
    const her = city(nn, 'lk-city lk-city--her', 'Нижний Новгород', 6, -fs * 0.95, 'end');
    herG = her.g; herDot = her.dot; herLab = her.lab;
    herLab.setAttribute('font-size', f(fs));
    pulse = el('circle', { class: 'lk-pulse', cx: nn[0], cy: nn[1], r: 5, opacity: 0 }, svg);
    const mn = el('text', { class: 'lk-city-lab lk-city-lab--me', x: cx + R * 0.05, y: cy + R * 0.06 + 16, 'text-anchor': 'start' }, svg); mn.textContent = 'Минск';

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

  // ---------- движение стрелки ----------
  let moveA, trA, wander, idle = true, goal = 0;
  const moveTo = (T, ms, ease) => { if (moveA) moveA.pause(); return new Promise((r) => { moveA = animate(st, { base: T, duration: D(ms), ease, onUpdate: setNeedle, onComplete: () => r() }); }); };
  const tremble = (amp, ms = 700) => { if (trA) trA.pause(); trA = animate(st, { tr: [{ to: amp }, { to: -amp * 0.8 }, { to: amp * 0.55 }, { to: -amp * 0.35 }, { to: amp * 0.15 }, { to: 0 }], duration: D(ms), ease: 'inOutSine', onUpdate: setNeedle }); };
  // в покое стрелка чуть гуляет вокруг цели
  const startWander = () => { clearInterval(wander); if (REDUCE) return; wander = setInterval(() => { if (idle) moveTo(goal + (Math.random() - 0.5) * 9, 1700, 'inOutSine'); }, 1900); };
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
    const p = prefix(v);
    const near = st.base - ((st.base % 360) + 360) % 360;   // не крутиться лишний круг
    if (!v.length) { warm(0); settle(near, 1200, 'outElastic(1, .5)'); return; }
    if (!p.broken) { warm(p.k); tremble(Math.max(1.5, 7 - p.k * 0.8)); settle(near + B * p.k / 7, 1300, 'outElastic(1, .45)'); }
    else { warm(0); tremble(12, 900); settle(near + 150 + Math.random() * 90, 1500, 'outElastic(1, .6)'); }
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
    if (r) { busy = true; input.readOnly = true; setTimeout(() => success(r === 'e'), D(420)); }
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
    if (!blink) blink = animate(caret, { opacity: [1, 0.12], duration: 600, loop: true, alternate: true, ease: 'inOutSine', autoplay: false });
    utils.set(caret, { opacity: 1 }); if (!REDUCE) blink.play();
  });
  input.addEventListener('blur', () => { if (blink) blink.pause(); utils.set(caret, { opacity: 0 }); });

  // неверно: стрелку сбивает, буквы осыпаются, без красных ошибок
  async function wrong() {
    busy = true; attempts++;
    setMsg(attempts >= 3 ? 'Запомни: через ё' : attempts === 2 ? 'Тоже нет. Подумай ещё' : 'Нет, не так. Попробуй ещё раз');
    tremble(14, 600); warm(0);
    settle(st.base + 330 + Math.random() * 60, 1700, 'outElastic(1, .5)');
    const all = chs.splice(0);
    await play(all, { opacity: 0, translateY: 8, rotate: () => (Math.random() - 0.5) * 20, duration: D(300), delay: stagger(D(35), { from: 'last' }), ease: 'inQuad' });
    all.forEach((s) => s.remove());
    input.value = '';
    busy = false;
    input.focus();
  }

  async function success(viaE) {
    input.blur(); utils.set(caret, { opacity: 0 });
    remember();
    animate(btn, { opacity: 0, duration: D(300) });
    if (!viaE) setMsg('');
    clearInterval(wander); idle = false;
    const T = B + 360 * Math.round((st.base - B) / 360);
    tremble(3, 500); warm(7);
    await moveTo(T, 1700, 'outElastic(1, .35)');
    // нить прошивается от Минска к её городу, город загорается
    herG.classList.add('is-found');
    route.style.visibility = '';
    const o = { p: 0 };
    await play(o, { p: 1, duration: D(1100), ease: 'inOutSine', onUpdate: () => { route.style.strokeDasharray = `${f(routeLen * o.p)} ${f(routeLen + 20)}`; } });
    route.style.strokeDasharray = '';
    route.classList.add('is-sewn');
    animate(herDot, { scale: [1, 1.7, 1], duration: D(700), ease: 'outBack(3)' });
    animate(herLab, { translateY: [6, 0], opacity: [0.6, 1], duration: D(600), ease: 'outCubic' });
    animate(pulse, { r: [5, R * 0.3], opacity: [0.9, 0], duration: D(1200), ease: 'outCubic' });
    if (viaE) {
      const e = chs.find((s) => s.dataset.c === 'е' || s.dataset.c === 'Е');
      if (e) {
        const knots = [0, 1].map((k) => { const i = document.createElement('i'); i.className = `lk-knot lk-knot--${k}`; e.appendChild(i); return i; });
        await play(knots, { scale: [0, 1], opacity: [0, 1], duration: D(520), delay: stagger(D(170)), ease: 'outBack(3)' });
      }
      setMsg('Через ё, котёнок');
      await wait(1900);
    } else {
      await wait(1100);
    }
    // одна нить (stops/thread.js): из Нижнего на компасе выходит игла и уводит нить в нитку конверта
    sewOut();
    phase = 'open';
    lock.classList.add('is-open');
    // компас уходит, лист растворяется, под ним карта
    animate([head, word, foot], { opacity: 0, translateY: 10, duration: D(500), ease: 'inQuad' });
    animate(svg, { scale: 1.12, opacity: 0, duration: D(1300), delay: D(250), ease: 'inCubic' });
    setTimeout(release, D(500));
    await play(lock, { opacity: 0, duration: D(1100), delay: D(500), ease: 'inQuad' });
    lock.remove();
  }

  // игла выходит из её города на компасе, ведёт нить к кончику нитки на конверте и уходит в него
  async function sewOut() {
    const TH = window.THREAD; if (!TH) return;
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
  st.base = -200; setNeedle();
  utils.set(svg, { opacity: 0 });

  const go = async () => {
    layout(); setNeedle();
    animate(svg, { opacity: [0, 1], scale: [0.94, 1], duration: D(900), ease: 'outCubic' });
    await moveTo(0, 2000, 'outElastic(1, .4)');
    animate(head, { opacity: [0, 1], translateY: [12, 0], duration: D(900), ease: 'outCubic' });
    animate(foot, { opacity: [0, 1], translateY: [8, 0], duration: D(700), delay: D(400), ease: 'outCubic' });
    phase = 'ready';
    startWander();
    if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);

  addEventListener('resize', () => {
    if (phase !== 'ready' || busy || chs.length) return;
    layout();
  });
})();
