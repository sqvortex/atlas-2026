/* Финал «Небо над Минском».
   С карты (после ноября) сначала мост: 5 карточек с цифрами года, листаются сами (~18 с), тап — следующая.
   До полуночи 1.01.2027 (UTC+3) — намётка звезды и отсчёт. В полночь в центре звезды мерцает узелок:
   Лиза касается неба, и игла зашивает звезду гладью у неё на глазах. Дальше — письмо.
   Письмо: без файлов — текст на бумаге; с файлами из media/final/letter.js — фото письма от руки и голос.
   Проверка без ожидания: ?star=after (уже полночь), ?star=now (полночь через 6 секунд). */
(() => {
  'use strict';
  const { animate, createTimeline } = anime;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const MIDNIGHT = new Date('2027-01-01T00:00:00+03:00').getTime(); // одна полночь для Минска и Нижнего Новгорода
  const q = (location.search.match(/[?&]star=(\w+)/) || [])[1];
  const T0 = Date.now();
  // ВРЕМЕННО для просмотра финала (просьба Владислава 04.12): true = будто уже наступил Новый год.
  // Перед отправкой Лизе вернуть false, тогда снова будет отсчёт до полуночи.
  const PREVIEW_NIGHT = true;
  const target = q === 'after' || (PREVIEW_NIGHT && q !== 'now') ? T0 - 1000 : q === 'now' ? T0 + 6000 : MIDNIGHT;
  const isNight = () => Date.now() >= target;

  const LETTER = {
    hi: 'Котёнок,',
    body: [
      'год назад, 19 декабря, ты написала «можно вернусь?». Я пустил. Кажется, это лучшее, что я сделал за весь год.',
      'Потом было много всего. Метель, в которой ты заблудилась, а я не спал. Ночь в феврале, когда я написал, что время с тобой — безумно ценное время. Это до сих пор так. Твои «доброго утра», ради которых я просыпался в семь. «Две Беларуси вдоль» между нами.',
      'Был и туман. Восемьдесят дней тишины. Я не буду делать вид, что их не было. Мы их прошли, и первой «привет» написала ты. Спасибо тебе за это.',
      'Ты сказала, что изменилась и что я должен был это увидеть. Я увидел. Ты правда теперь сама можешь меня развеселить. И делаешь это каждый день, даже после тринадцати часов смены.',
      'А потом была ночь 16 ноября, когда мы впервые уснули на звонке. С тех пор я не могу засыпать без тебя.',
      'В прошлый Новый год тебе было не с кем праздновать. В этот раз ты не одна.',
      'Нить на этой карте тянется от Нижнего до Минска, и последний кусочек ещё не дошит. Его дошьёшь ты, когда приедешь. Фейерверки, шарики и огромного медведя я помню.',
      'С Новым годом, малыха. Я тебя люблю.',
    ],
    sign: 'Владик',
  };

  // Цифры года — только проверенные: Конспект\*.md, «Итоговая таблица.md», app.js (1 077 км по гаверсинусу).
  // 31 044 — сообщения в экспортах Telegram 19.12.2025 16:07 – 23.11.2026 17:14 (UTC+3), без дублей по id+дате.
  const FACTS = [
    { n: 1077, unit: 'км', cap: 'от Нижнего Новгорода до&nbsp;Минска по&nbsp;прямой', photo: 'media/final/zakat.jpg', r: -3 },
    { n: 31044, unit: 'сообщения', cap: 'с 19 декабря 2025 по&nbsp;23&nbsp;ноября 2026', photo: 'media/final/leto.jpg', r: 2.5 },
    { n: 34, unit: '«доброго утра»', cap: 'только в&nbsp;апреле. Я&nbsp;просыпался в&nbsp;семь, чтобы их&nbsp;написать' },
    { n: 80, unit: 'дней тумана', cap: 'с 12 июля по&nbsp;30&nbsp;сентября. Первой «привет» написала ты' },
    { t: '8 ч 2 мин', unit: 'на звонке', cap: 'самый длинный разговор, 17&nbsp;ноября', photo: 'media/final/sviter.jpg', r: -2 },
  ];
  const BRIDGE_STEP = 3600;
  const fmtN = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');

  const el = (t, a, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; };
  const grainURL = () => {
    const c = document.createElement('canvas'); c.width = c.height = 220;
    const x = c.getContext('2d'), img = x.createImageData(220, 220);
    for (let i = 0; i < img.data.length; i += 4) { const v = 200 + Math.random() * 55; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 4; img.data[i + 3] = 26; }
    x.putImageData(img, 0, 0); return c.toDataURL();
  };

  let root = null, ui = null;

  function build() {
    root = document.createElement('div');
    root.id = 'finale'; root.hidden = true; root.tabIndex = -1;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'fnH');
    root.innerHTML = `
      <div class="fn-grain" aria-hidden="true"></div>
      <canvas class="fn-snow" aria-hidden="true"></canvas>
      <button class="fn-close" type="button" aria-label="Вернуться к карте"><svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button>
      <section class="fn-bridge" hidden aria-live="polite">
        <div class="fn-bcards"></div>
        <ol class="fn-bdots" aria-hidden="true">${FACTS.map(() => '<li></li>').join('')}</ol>
      </section>
      <main class="fn-page">
        <header class="fn-head"><h1 id="fnH"></h1><p class="fn-sub"></p></header>
        <div class="fn-sky"><svg viewBox="-210 -210 420 420" aria-hidden="true"></svg></div>
        <footer class="fn-foot" aria-live="polite"></footer>
      </main>
      <div class="fn-letter" aria-hidden="true">
        <div class="fn-veil"></div>
        <article class="fn-sheet" role="document" aria-label="Письмо">
          <div class="fn-grain" aria-hidden="true"></div>
          <div class="fn-lmedia"></div>
          <p class="fn-hi">${LETTER.hi}</p>
          <div class="fn-lvoice"></div>
          ${LETTER.body.map((p) => `<p>${p}</p>`).join('')}
          <p class="fn-sign">${LETTER.sign}</p>
          <button class="fn-sheet-close" type="button">Закрыть письмо</button>
        </article>
      </div>`;
    document.body.appendChild(root);
    const g = grainURL();
    root.querySelectorAll('.fn-grain').forEach((n) => { n.style.backgroundImage = `url(${g})`; });

    const svg = root.querySelector('.fn-sky svg');
    const R = 190;
    el('circle', { r: R + 8, class: 'fn-rim2' }, svg);
    el('circle', { r: R, class: 'fn-rim' }, svg);
    [38, 76, 114, 152].forEach((r) => el('circle', { r, class: 'fn-grat' }, svg));
    for (let h = 0; h < 24; h += 2) {
      const a = h / 24 * Math.PI * 2 - Math.PI / 2;
      el('line', { x1: Math.cos(a) * 20, y1: Math.sin(a) * 20, x2: Math.cos(a) * R, y2: Math.sin(a) * R, class: 'fn-grat' }, svg);
      el('text', { x: Math.cos(a) * (R + 18), y: Math.sin(a) * (R + 18) + 3, 'text-anchor': 'middle', class: 'fn-deg' }, svg).textContent = h + 'ʰ';
    }
    // звёзды: постоянный рисунок (сид 2026), размер — как звёздная величина
    let s = 2026; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 230; i++) {
      const r = Math.sqrt(rnd()) * (R - 6), a = rnd() * Math.PI * 2, m = rnd();
      const x = Math.cos(a) * r, y = Math.sin(a) * r; if (Math.hypot(x, y) < 66) continue;
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: m > .97 ? 2.2 : m > .85 ? 1.4 : m > .55 ? .9 : .55, class: 'fn-st', opacity: m > .55 ? 1 : .6 }, svg);
    }

    // 07.12: созвездие года. 12 звёзд-месяцев по спирали от правого края к центру; через них нить года приходит к звезде.
    // Туман (июль–сентябрь) — тусклые звёзды, нить там тонким пунктиром.
    const MONTHS = ['дек', 'янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя'], FOG = [7, 8, 9];
    const defs = el('defs', {}, svg);
    const gl = el('radialGradient', { id: 'fnGlow', r: '.5' }, defs);
    [[0, '#FFE9D6', .6], [.35, '#E8566C', .2], [1, '#E8566C', 0]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, gl));
    const sg = el('radialGradient', { id: 'fnSG', r: '.5' }, defs);
    [[0, '#fff', .9], [1, '#fff', 0]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, sg));
    const mpts = MONTHS.map((_, i) => { const t = i / 11, a = (20 - t * 330) * Math.PI / 180, r = 162 - t * 99; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const glow = el('circle', { r: 84, fill: 'url(#fnGlow)', opacity: 0 }, svg);
    const segG = el('g', {}, svg), segs = [];
    const path = [...mpts, [0, 0]];
    for (let i = 0; i < path.length - 1; i++) {
      const fog = FOG.includes(i) || FOG.includes(i + 1) && i !== 6;
      const ln = el('line', { x1: path[i][0].toFixed(1), y1: path[i][1].toFixed(1), x2: path[i][0].toFixed(1), y2: path[i][1].toFixed(1), class: fog ? 'fn-seg is-fog' : 'fn-seg' }, segG);
      segs.push({ ln, a: path[i], b: path[i + 1], fog });
    }
    const mstars = mpts.map(([x, y], i) => {
      const g = el('g', { class: 'fn-mstar' + (FOG.includes(i) ? ' is-fog' : '') }, svg);
      const halo = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 11, fill: 'url(#fnSG)', opacity: 0 }, g);
      const core = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: FOG.includes(i) ? 2 : 2.4, class: 'fn-mcore' }, g);
      const l = Math.hypot(x, y) || 1;
      const t = el('text', { x: (x + x / l * 16).toFixed(1), y: (y + y / l * 16 + 4).toFixed(1), 'text-anchor': 'middle', class: 'fn-mlab' }, g);
      t.textContent = MONTHS[i];
      return { g, halo, core, fog: FOG.includes(i) };
    });
    // звезда: 4 длинных луча и 4 коротких, гладь с разделом
    const C = { x: 0, y: 0 }, W = 11;
    const rays = []; for (let k = 0; k < 8; k++) rays.push({ a: k * Math.PI / 4 - Math.PI / 2, L: k % 2 ? 30 : 62, w: k % 2 ? W * .7 : W });
    const pts = []; rays.forEach((r) => { const aL = r.a - Math.PI / 8; pts.push([C.x + Math.cos(aL) * r.w, C.y + Math.sin(aL) * r.w], [C.x + Math.cos(r.a) * r.L, C.y + Math.sin(r.a) * r.L]); });
    const starD = 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';

    // намётка: пунктир по контуру, по ней игла и пойдёт
    const baste = el('path', { d: starD, class: 'fn-baste' }, svg);
    // гладь с разделом: каждый луч — две половины, стежки косо от средней линии к краю, от центра к кончику.
    // Стежок — нитка (основа + блик), половины чуть разного тона, как свет на шёлке.
    const satin = el('g', { class: 'fn-satin' }, svg), stitches = [];
    rays.forEach((r, ri) => {
      const tip = [C.x + Math.cos(r.a) * r.L, C.y + Math.sin(r.a) * r.L];
      [-1, 1].forEach((side) => {
        const aS = r.a + side * Math.PI / 8, base = [C.x + Math.cos(aS) * r.w, C.y + Math.sin(aS) * r.w], n = Math.round(r.L / 1.5);
        const lit = side < 0;
        for (let i = 0; i < n; i++) {
          const t = i / n, t2 = Math.min(1, t + .09);
          const ax = C.x + (tip[0] - C.x) * t2, ay = C.y + (tip[1] - C.y) * t2;
          const ex = base[0] + (tip[0] - base[0]) * t, ey = base[1] + (tip[1] - base[1]) * t;
          const g = el('g', { opacity: 0, 'data-a': ri }, satin);
          el('line', { x1: ax.toFixed(2), y1: ay.toFixed(2), x2: ex.toFixed(2), y2: ey.toFixed(2), class: lit ? 'fn-s1' : 'fn-s2' }, g);
          // блик: тонкая светлая линия вдоль стежка, ближе к началу
          const hx = ax + (ex - ax) * .12, hy = ay + (ey - ay) * .12, kx = ax + (ex - ax) * .72, ky = ay + (ey - ay) * .72;
          el('line', { x1: hx.toFixed(2), y1: (hy - .45).toFixed(2), x2: kx.toFixed(2), y2: (ky - .45).toFixed(2), class: lit ? 'fn-h1' : 'fn-h2' }, g);
          stitches.push({ g, x1: ax, y1: ay, x2: ex, y2: ey });
        }
      });
    });
    // контур — стебельчатый шов тонкой ниткой; в центре — узелок
    const edge = el('path', { d: starD, class: 'fn-edge', opacity: 0 }, svg);
    const knot = el('g', { class: 'fn-knot', opacity: 0 }, el('g', { transform: `translate(${C.x} ${C.y})` }, svg));
    el('circle', { r: 4.6, class: 'fn-knot-c' }, knot);
    el('path', { d: 'M-2.6 -1.2a2.8 2.8 0 0 1 3.8 -1.8M-1.4 2.4a2.8 2.8 0 0 0 3.6 -1.2', class: 'fn-knot-t' }, knot);
    const ring = el('circle', { cx: mpts[0][0], cy: mpts[0][1], r: 8, class: 'fn-ring', opacity: 0 }, svg);
    const hit = el('circle', { cx: 0, cy: 0, r: 200, class: 'fn-hit' }, svg);
    // нить приходит с карты пути справа и доходит до звезды декабря; игла лежит у её конца
    const tail = el('path', { class: 'fn-tail', d: `M 240 214 C 214 180, 190 120, ${mpts[0][0].toFixed(1)} ${mpts[0][1].toFixed(1)}` }, svg);
    const needle = el('g', {}, svg);
    el('path', { class: 'fn-needle-body', d: 'M 0 0 L 2.6 -16 L 2.4 -92 L -2.4 -92 L -2.6 -16 Z' }, needle);
    el('ellipse', { class: 'fn-needle-eye', cx: 0, cy: -84, rx: 1.1, ry: 4.2 }, needle);
    const NEEDLE_REST = { x: mpts[0][0] - 4, y: mpts[0][1] - 8, r: -150 };
    const placeNeedle = (x, y, r) => needle.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r}) scale(.62)`);
    placeNeedle(NEEDLE_REST.x, NEEDLE_REST.y, NEEDLE_REST.r);

    ui = {
      h: root.querySelector('#fnH'), sub: root.querySelector('.fn-sub'), foot: root.querySelector('.fn-foot'),
      snowCv: root.querySelector('.fn-snow'), letter: root.querySelector('.fn-letter'), veil: root.querySelector('.fn-veil'), sheet: root.querySelector('.fn-sheet'),
      baste, stitches, edge, knot, ring, hit, tail, needle, placeNeedle, NEEDLE_REST, segs, mstars, glow,
      bridge: root.querySelector('.fn-bridge'), bcards: root.querySelector('.fn-bcards'), bdots: [...root.querySelectorAll('.fn-bdots li')],
      page: root.querySelector('.fn-page'), sky: root.querySelector('.fn-sky'),
    };
    root.querySelector('.fn-close').addEventListener('click', close);
    root.querySelector('.fn-sheet-close').addEventListener('click', closeLetter);
    ui.sky.addEventListener('pointerdown', (e) => { if (phase === 'ready') { e.preventDefault(); sew(); } });
    ui.bridge.addEventListener('pointerdown', () => { if (bridgeOn) nextFact(true); });
    letterMedia();
    ui.veil.addEventListener('click', closeLetter);
    addEventListener('keydown', (e) => { if (!root.hidden && e.key === 'Escape') { e.stopPropagation(); ui.letter.classList.contains('is-open') ? closeLetter() : close(); } }, true);
  }

  // ---------- снег ночью ----------
  let snowRaf = 0;
  function snow(on) {
    cancelAnimationFrame(snowRaf); const cv = ui.snowCv, ctx = cv.getContext('2d');
    if (!on || REDUCE) { ctx.clearRect(0, 0, cv.width, cv.height); return; }
    const dpr = Math.min(devicePixelRatio || 1, 2); let W = 0, H = 0;
    const fit = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
    fit();
    const fl = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, ph: Math.random() * 6.28 }));
    let a = 0;
    const frame = (t) => {
      if (W !== cv.clientWidth) fit();
      a = Math.min(1, a + .01);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (const f of fl) {
        f.y += (.25 + f.z * .7) / H; f.x += Math.sin(t / 1600 + f.ph) * .00025 * f.z;
        if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
        ctx.fillStyle = `rgba(220,230,234,${(.25 + f.z * .45) * a})`;
        ctx.beginPath(); ctx.arc(f.x * W, f.y * H, .4 + f.z * 1.3, 0, 6.283); ctx.fill();
      }
      snowRaf = requestAnimationFrame(frame);
    };
    snowRaf = requestAnimationFrame(frame);
  }

  // ---------- состояния ----------
  let timer = 0, sewing = null;
  const plural = (d) => (d % 10 === 1 && d % 100 !== 11 ? 'день' : [2, 3, 4].includes(d % 10) && ![12, 13, 14].includes(d % 100) ? 'дня' : 'дней');
  const pad = (n) => String(n).padStart(2, '0');

  let phase = '';
  function resetStar() {
    ui.stitches.forEach((st) => st.g.setAttribute('opacity', 0));
    ui.segs.forEach((g) => { g.ln.setAttribute('x2', g.a[0].toFixed(1)); g.ln.setAttribute('y2', g.a[1].toFixed(1)); });
    ui.mstars.forEach((m) => { m.halo.setAttribute('opacity', 0); m.g.classList.remove('is-lit'); });
    ui.glow.setAttribute('opacity', 0); ui.glow.style.opacity = '';
    [ui.edge, ui.knot, ui.ring].forEach((n) => { n.setAttribute('opacity', 0); n.style.opacity = ''; });
    [ui.baste, ui.tail, ui.needle].forEach((n) => { n.style.opacity = ''; });
    ui.placeNeedle(ui.NEEDLE_REST.x, ui.NEEDLE_REST.y, ui.NEEDLE_REST.r);
  }
  function showBefore() {
    phase = 'before';
    root.classList.remove('is-night');
    ui.h.textContent = 'Небо над Минском';
    ui.sub.textContent = '1 января 2027, 00:00';
    ui.foot.innerHTML = '<div class="fn-count"><span class="fn-cd"></span><small class="fn-cdu"></small></div><p class="fn-cap">Звезда загорится, когда в Минске и Нижнем Новгороде наступит Новый год</p>';
    const cd = ui.foot.querySelector('.fn-cd'), cdu = ui.foot.querySelector('.fn-cdu');
    const tick = () => {
      let ms = target - Date.now();
      if (ms <= 0) { clearInterval(timer); timer = 0; ready(true); return; }
      const d = Math.floor(ms / 864e5); ms -= d * 864e5;
      const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
      if (d > 0) { cd.textContent = d; cdu.textContent = `${plural(d)} ${pad(h)}:${pad(m)}:${pad(s)}`; }
      else { cd.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`; cdu.textContent = ''; }
    };
    tick(); timer = setInterval(tick, 250);
    resetStar();
    snow(false);
  }

  // полночь: лист темнеет, на намётке в центре звезды мерцает узелок — звезда ждёт касания
  let knotPulse = null, ringPulse = null;
  function ready(live) {
    phase = 'ready';
    resetStar();
    root.classList.add('is-night');
    const show = () => {
      ui.h.textContent = 'Полночь';
      ui.sub.textContent = 'Звезда ждёт тебя';
      ui.foot.innerHTML = '<p class="fn-tap"><span class="fn-tap-dot" aria-hidden="true"></span>Коснись звезды</p>';
      animate([ui.h, ui.sub, ui.foot], { opacity: [0, 1], translateY: [8, 0], duration: REDUCE ? 0 : 800, delay: (_, i) => i * 180, ease: 'outCubic' });
    };
    if (live) animate([ui.h, ui.sub, ui.foot], { opacity: 0, duration: REDUCE ? 0 : 400, ease: 'inQuad', onComplete: show }); else show();
    if (!REDUCE) {
      ringPulse = animate(ui.ring, { r: [6, 26], opacity: [.8, 0], duration: 1800, delay: 1200, loop: true, ease: 'outQuad' });
    }
  }

  // касание: игла зашивает звезду гладью, луч за лучом
  function sew() {
    if (phase !== 'ready') return;
    phase = 'sewing';
    if (knotPulse) knotPulse.pause(); if (ringPulse) ringPulse.pause();
    if (window.StopKit && window.StopKit.haptic) window.StopKit.haptic();
    const st = ui.stitches, N = st.length;
    animate([ui.h, ui.sub, ui.foot], { opacity: 0, duration: REDUCE ? 0 : 400, ease: 'inQuad' });
    animate(ui.ring, { opacity: 0, duration: 200 });
    const prog = { i: 0 }; let shown = 0, needleAng = null;
    const steer = (x, y, deg) => {
      if (needleAng === null) needleAng = deg;
      let dA = ((deg - needleAng + 540) % 360) - 180; needleAng += dA * 0.12;
      ui.placeNeedle(x, y, needleAng);
    };
    const tl = createTimeline({ defaults: { ease: 'inOutSine' } });
    // 1) игла ведёт нить года от звезды к звезде: в каждой месяц вспыхивает, в тумане — тускло и быстрее
    let at = REDUCE ? 0 : 200;
    ui.segs.forEach((g, i) => {
      const o = { t: 0 }, dur = REDUCE ? 0 : (g.fog ? 420 : 560);
      const deg = Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]) * 180 / Math.PI - 90;
      tl.add(o, { t: 1, duration: dur, ease: 'inOutSine', onUpdate: () => {
        const x = g.a[0] + (g.b[0] - g.a[0]) * o.t, y = g.a[1] + (g.b[1] - g.a[1]) * o.t;
        g.ln.setAttribute('x2', x.toFixed(1)); g.ln.setAttribute('y2', y.toFixed(1));
        steer(x, y, deg);
      } }, at);
      const m = ui.mstars[i + 1];
      if (m && !m.fog) { tl.add(m.halo, { opacity: [0, .8], r: [4, 12], duration: REDUCE ? 0 : 700, ease: 'outCubic' }, at + dur - 60); tl.call(() => m.g.classList.add('is-lit'), at + dur - 60); }
      at += dur;
    });
    tl.add(ui.mstars[0].halo, { opacity: [0, .8], r: [4, 12], duration: REDUCE ? 0 : 700, ease: 'outCubic' }, REDUCE ? 0 : 150);
    tl.call(() => ui.mstars[0].g.classList.add('is-lit'), REDUCE ? 0 : 150);
    // 2) в центре игла вышивает звезду гладью
    tl.add(prog, {
        i: N, duration: REDUCE ? 0 : 4600, ease: 'inOutSine',
        onUpdate: () => {
          const k = Math.min(N, Math.floor(prog.i));
          for (; shown < k; shown++) st[shown].g.setAttribute('opacity', 1);
          const l = st[Math.min(N - 1, k)], f = k >= N ? 1 : prog.i - k;
          steer(l.x1 + (l.x2 - l.x1) * f, l.y1 + (l.y2 - l.y1) * f, Math.atan2(l.y2 - l.y1, l.x2 - l.x1) * 180 / Math.PI + 90);
        },
      }, at + (REDUCE ? 0 : 150))
      .add(ui.baste, { opacity: 0, duration: REDUCE ? 0 : 1600 }, at)
      // 07.12: игла уходит, как только звезда дошита; свечение — уже без неё
      .add(ui.needle, { opacity: 0, duration: REDUCE ? 0 : 400 }, at + (REDUCE ? 0 : 4700))
      .add(ui.glow, { opacity: [0, 1], duration: REDUCE ? 0 : 2200, ease: 'outQuad' }, at + (REDUCE ? 0 : 5100))
      .add(ui.edge, { opacity: [0, .9], duration: REDUCE ? 0 : 900 }, at + (REDUCE ? 0 : 5100))
      .add(ui.knot, { opacity: [0, 1], scale: [.4, 1], duration: REDUCE ? 0 : 600, ease: 'outBack(2)' }, at + (REDUCE ? 0 : 5100));
    sewing = tl;
    tl.then(() => {
      for (; shown < N; shown++) st[shown].g.setAttribute('opacity', 1);
      sewing = null; phase = 'done'; showAfterText(); snow(true);
    });
  }

  function showAfterText() {
    ui.h.textContent = 'С Новым годом, котёнок';
    ui.sub.textContent = 'Звезда между нами';
    ui.foot.innerHTML = '<p class="fn-cap fn-cap--c">Двенадцать месяцев — двенадцать звёзд. Нить прошла через каждую, и&nbsp;между нами загорелась ещё одна.</p><button class="fn-btn" type="button">Открыть письмо</button>';
    ui.foot.querySelector('.fn-btn').addEventListener('click', openLetter);
    if (window.FORK) window.FORK.attach(ui.foot, ui.letter); // скрытая глава (stops/fork.js): строка-намёк после письма
    animate([ui.h, ui.sub, ui.foot], { opacity: [0, 1], translateY: [10, 0], duration: REDUCE ? 0 : 900, delay: (_, i) => i * 220, ease: 'outCubic' });
  }

  function openLetter() {
    ui.letter.classList.add('is-open'); ui.letter.setAttribute('aria-hidden', 'false'); ui.sheet.scrollTop = 0;
    animate(ui.veil, { opacity: [0, 1], duration: REDUCE ? 0 : 500 });
    animate(ui.sheet, { translateY: ['105%', '0%'], duration: REDUCE ? 0 : 900, ease: 'outQuart' });
    ui.sheet.tabIndex = -1; ui.sheet.focus({ preventScroll: true });
  }
  function closeLetter() {
    if (ui.letterVoice && ui.letterVoice.pause) ui.letterVoice.pause();
    animate(ui.veil, { opacity: 0, duration: REDUCE ? 0 : 400 });
    animate(ui.sheet, { translateY: '105%', duration: REDUCE ? 0 : 600, ease: 'inQuart' }).then(() => { ui.letter.classList.remove('is-open'); ui.letter.setAttribute('aria-hidden', 'true'); });
  }

  // ---------- мост: цифры года ----------
  let bridgeOn = false, bridgeAt = -1, bridgeT = 0, bridgeDone = null;
  function bridge() {
    return new Promise((res) => {
      bridgeDone = res; bridgeOn = true; bridgeAt = -1;
      ui.bridge.hidden = false; ui.page.style.opacity = 0;
      root.classList.remove('is-night');
      ui.bdots.forEach((d) => d.classList.remove('is-on'));
      nextFact(false);
    });
  }
  function factCard(f) {
    const c = document.createElement('article');
    c.className = 'fn-bcard' + (f.photo ? ' has-photo' : '');
    c.innerHTML = `${f.photo ? `<figure class="fn-print" style="--r:${f.r || 0}deg"><img src="${f.photo}" alt=""></figure>` : ''}
      <p class="fn-bnum">${f.t ? f.t : '0'}</p><p class="fn-bunit">${f.unit}</p><p class="fn-bcap">${f.cap}</p>`;
    return c;
  }
  function nextFact(manual) {
    clearTimeout(bridgeT);
    const old = ui.bcards.firstElementChild;
    if (old) animate(old, { opacity: 0, translateX: REDUCE ? 0 : -28, duration: REDUCE ? 0 : 420, ease: 'inQuad', onComplete: () => old.remove() });
    bridgeAt++;
    if (bridgeAt >= FACTS.length) { endBridge(); return; }
    const f = FACTS[bridgeAt], c = factCard(f);
    ui.bcards.appendChild(c);
    ui.bdots.forEach((d, i) => d.classList.toggle('is-on', i <= bridgeAt));
    const parts = [...c.children];
    animate(parts, { opacity: [0, 1], translateY: [14, 0], duration: REDUCE ? 0 : 700, delay: (_, i) => (REDUCE ? 0 : 260 + i * 120), ease: 'outCubic' });
    if (!f.t) {
      const num = c.querySelector('.fn-bnum'), o = { v: 0 };
      animate(o, { v: f.n, duration: REDUCE ? 0 : 1300, delay: REDUCE ? 0 : 380, ease: 'outQuart', onUpdate: () => { num.textContent = fmtN(o.v); } });
    }
    bridgeT = setTimeout(() => nextFact(false), REDUCE ? 2600 : BRIDGE_STEP);
  }
  function endBridge() {
    bridgeOn = false; clearTimeout(bridgeT);
    animate(ui.bridge, { opacity: [1, 0], duration: REDUCE ? 0 : 600, ease: 'inQuad', onComplete: () => { ui.bridge.hidden = true; ui.bridge.style.opacity = ''; } });
    animate(ui.page, { opacity: [0, 1], duration: REDUCE ? 0 : 900, delay: REDUCE ? 0 : 300, ease: 'outSine' });
    if (bridgeDone) { const r = bridgeDone; bridgeDone = null; r(); }
  }

  // ---------- письмо: фото от руки и голос (media/final/letter.js), без файлов — текст ----------
  function letterMedia() {
    const m = window.LETTER_MEDIA;
    if (!m) return;
    if (m.photo) {
      const f = document.createElement('figure');
      f.className = 'fn-lphoto';
      f.innerHTML = `<img src="${m.photo}" alt="Письмо от руки">`;
      root.querySelector('.fn-lmedia').appendChild(f);
      ui.sheet.classList.add('has-photo');
    }
    if (m.voice && m.words && window.StopKit) {
      const v = window.StopKit.voice({ src: m.voice, words: m.words, dur: m.dur, time: 'голосовое' });
      root.querySelector('.fn-lvoice').appendChild(v.el);
      ui.letterVoice = v;
    }
  }

  let onClose = null;
  function sky() {
    if (isNight()) { ui.h.textContent = ''; ui.sub.textContent = ''; ui.foot.innerHTML = ''; ready(false); }
    else showBefore();
  }
  function open(cb) {
    if (!root) build();
    onClose = cb || null;
    root.hidden = false;
    animate(root, { opacity: [0, 1], duration: REDUCE ? 0 : 900, ease: 'outSine' });
    root.focus({ preventScroll: true });
    // мост с цифрами года — один раз за визит; ?star=… — сразу небо (проверка финала)
    if (!q && !bridgeSeen) { bridgeSeen = true; bridge().then(sky); }
    else { ui.page.style.opacity = ''; sky(); }
  }
  let bridgeSeen = false;
  function close() {
    clearInterval(timer); timer = 0;
    if (sewing) { sewing.pause(); sewing = null; }
    if (bridgeOn) { bridgeOn = false; clearTimeout(bridgeT); bridgeDone = null; ui.bridge.hidden = true; ui.bcards.innerHTML = ''; ui.page.style.opacity = ''; }
    if (knotPulse) knotPulse.pause(); if (ringPulse) ringPulse.pause();
    if (ui.letterVoice) ui.letterVoice.pause && ui.letterVoice.pause();
    animate(root, { opacity: 0, duration: REDUCE ? 0 : 500, ease: 'inSine' }).then(() => {
      root.hidden = true; snow(false);
      ui.letter.classList.remove('is-open'); ui.letter.setAttribute('aria-hidden', 'true'); ui.sheet.style.transform = ''; ui.veil.style.opacity = 0;
      if (onClose) onClose();
    });
  }

  window.FINALE = { open, close };
  // для проверки: ?star=after или ?star=now сразу открывают финал
  if (q) (window.LOCK_GATE || Promise.resolve()).then(() => setTimeout(() => open(), 300));
})();
