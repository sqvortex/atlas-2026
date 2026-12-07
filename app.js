/* Путь друг к другу — карта. Анимации: anime.js v4 (lib/anime.umd.min.js). */
(() => {
  'use strict';
  const { animate, createTimeline, utils } = anime;
  const M = window.MAP;
  const NS = 'http://www.w3.org/2000/svg';
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- настройки ----------
  const CONFIG = {
    from: 'nn',               // нить идёт от Лизы (Нижний Новгород) к Владиславу (Минск): она приедет в Минск
    totalKm: 1077,            // по прямой, формула гаверсинуса (R = 6371 км): 1077,1 км
  };
  const CITY = { minsk: 'Минск', nn: 'Нижний Новгород' };
  const WHO = { minsk: 'Владислав', nn: 'Лиза' };
  const STOPS = [
    // photo — главная фотография месяца для виньетки перехода карта → остановка; без неё виньетка с названием месяца
    { month: 'Декабрь 2025', short: 'декабрь', name: 'Можно вернусь?', night: true },
    { month: 'Январь 2026', short: 'январь', name: 'Метель на остановке', photo: 'media/jan/stop.jpg' },
    { month: 'Февраль 2026', short: 'февраль', name: 'Безумно ценное время', night: true },
    { month: 'Март 2026', short: 'март', name: 'Каждый день вспоминал' },
    { month: 'Апрель 2026', short: 'апрель', name: 'Доброе утро в 7' },
    { month: 'Май 2026', short: 'май', name: 'Обнимаю одеяльце — подушку', night: true },
    { month: 'Июнь 2026', short: 'июнь', name: 'Дом в Майнкрафте', photo: 'media/jun/mc1.jpg' },
    // июль — сентябрь: одна глава «Туман» (stops/fog.js); на августе и сентябре нить не останавливается
    { month: 'Июль — сентябрь 2026', short: 'июль — сентябрь', name: 'Туман', fog: true, count: 'Остановки 8–10 из 12' },
    { month: 'Август 2026', short: 'август', name: 'Туман', fog: true, skip: true },
    { month: 'Сентябрь 2026', short: 'сентябрь', name: 'Туман', fog: true, skip: true },
    { month: 'Октябрь 2026', short: 'октябрь', name: 'Можно забронировать твоё время?' },
    { month: 'Ноябрь 2026', short: 'ноябрь', name: 'Первая ночь на звонке' },
  ];
  // смещение остановок поперёк прямой (км): тропинка петляет, в тумане — сбивается
  const OFFSET = [-30, 26, -24, 34, -12, 30, -22, 58, -52, 46, -16, 10];

  // ---------- элементы ----------
  const $ = (s) => document.querySelector(s);
  const app = $('#app'), svg = $('#map'), labelsEl = $('#labels'), fogCv = $('#fog');
  const kmCount = $('#kmCount'), scaleFill = document.querySelector('.scale__fill');
  const hudKm = $('#hudKm'), hudBar = $('#hudBar');
  const cardMonth = $('#cardMonth'), cardName = $('#cardName'), cardCount = $('#cardCount');
  const btnStart = $('#btnStart'), btnPrev = $('#btnPrev'), btnNext = $('#btnNext'), btnOverview = $('#btnOverview');
  const knotsEl = $('#knots'), btnOpen = $('#btnOpen');

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  // один форматтер на всё: toLocaleString создавал его заново в каждом кадре счётчика километров
  const NF = new Intl.NumberFormat('ru-RU');
  const fmt = (n) => NF.format(Math.round(n));

  // ---------- геометрия пути ----------
  const A = M.ends[CONFIG.from], B = M.ends[CONFIG.from === 'minsk' ? 'nn' : 'minsk'];
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
  const u = [dx / L, dy / L], nrm = [-u[1], u[0]];
  const at = (t, off) => [A[0] + u[0] * L * t + nrm[0] * off, A[1] + u[1] * L * t + nrm[1] * off];
  const stopT = STOPS.map((_, i) => 0.075 + i * (0.85 / 11));
  const stopPts = STOPS.map((_, i) => at(stopT[i], OFFSET[i]));

  // точки сплайна: старт, остановки, в тумане — петля между августом и сентябрём, финиш
  const pts = [A], stopIdx = [];
  stopPts.forEach((p, i) => {
    pts.push(p); stopIdx.push(pts.length - 1);
    if (i === 8) {
      const t = (stopT[8] + stopT[9]) / 2;
      pts.push(at(t + 0.012, -18), at(t + 0.004, -62), at(t - 0.022, -40), at(t + 0.02, -6));
    }
  });
  pts.push(B);

  function spline(p) {
    let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
    const segs = [];
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      const s = `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
      segs.push(s); d += s;
    }
    return { d, segs };
  }
  const route = spline(pts);

  // ---------- построение SVG ----------
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const defs = el('defs', {}, svg);
  const hatch = el('pattern', { id: 'hatch', patternUnits: 'userSpaceOnUse', width: 4, height: 2.2 }, defs);
  el('rect', { width: 4, height: 2.2, fill: '#D5E0E3' }, hatch);
  el('line', { x1: 0, y1: 1.1, x2: 4, y2: 1.1, stroke: '#7E97AB', 'stroke-width': .35 }, hatch);

  const g = (cls, parent = svg) => el('g', cls ? { class: cls } : {}, parent);
  el('rect', { class: 'water', x: -3000, y: -3000, width: M.w + 6000, height: M.h + 6000, fill: 'url(#hatch)' }, svg);
  M.land.forEach((d) => el('path', { class: 'land', d }, svg));
  el('path', { class: 'lake', d: M.lakes.join('') }, svg);
  el('path', { class: 'grat', d: M.grat.join('') }, svg);
  el('path', { class: 'region', d: M.regions.join('') }, svg);
  el('path', { class: 'border-halo', d: M.borders.join('') }, svg);
  el('path', { class: 'border', d: M.borders.join('') }, svg);
  const rw = (r) => (r <= 3 ? 1.9 : r <= 5 ? 1.4 : r <= 7 ? 1.05 : .7);
  const byRank = {};
  M.rivers.forEach((r) => { const k = rw(r.r); (byRank[k] = byRank[k] || []).push(r.d); });
  Object.keys(byRank).forEach((k) => el('path', { class: 'river', d: byRank[k].join(''), 'stroke-width': k }, svg));

  // маски: проявление нити и пунктира-плана
  const mkMask = (id) => {
    const m = el('mask', { id, maskUnits: 'userSpaceOnUse', x: -3000, y: -3000, width: M.w + 6000, height: M.h + 6000 }, defs);
    return el('path', { class: 'reveal', d: route.d }, m);
  };
  const planReveal = mkMask('planMask');
  const threadReveal = mkMask('threadMask');

  el('path', { class: 'plan', d: route.d, mask: 'url(#planMask)' }, svg);
  const threadShadow = el('path', { class: 'thread-shadow', d: route.d, mask: 'url(#threadMask)', transform: 'translate(0.6 0.9)' }, svg);
  const thread = el('path', { class: 'thread', d: route.d, mask: 'url(#threadMask)' }, svg);

  // игла: ушко на конце нити, остриё вперёд (в пикселях, масштаб 1/s)
  const needle = el('g', { class: 'needle' }, svg);
  const needleIn = el('g', {}, needle);
  el('path', { class: 'needle-body', d: 'M-3,-1.5 L18,-0.9 L27,0 L18,0.9 L-3,1.5 A1.5,1.5 0 0 1 -3,-1.5Z' }, needleIn);
  el('ellipse', { class: 'needle-eye', cx: 0.4, cy: 0, rx: 2.2, ry: 0.55 }, needleIn);
  needle.style.opacity = 0;

  // лист атласа для обзора: маска вне рамки, рамка, засечки
  const [px0, py0, px1, py1] = M.plate;
  const plateG = el('g', { class: 'plate' }, svg);
  el('path', { class: 'plate-mask', 'fill-rule': 'evenodd', d: `M-4000,-4000H${M.w + 4000}V${M.h + 4000}H-4000Z M${px0},${py0}V${py1}H${px1}V${py0}Z` }, plateG);
  const neatIn = el('rect', { class: 'neat', x: px0, y: py0, width: px1 - px0, height: py1 - py0, 'stroke-width': .8 }, plateG);
  const neatOut = el('rect', { class: 'neat', 'stroke-width': 1.4 }, plateG);
  const tickEls = M.ticks.map((t) => ({ t, line: el('line', { class: 'tick' }, plateG) }));

  // тестовый путь для длин
  const probe = el('path', { d: route.d, fill: 'none', stroke: 'none' }, svg);
  const TOTAL = probe.getTotalLength();
  const lenAtPt = [0];
  { let d = `M${pts[0][0]},${pts[0][1]}`; for (let i = 0; i < route.segs.length; i++) { d += route.segs[i]; probe.setAttribute('d', d); lenAtPt.push(probe.getTotalLength()); } probe.setAttribute('d', route.d); }
  // точки нити по длине — таблицей (stops/thread.js pathTable): probe.getPointAtLength на длинном пути был
  // самым дорогим вызовом в каждом кадре полёта камеры (замер: больше половины времени кадра)
  const ptAt = window.pathTable(route.d, lenAtPt).at;
  const stopLen = stopIdx.map((i) => lenAtPt[i]);
  const stopKm = stopT.map((t) => t * CONFIG.totalKm);
  [planReveal, threadReveal].forEach((p) => { p.style.strokeDasharray = `${TOTAL} ${TOTAL + 10}`; });

  const kmAtLen = (len) => {
    if (len <= 0) return 0;
    if (len <= stopLen[0]) return stopKm[0] * len / stopLen[0];
    for (let i = 1; i < stopLen.length; i++) if (len <= stopLen[i]) {
      const k = (len - stopLen[i - 1]) / (stopLen[i] - stopLen[i - 1]);
      return stopKm[i - 1] + k * (stopKm[i] - stopKm[i - 1]);
    }
    const k = (len - stopLen[11]) / (TOTAL - stopLen[11]);
    return stopKm[11] + k * (CONFIG.totalKm - stopKm[11]);
  };

  // ---------- подписи и маркеры (HTML, постоянный размер) ----------
  const labels = [];
  const addLabel = (cls, text, x, y, opt = {}) => {
    const n = document.createElement(opt.tag || 'div');
    n.className = 'lb ' + cls; if (text) n.textContent = text;
    labelsEl.appendChild(n);
    const o = { n, x, y, ax: opt.ax ?? 0, ay: opt.ay ?? -50, ox: opt.ox || 0, oy: opt.oy || 0, rot: opt.rot || 0, min: opt.min ?? 0, max: opt.max ?? 99, plate: opt.plate, clamp: !!opt.clamp, w: 0, lb: cls.startsWith('lb-') };
    labels.push(o); return o;
  };

  let sT = 1, sO = 0.3; // масштабы пути и обзора (px на км) — считаются в layout()

  M.clabels.forEach((c) => addLabel('lb-country', c.n, c.x, c.y, { ax: -50, min: .5, max: 1.6 }));
  M.rlabels.forEach((r) => addLabel('lb-river', r.n, r.x, r.y, { ax: -50, rot: r.a, min: .62 }));
  const endName = { [CONFIG.from]: A, [CONFIG.from === 'minsk' ? 'nn' : 'minsk']: B };
  M.cities.forEach((c) => {
    const near = Object.values(M.ends).some((e) => Math.hypot(e[0] - c.x, e[1] - c.y) < 22);
    if (near) return;
    addLabel('lb-city r' + c.r, c.n, c.x, c.y, { min: c.r >= 4 ? .9 : .62 });
  });
  // концы пути
  const endMk = [];
  Object.entries(M.ends).forEach(([k, e]) => {
    const m = addLabel('mk-end', '', e[0], e[1], { ax: -50, ay: -50 });
    endMk.push(m);
    const west = e[0] < (A[0] + B[0]) / 2;
    const lbl = addLabel('lb-end', '', e[0], e[1], { ax: west ? -20 : -100, ay: west ? 0 : -100, ox: west ? 0 : 6, oy: west ? 15 : -15, clamp: true });
    lbl.n.style.textAlign = west ? 'left' : 'right';
    lbl.n.innerHTML = west ? `${CITY[k]}<small>${WHO[k]}</small>` : `<small>${WHO[k]}</small>${CITY[k]}`;
  });
  // остановки
  const stopMk = STOPS.map((s, i) => {
    const p = stopPts[i];
    const side = Math.sign(OFFSET[i]) || 1;
    const mk = addLabel('mk-stop' + (s.fog ? ' is-fog' : '') + (s.skip ? ' is-skip' : ''), '', p[0], p[1], { tag: 'button', ax: -50, ay: -50 });
    mk.n.type = 'button'; mk.n.setAttribute('aria-label', `${s.month}: ${s.name}`);
    mk.n.innerHTML = '<i></i>';
    mk.n.addEventListener('click', (e) => { e.stopPropagation(); if (mode === 'travel') go(i); });
    const ml = addLabel('lb-month' + (s.fog ? ' is-fog' : '') + (s.skip ? ' is-skip' : ''), s.short, p[0] + nrm[0] * side * 17 / 1.08, p[1] + nrm[1] * side * 17 / 1.08, { ax: -50, ay: -50, min: .55 });
    return { mk, ml };
  });
  // засечки рамки
  const tickLabels = M.ticks.map((t) => {
    const x = t.e === 't' || t.e === 'b' ? t.v : (t.e === 'l' ? px0 : px1);
    const y = t.e === 'l' || t.e === 'r' ? t.v : (t.e === 't' ? py0 : py1);
    const o = addLabel('lb-tick', t.l, x, y, {
      ax: t.e === 'l' ? -100 : t.e === 'r' ? 0 : -50, ay: t.e === 't' ? -100 : t.e === 'b' ? 0 : -50,
      ox: t.e === 'l' ? -12 : t.e === 'r' ? 12 : 0, oy: t.e === 't' ? -12 : t.e === 'b' ? 12 : 0, max: 'o',
    });
    return o;
  });

  // ---------- камера ----------
  const cam = { x: (px0 + px1) / 2, y: (py0 + py1) / 2, s: 0.3 };
  let W = innerWidth, H = innerHeight, DPR = Math.min(devicePixelRatio || 1, 2), hudBottom = 0;
  const toScreen = (x, y) => [(x - cam.x) * cam.s + W / 2, (y - cam.y) * cam.s + H / 2];
  let overviewCam = { ...cam }, focus = { x: 0, y: 0 };

  function layout() {
    W = innerWidth; H = innerHeight;
    sT = Math.min(W, H * 0.75) / 340;
    // обзор: лист между заголовком и легендой
    const ib = document.querySelector('.intro').getBoundingClientRect();
    const lg = document.querySelector('.legend').getBoundingClientRect();
    const top = ib.bottom + 30, bottom = lg.top - 30;
    const pw = px1 - px0, ph = py1 - py0;
    sO = Math.min((Math.min(W, 640) - 64) / pw, Math.max(80, bottom - top) / ph);
    const cyScreen = (top + bottom) / 2;
    overviewCam = { x: (px0 + px1) / 2, y: (py0 + py1) / 2 - (cyScreen - H / 2) / sO, s: sO };
    hudBottom = document.querySelector('.hud').getBoundingClientRect().bottom;
    labels.forEach((o) => { o.w = 0; o.tf = ''; }); lastS = 0;
    // фокус пути: центр свободной от картуша области
    const card = document.querySelector('.card__inner').getBoundingClientRect();
    if (W >= 760) focus = { x: (W - 428) / 2 - W / 2, y: 0 };
    else focus = { x: 0, y: (70 + (H - card.height - 24)) / 2 - H / 2 };
    // рамка и засечки в единицах карты (постоянные пиксели при обзоре)
    const gap = 5 / sO, tl = 6 / sO;
    neatOut.setAttribute('x', px0 - gap); neatOut.setAttribute('y', py0 - gap);
    neatOut.setAttribute('width', px1 - px0 + gap * 2); neatOut.setAttribute('height', py1 - py0 + gap * 2);
    tickEls.forEach(({ t, line }) => {
      let a;
      if (t.e === 't') a = [t.v, py0, t.v, py0 - tl];
      else if (t.e === 'b') a = [t.v, py1, t.v, py1 + tl];
      else if (t.e === 'l') a = [px0, t.v, px0 - tl, t.v];
      else a = [px1, t.v, px1 + tl, t.v];
      line.setAttribute('x1', a[0]); line.setAttribute('y1', a[1]); line.setAttribute('x2', a[2]); line.setAttribute('y2', a[3]);
    });
    fogCv.width = Math.round(W * DPR * 0.5); fogCv.height = Math.round(H * DPR * 0.5);
    maskCv.width = fogCv.width; maskCv.height = fogCv.height;
  }

  let lastS = 0;
  function applyCam() {
    const vw = W / cam.s, vh = H / cam.s;
    svg.setAttribute('viewBox', `${cam.x - vw / 2} ${cam.y - vh / 2} ${vw} ${vh}`);
    // толщина нити и стежки в пикселях; пишем в стили только когда масштаб изменился
    // (при перелёте между остановками масштаб тот же — лишние записи заставляли браузер пересчитывать стили карты в каждом кадре)
    if (cam.s !== lastS) {
      lastS = cam.s;
      const tw = 2.6 / cam.s;
      thread.style.strokeWidth = tw; threadShadow.style.strokeWidth = tw;
      thread.style.strokeDasharray = `${7 / cam.s} ${3.6 / cam.s}`;
      threadReveal.style.strokeWidth = planReveal.style.strokeWidth = 14 / cam.s;
      plateG.style.opacity = Math.max(0, Math.min(1, (sO * 2.2 - cam.s) / (sO * 1.2)));
    }
    // в пути верхняя полоса под счётчиком километров свободна от подписей
    const hudLine = mode === 'travel' ? hudBottom + 12 : -1e9;
    for (const o of labels) {
      const [sx, sy] = toScreen(o.x, o.y);
      const min = o.min === 'o' ? 0 : o.min * sT, max = o.max === 'o' ? sO * 1.5 : o.max * sT;
      const outPlate = o.plate && cam.s < sO * 1.5 && (o.x < px0 + 40 || o.x > px1 - 40 || o.y < py0 + 20 || o.y > py1 - 20);
      const hide = outPlate || cam.s < min || cam.s > max || sx < -150 || sx > W + 150 || sy < -60 || sy > H + 60 || (o.lb && sy + o.oy < hudLine);
      if (o.hid !== hide) { o.hid = hide; o.n.classList.toggle('is-hidden', hide); }
      if (hide) continue;
      // подписи концов пути не уходят за край экрана: прижимаются внутрь
      let dx = 0;
      if (o.clamp) {
        if (!o.w) o.w = o.n.offsetWidth;
        const left = sx + o.ox + o.ax / 100 * o.w;
        if (left < 10) dx = 10 - left; else if (left + o.w > W - 10) dx = W - 10 - left - o.w;
      }
      const tf = `translate(${(sx + o.ox + dx).toFixed(1)}px,${(sy + o.oy).toFixed(1)}px) translate(${o.ax}%,${o.ay}%)${o.rot ? ` rotate(${o.rot}deg)` : ''}`;
      // anime.js тоже пишет transform маркерам (появление концов пути): сверяемся с тем, что стоит в стиле сейчас
      if (o.tf !== tf || o.n.style.transform !== o.tfs) { o.tf = tf; o.n.style.transform = tf; o.tfs = o.n.style.transform; }
    }
    placeNeedle();
    fogDirty = true;
  }

  // ---------- нить и игла ----------
  const state = { len: 0 };
  let current = -1, mode = 'overview';
  function placeNeedle() {
    const l = Math.max(0.5, Math.min(TOTAL, state.len));
    const p = ptAt(l), q = ptAt(Math.max(0, l - 2));
    const ang = Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI;
    needle.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${ang}) scale(${1.45 / cam.s}) translate(5 0)`);
  }
  // одна нить (stops/thread.js): игла карты — та же игла, что ведёт по остановкам.
  // Где она на экране: остриё и направление (1.45 px на единицу иглы, остриё в x = 27 + 5).
  function mapNeedle() {
    const l = Math.max(0.5, Math.min(TOTAL, state.len));
    const p = ptAt(l), q = ptAt(Math.max(0, l - 2));
    const a = Math.atan2(p.y - q.y, p.x - q.x), u = [Math.cos(a), Math.sin(a)];
    const [sx, sy] = toScreen(p.x, p.y);
    return { tip: [sx + u[0] * 46.4, sy + u[1] * 46.4], u };
  }
  // игла впивается в карту и уходит на лист остановки
  function needleAway() {
    if (window.THREAD) window.THREAD.origin = mapNeedle();
    needle.classList.add('is-away');
  }
  // игла снова выходит из карты: растёт из прокола у нити.
  // Картуш появляется только теперь, когда лист остановки уже ушёл (раньше он проступал сквозь текст сцены).
  // Остановка пройдена до конца — нить сразу ведёт к следующей, без паузы на пустой карте.
  function needleBack(done) {
    needle.classList.remove('is-away');
    sewMarker();
    const o = { k: 0 };
    animate(o, { k: 1, duration: REDUCE ? 0 : 520, ease: 'outCubic', onUpdate: () => needleIn.setAttribute('transform', `scale(${o.k.toFixed(3)} 1)`) });
    if (current >= 0 && current < STOPS.length) pulse(current);
    animate(cardEl, { opacity: 1, translateY: 0, duration: REDUCE ? 0 : 450, ease: 'outCubic' });
    if (done === true && mode === 'travel' && current >= 0 && current < STOPS.length - 1) setTimeout(() => { if (!document.querySelector('.stop')) go(current + 1); }, REDUCE ? 0 : 650);
    // ноябрь пройден: без кнопки нить сама дошивается до Минска, дальше — цифры года и небо (goFinale → openFinale)
    else if (done === true && mode === 'travel' && current === STOPS.length - 1 && window.FINALE) setTimeout(() => { if (!document.querySelector('.stop')) goFinale(); }, REDUCE ? 0 : 650);
  }
  const cardEl = document.querySelector('.card');
  // финал: игла уходит в карту, на небе её ведёт игла у звезды (stops/finale.js)
  function openFinale() {
    if (window.THREAD && !needle.classList.contains('is-away')) {
      const o = mapNeedle();
      window.THREAD.setTheme('');
      window.THREAD.placeAt(o.tip, o.u);
      needle.classList.add('is-away');
      window.THREAD.dive({ dur: 380 }).then(() => window.THREAD.hide());
    } else needle.classList.add('is-away');
    window.FINALE.open(needleBack);
  }
  function setLen(len) {
    state.len = len;
    threadReveal.style.strokeDashoffset = TOTAL - len;
    placeNeedle();
    const km = kmAtLen(len);
    hudKm.textContent = fmt(km);
    hudBar.style.width = (km / CONFIG.totalKm * 100).toFixed(2) + '%';
    stopMk.forEach((s, i) => s.mk.n.classList.toggle('is-passed', len >= stopLen[i] - 0.5));
  }

  // ---------- туман ----------
  const maskCv = document.createElement('canvas');
  const fctx = fogCv.getContext('2d'), mctx = maskCv.getContext('2d');
  const fogTex = makeFogTexture(256);
  let fogPattern = fctx.createPattern(fogTex, 'repeat');
  const fogBlobs = [
    { p: stopPts[7], r: 90 }, { p: stopPts[8], r: 120 }, { p: stopPts[9], r: 95 },
    { p: at((stopT[7] + stopT[8]) / 2, 10), r: 95 }, { p: at((stopT[8] + stopT[9]) / 2, -40), r: 105 },
  ];
  const fog = { density: 1 };
  // граница стран поверх тумана: отдельный чёткий слой (туман рисуется в половинном разрешении)
  const borderPath = new Path2D(M.borders.join(''));
  const bdCv = document.createElement('canvas'); bdCv.setAttribute('aria-hidden', 'true');
  bdCv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  fogCv.after(bdCv);
  const bctx = bdCv.getContext('2d');
  let bdKey = '';
  let fogDirty = true, fogEmpty = false;

  function makeFogTexture(N) {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N);
    const grid = (g) => { const a = new Float32Array(g * g); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
    const oct = [4, 8, 16, 32, 64].map((g) => ({ g, a: grid(g) }));
    const sm = (t) => t * t * (3 - 2 * t);
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      let v = 0, amp = 0.55, tot = 0;
      for (const o of oct) {
        const fx = xx / N * o.g, fy = yy / N * o.g;
        const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
        const i = (X, Y) => o.a[((Y % o.g) * o.g) + (X % o.g)];
        const a = i(x0, y0) + (i(x0 + 1, y0) - i(x0, y0)) * tx;
        const b = i(x0, y0 + 1) + (i(x0 + 1, y0 + 1) - i(x0, y0 + 1)) * tx;
        v += (a + (b - a) * ty) * amp; tot += amp; amp *= 0.5;
      }
      v /= tot;
      const al = Math.max(0, Math.min(1, (v - 0.32) / 0.5));
      const k = (yy * N + xx) * 4;
      img.data[k] = 240; img.data[k + 1] = 244; img.data[k + 2] = 244; img.data[k + 3] = Math.round(sm(al) * 255);
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  function drawFog(time) {
    const cw = fogCv.width, ch = fogCv.height, k = cw / W;
    // видим ли туман
    let any = false;
    for (const b of fogBlobs) {
      const [sx, sy] = toScreen(b.p[0], b.p[1]), r = b.r * cam.s * 1.4;
      if (sx + r > 0 && sx - r < W && sy + r > 0 && sy - r < H) { any = true; break; }
    }
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    // тумана не видно: холст чистим один раз, а не в каждом кадре (иначе браузер перерисовывал пустой слой постоянно)
    if (!any || fog.density <= 0.01) { if (!fogEmpty) { fctx.clearRect(0, 0, cw, ch); fogEmpty = true; } if (bdKey) { bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.clearRect(0, 0, bdCv.width, bdCv.height); bdKey = ''; } return; }
    fctx.clearRect(0, 0, cw, ch); fogEmpty = false;
    if (fogDirty) {
      mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, cw, ch);
      for (const b of fogBlobs) {
        const [sx, sy] = toScreen(b.p[0], b.p[1]); const r = b.r * cam.s * k * 1.35;
        const gr = mctx.createRadialGradient(sx * k, sy * k, 0, sx * k, sy * k, r);
        gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(.55, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        mctx.fillStyle = gr; mctx.fillRect(sx * k - r, sy * k - r, r * 2, r * 2);
      }
      fogDirty = false;
    }
    const tile = 150 * cam.s * k / 256;           // плитка шума ≈ 150 км
    const t = REDUCE ? 0 : time / 1000;
    const [ox, oy] = toScreen(0, 0);
    fctx.globalCompositeOperation = 'source-over';
    fctx.globalAlpha = 0.7; fctx.fillStyle = 'rgb(238,242,241)'; fctx.fillRect(0, 0, cw, ch);
    for (const [sp, al, sc] of [[6, 0.9, 1], [-4, 0.75, 1.7]]) {
      fctx.globalAlpha = al;
      fctx.setTransform(tile * sc, 0, 0, tile * sc, ox * k + t * sp * cam.s * k, oy * k + t * sp * 0.35 * cam.s * k);
      fctx.fillStyle = fogPattern; fctx.fillRect(-ox * k / (tile * sc) - 300, -oy * k / (tile * sc) - 300, cw / (tile * sc) + 600, ch / (tile * sc) + 600);
    }
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.globalAlpha = fog.density;
    fctx.globalCompositeOperation = 'destination-in';
    fctx.drawImage(maskCv, 0, 0);
    fctx.globalCompositeOperation = 'source-over'; fctx.globalAlpha = 1;
    drawBorderOverFog();
  }
  function drawBorderOverFog() {
    const key = cam.x + ',' + cam.y + ',' + cam.s + ',' + fog.density.toFixed(3) + ',' + W + ',' + H;
    if (key === bdKey) return;
    bdKey = key;
    const bw = Math.round(W * DPR), bh = Math.round(H * DPR);
    if (bdCv.width !== bw || bdCv.height !== bh) { bdCv.width = bw; bdCv.height = bh; }
    bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.clearRect(0, 0, bw, bh);
    if (fog.density <= 0.01) return;
    bctx.setTransform(cam.s * DPR, 0, 0, cam.s * DPR, (W / 2 - cam.x * cam.s) * DPR, (H / 2 - cam.y * cam.s) * DPR);
    bctx.lineJoin = 'round';
    bctx.globalAlpha = 0.34; bctx.strokeStyle = '#8FA2B6'; bctx.lineWidth = 8 / cam.s; bctx.setLineDash([]);
    bctx.stroke(borderPath);
    bctx.globalAlpha = 1; bctx.strokeStyle = '#1E2C40'; bctx.lineWidth = 1.6 / cam.s; bctx.setLineDash([9 / cam.s, 3 / cam.s, 2 / cam.s, 3 / cam.s]);
    bctx.stroke(borderPath);
    // оставить только там, где туман
    bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.setLineDash([]);
    bctx.globalAlpha = fog.density; bctx.globalCompositeOperation = 'destination-in';
    bctx.drawImage(maskCv, 0, 0, bw, bh);
    bctx.globalCompositeOperation = 'source-over'; bctx.globalAlpha = 1;
  }
  // карта целиком под непрозрачным листом (вход, письмо, остановка, финал, развилка): туман не рисуем.
  // Раньше он рисовался всё время и отнимал кадры у анимаций этих листов
  const opaque = (n) => !!n && !n.hidden && (n.style.opacity === '' || +n.style.opacity >= 0.999);
  const mapCovered = () => opaque(document.getElementById('lock')) || opaque(document.getElementById('intro'))
    || opaque(document.querySelector('.stop')) || opaque(document.getElementById('finale')) || opaque(document.getElementById('fork'));
  function fogLoop(time) { if (!mapCovered()) drawFog(time); requestAnimationFrame(fogLoop); }

  function fogTarget(i) { return i >= 10 ? 0.22 : i === 9 ? 0.6 : 1; }

  // ---------- полёт камеры ----------
  function flyTo(target, duration, ease = 'inOutCubic') {
    const from = { ...cam }, ls0 = Math.log(from.s), ls1 = Math.log(target.s);
    const o = { k: 0 };
    return animate(o, {
      k: 1, duration: REDUCE ? 0 : duration, ease,
      onUpdate: () => {
        const s = Math.exp(ls0 + (ls1 - ls0) * o.k);
        // центр интерполируем в экранной метрике, чтобы зум выглядел ровно
        const w = (1 / from.s - 1 / s) / ((1 / from.s - 1 / target.s) || 1);
        const kk = Math.abs(ls1 - ls0) > 0.01 ? w : o.k;
        cam.s = s; cam.x = from.x + (target.x - from.x) * kk; cam.y = from.y + (target.y - from.y) * kk;
        applyCam();
      },
    });
  }
  const camAtLen = (len) => { const p = ptAt(Math.max(0, Math.min(TOTAL, len))); return { x: p.x - focus.x / sT, y: p.y - focus.y / sT, s: sT }; };

  // ---------- переходы между остановками ----------
  let moving = null;
  function updateCard(i) {
    const s = STOPS[i];
    cardMonth.textContent = s.month; cardName.textContent = s.name; cardCount.textContent = s.count || `Остановка ${i + 1} из 12`;
    btnPrev.disabled = i <= 0; btnNext.disabled = i >= STOPS.length - 1 && !window.FINALE;
    btnOpen.hidden = !(window.STOP_PAGES && window.STOP_PAGES[i]); btnOpen.textContent = 'Открыть остановку';
    [...knotsEl.children].forEach((li, j) => { li.classList.toggle('is-passed', j <= i); li.classList.toggle('is-current', j === i); });
    stopMk.forEach((m, j) => m.mk.n.classList.toggle('is-current', j === i));
  }
  function pulse(i) {
    if (REDUCE) return;
    const ring = stopMk[i].mk.n.querySelector('i');
    animate(ring, { scale: [1, 3.4], opacity: [0.7, 0], duration: 1300, ease: 'outQuart' });
  }
  function go(i) {
    if (i >= STOPS.length && window.FINALE) { if (current >= STOPS.length) openFinale(); else goFinale(); return; }
    // август и сентябрь внутри главы «Туман»: нить идёт сквозь туман без остановки
    while (i >= 0 && i < STOPS.length && STOPS[i].skip) i += i > current ? 1 : -1;
    if (i < 0 || i >= STOPS.length || i === current) return;
    if (moving) moving.pause();
    const from = state.len, to = stopLen[i], dist = Math.abs(to - from);
    const prev = current; current = i;
    // карточка сразу говорит, куда едем: текст меняется в начале пути, без мигания; движется только нить
    utils.set([cardName, cardMonth, cardCount], { opacity: 1, translateY: 0 });
    updateCard(i);
    const dur = REDUCE ? 0 : Math.min(2600, 700 + dist * 6.2);
    animate(fog, { density: fogTarget(i), duration: REDUCE ? 0 : 1800, ease: 'inOutSine' });
    const o = { len: from };
    moving = animate(o, {
      len: to, duration: dur, ease: 'inOutSine',
      onUpdate: () => { setLen(o.len); Object.assign(cam, camAtLen(o.len)); applyCam(); },
      onComplete: () => { moving = null; pulse(i); },
    });
  }

  // финал: нить дошивается от ноября до Минска (её приезд), дальше — небо со звездой (stops/finale.js)
  function goFinale() {
    if (moving) moving.pause();
    const from = state.len, dist = Math.abs(TOTAL - from);
    current = STOPS.length;
    animate(cardName, { opacity: [1, 0], translateY: [0, -6], duration: 180, ease: 'inQuad' });
    animate([cardMonth, cardCount], { opacity: [1, 0.25], duration: 180 });
    animate(fog, { density: fogTarget(current), duration: REDUCE ? 0 : 1800, ease: 'inOutSine' });
    const o = { len: from };
    moving = animate(o, {
      len: TOTAL, duration: REDUCE ? 0 : Math.min(3200, 900 + dist * 6.2), ease: 'inOutSine',
      onUpdate: () => { setLen(o.len); Object.assign(cam, camAtLen(o.len)); applyCam(); },
      onComplete: () => {
        moving = null;
        cardMonth.textContent = '1 января 2027'; cardName.textContent = 'Минск'; cardCount.textContent = 'Финал';
        btnPrev.disabled = false; btnNext.disabled = false;
        btnOpen.hidden = false; btnOpen.textContent = 'Открыть небо';
        [...knotsEl.children].forEach((li) => { li.classList.add('is-passed'); li.classList.remove('is-current'); });
        stopMk.forEach((m) => m.mk.n.classList.remove('is-current'));
        animate(cardName, { opacity: [0, 1], translateY: [8, 0], duration: 420, ease: 'outCubic' });
        animate([cardMonth, cardCount], { opacity: 1, duration: 300 });
        setTimeout(openFinale, REDUCE ? 0 : 700);
      },
    });
  }

  // ---------- режимы ----------
  function showOverviewUI(show) {
    const intro = document.querySelector('.intro'), legend = document.querySelector('.legend');
    const travel = [document.querySelector('.card'), document.querySelector('.hud'), btnOverview];
    if (show) {
      animate(travel, { opacity: 0, translateY: (el) => (el.classList.contains('card') ? 24 : 0), duration: 300, ease: 'inQuad' });
      animate([intro, legend], { opacity: [0, 1], translateY: [10, 0], duration: 600, delay: utils.stagger(80, { start: 500 }), ease: 'outCubic' });
    } else {
      animate([intro, legend], { opacity: 0, translateY: (el) => (el === intro ? -12 : 12), duration: 450, ease: 'inQuad' });
      animate(travel, { opacity: 1, translateY: 0, duration: 600, delay: utils.stagger(90, { start: 900 }), ease: 'outCubic' });
    }
  }

  function startTravel() {
    if (mode === 'travel') return;
    mode = 'travel'; app.classList.remove('is-overview'); app.classList.add('is-travel');
    showOverviewUI(false);
    animate(needle, { opacity: 1, duration: 500, delay: 700 });
    const resumeTo = current < 0 ? 0 : current;
    const startLen = state.len;
    flyTo(camAtLen(startLen), REDUCE ? 0 : 1200).then(() => {
      if (current < 0) go(0);
      else { updateCard(resumeTo); animate(cardName, { opacity: 1, translateY: 0, duration: 1 }); }
    });
  }
  function backToOverview() {
    if (mode !== 'travel') return;
    if (moving) { moving.pause(); moving = null; }
    mode = 'overview'; app.classList.add('is-overview'); app.classList.remove('is-travel');
    btnStart.textContent = 'Продолжить путь';
    animate(needle, { opacity: 0, duration: 300 });
    showOverviewUI(true);
    flyTo(overviewCam, REDUCE ? 0 : 1500);
  }

  // ---------- управление ----------
  // перед полётом игла (stops/guide.js) выходит из кнопки и протыкает Нижний Новгород
  let starting = false;
  // 07.12: пока титул проявляется, невидимую кнопку не нажать: путь начинается только с экрана «1 077 км — Начать путь»
  const begin = () => { if (starting || mode === 'travel' || +getComputedStyle(btnStart).opacity < 0.9 || document.getElementById('intro')) return; starting = true; (window.GUIDE ? window.GUIDE.sew() : Promise.resolve()).then(() => { starting = false; startTravel(); }); };
  btnStart.addEventListener('click', begin);
  btnOpen.addEventListener('click', () => {
    if (moving) return;   // карточка уже показывает следующую остановку, но нить ещё в пути
    if (current >= STOPS.length && window.FINALE) { openFinale(); return; }
    const p = window.STOP_PAGES && window.STOP_PAGES[current];
    if (p && !opening) openStop(current, p);
  });

  // ---------- карта → остановка: маркер разрастается в виньетку, виньетка раскрывается в лист ----------
  // Игла карты протыкает бумагу у маркера, маркер растёт в круглую виньетку с главной фотографией месяца
  // (большое перемещение, inOutCubic), виньетка раскрывается в лист. Назад лист сворачивается в маркер,
  // и маркер зашивается нитью (sewMarker).
  let opening = false, openMk = null;
  const mkCenter = (i) => { const r = stopMk[i].mk.n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function openStop(i, p) {
    opening = true;
    animate(cardEl, { opacity: 0, translateY: 12, duration: REDUCE ? 0 : 300, ease: 'inQuad' });
    // игла карты уходит в бумагу (одна игла: дальше её на листе нет)
    if (window.THREAD) {
      const o = mapNeedle();
      window.THREAD.setTheme(''); window.THREAD.placeAt(o.tip, o.u);
      window.THREAD.dive({ dur: 320 }).then(() => window.THREAD.hide());
    }
    needle.classList.add('is-away');
    const mk = stopMk[i].mk.n; openMk = mk; mk.classList.add('is-open');
    if (REDUCE) { opening = false; p.open(needleBack); return; }
    const s = STOPS[i], c0 = mkCenter(i);
    const R = Math.round(Math.min(W * 0.36, H * 0.24, 170)), cx = W / 2, cy = H * 0.46;
    const v = document.createElement('div');
    v.className = 'vignette' + (s.photo ? ' has-photo' : '') + (s.night ? ' is-night' : '') + (s.fog ? ' is-fog' : '');
    v.style.width = v.style.height = R * 2 + 'px';
    if (s.photo) v.style.backgroundImage = `url(${s.photo})`;
    else v.innerHTML = `<span>${s.short}</span>`;
    v.setAttribute('aria-hidden', 'true');
    document.body.appendChild(v);
    const s0 = 11 / (R * 2);
    utils.set(v, { translateX: c0[0] - R, translateY: c0[1] - R, scale: s0 });
    const grow = () => animate(v, { translateX: cx - R, translateY: cy - R, scale: 1, duration: 1100, ease: 'inOutCubic' }).then(() => {
      // виньетка раскрывается в лист: лист проступает из её круга, фото тает поверх
      window.StopKit.nextFx = {
        open(root) {
          const hyp = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4, o = { r: R };
          const clip = () => { root.style.clipPath = `circle(${o.r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`; };
          clip();
          animate(o, { r: hyp, duration: 900, ease: 'inOutCubic', onUpdate: clip, onComplete: () => { root.style.clipPath = ''; } });
          animate(v, { opacity: 0, scale: 1.06, duration: 450, delay: 200, ease: 'inQuad', onComplete: () => v.remove() });
        },
        close(root) {
          // лист сворачивается в маркер: круг сжимается к точке месяца на карте
          const c1 = mkCenter(i), hyp = Math.hypot(W, H), o = { r: hyp, x: W / 2, y: H / 2 };
          const clip = () => { root.style.clipPath = `circle(${o.r.toFixed(1)}px at ${o.x.toFixed(1)}px ${o.y.toFixed(1)}px)`; };
          clip();
          return animate(o, { r: 4, x: c1[0], y: c1[1], duration: 1000, ease: 'inOutCubic', onUpdate: clip });
        },
      };
      opening = false;
      p.open(needleBack);
    });
    setTimeout(grow, 260);
  }
  // маркер «зашивается»: игла выходит, нить спиралью заливает пустой маркер
  function sewMarker() {
    const mk = openMk; openMk = null;
    if (!mk) return;
    if (REDUCE) { mk.classList.remove('is-open'); return; }
    const sv = document.createElementNS(NS, 'svg');
    sv.setAttribute('class', 'mk-sew'); sv.setAttribute('viewBox', '-6 -6 12 12');
    let d = '';
    for (let k = 0; k <= 60; k++) { const t = k / 60, a = t * Math.PI * 2 * 3.2, r = 4.4 * (1 - t); d += (k ? 'L' : 'M') + (Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2); }
    const path = el('path', { d }, sv);
    mk.appendChild(sv);
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len} ${len}`; path.style.strokeDashoffset = len;
    animate(path, { strokeDashoffset: [len, 0], duration: 750, delay: 120, ease: 'outCubic', onComplete: () => { mk.classList.remove('is-open'); sv.remove(); } });
  }
  btnOverview.addEventListener('click', backToOverview);
  btnPrev.addEventListener('click', () => go(current - 1));
  btnNext.addEventListener('click', () => go(current + 1));
  STOPS.forEach((s, i) => {
    const li = document.createElement('li'); if (s.fog) li.classList.add('is-fog'); if (s.skip) li.classList.add('is-skip');
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${s.month}: ${s.name}`);
    b.addEventListener('click', () => go(i)); li.appendChild(b); knotsEl.appendChild(li);
  });
  addEventListener('keydown', (e) => {
    if (document.querySelector('.stop')) return;
    if (mode !== 'travel') { if (e.key === 'Enter' && document.activeElement === document.body) begin(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(current + 1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(current - 1);
    if (e.key === 'Escape') backToOverview();
  });
  let swipe = null;
  app.addEventListener('pointerdown', (e) => { if (mode === 'travel' && !e.target.closest('button')) swipe = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  app.addEventListener('pointerup', (e) => {
    if (!swipe) return;
    const ddx = e.clientX - swipe.x, ddy = e.clientY - swipe.y; swipe = null;
    const big = Math.abs(ddx) > Math.abs(ddy) ? ddx : ddy;
    if (Math.abs(big) > 40) go(current + (big < 0 ? 1 : -1));
  });
  let wheelLock = 0;
  app.addEventListener('wheel', (e) => {
    if (mode !== 'travel') return;
    const now = performance.now(); if (now < wheelLock || Math.abs(e.deltaY) < 8) return;
    wheelLock = now + 900; go(current + (e.deltaY > 0 ? 1 : -1));
  }, { passive: true });

  addEventListener('resize', () => {
    layout();
    if (mode === 'overview') Object.assign(cam, overviewCam); else Object.assign(cam, camAtLen(state.len));
    applyCam();
  });

  // ---------- бумажное зерно ----------
  (() => {
    const c = document.createElement('canvas'); c.width = c.height = 220;
    const x = c.getContext('2d'), img = x.createImageData(220, 220);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 200 + Math.random() * 55; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 4; img.data[i + 3] = 26;
    }
    x.putImageData(img, 0, 0);
    document.querySelector('.grain').style.backgroundImage = `url(${c.toDataURL()})`;
  })();

  // ---------- шкала легенды ----------
  {
    const tg = document.querySelector('.scale__ticks');
    for (let i = 0; i <= 10; i++) el('line', { x1: i * 30, x2: i * 30, y1: i % 5 ? 4 : 0, y2: 8 }, tg);
  }

  // ---------- старт ----------
  layout();
  Object.assign(cam, overviewCam);
  setLen(0);
  planReveal.style.strokeDashoffset = TOTAL;
  applyCam();
  requestAnimationFrame(fogLoop);

  const intro = document.querySelector('.intro'), legend = document.querySelector('.legend');
  utils.set([intro, legend, btnStart], { opacity: 0 });
  utils.set(endMk.map((m) => m.n), { scale: 0 });
  const cnt = { v: 0, p: 0 };
  // титул ждёт входа по слову (stops/lock.js), чтобы проиграться, когда лист раскроется
  const tl = createTimeline({ defaults: { ease: 'outCubic' }, autoplay: false });
  tl.add(intro, { opacity: [0, 1], translateY: [14, 0], duration: REDUCE ? 0 : 1100 }, 200)
    .add(legend, { opacity: [0, 1], duration: REDUCE ? 0 : 700 }, 500)
    .add(endMk[CONFIG.from === 'minsk' ? 0 : 1].n, { scale: [0, 1], duration: REDUCE ? 0 : 600, ease: 'outBack(2)' }, 700)
    .add(cnt, {
      v: CONFIG.totalKm, p: 1, duration: REDUCE ? 0 : 2600, ease: 'inOutQuart',
      onUpdate: () => {
        kmCount.textContent = fmt(cnt.v);
        scaleFill.setAttribute('width', (cnt.p * 300).toFixed(1));
        planReveal.style.strokeDashoffset = TOTAL * (1 - cnt.p);
      },
    }, 900)
    .add(endMk[CONFIG.from === 'minsk' ? 1 : 0].n, { scale: [0, 1], duration: REDUCE ? 0 : 600, ease: 'outBack(2)' }, 3300)
    .add(btnStart, { opacity: [0, 1], translateY: [8, 0], duration: REDUCE ? 0 : 600 }, 3500);
  (window.LOCK_GATE || Promise.resolve()).then(() => tl.play());
})();
