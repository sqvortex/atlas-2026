/* Финал «Небо над Минском»: до полуночи 1.01.2027 (UTC+3) — намётка звезды и отсчёт,
   в полночь игла зашивает звезду гладью, дальше — письмо.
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
      <main class="fn-page">
        <header class="fn-head"><h1 id="fnH"></h1><p class="fn-sub"></p></header>
        <div class="fn-sky"><svg viewBox="-210 -210 420 420" aria-hidden="true"></svg></div>
        <footer class="fn-foot" aria-live="polite"></footer>
      </main>
      <div class="fn-letter" aria-hidden="true">
        <div class="fn-veil"></div>
        <article class="fn-sheet" role="document" aria-label="Письмо">
          <div class="fn-grain" aria-hidden="true"></div>
          <p class="fn-hi">${LETTER.hi}</p>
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
      const x = Math.cos(a) * r, y = Math.sin(a) * r; if (Math.hypot(x, y + 18) < 60) continue;
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: m > .97 ? 2.2 : m > .85 ? 1.4 : m > .55 ? .9 : .55, class: 'fn-st', opacity: m > .55 ? 1 : .6 }, svg);
    }

    // звезда: 4 длинных луча и 4 коротких
    const C = { x: 0, y: -18 }, W = 14;
    const rays = []; for (let k = 0; k < 8; k++) rays.push({ a: k * Math.PI / 4 - Math.PI / 2, L: k % 2 ? 40 : (k === 0 || k === 4 ? 118 : 92), w: k % 2 ? W * .75 : W });
    const pts = []; rays.forEach((r) => { const aL = r.a - Math.PI / 8; pts.push([C.x + Math.cos(aL) * r.w, C.y + Math.sin(aL) * r.w], [C.x + Math.cos(r.a) * r.L, C.y + Math.sin(r.a) * r.L]); });
    const starD = 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';

    const defs = el('defs', {}, svg);
    const gl = el('radialGradient', { id: 'fnGlow' }, defs);
    el('stop', { offset: 0, 'stop-color': '#E0566C', 'stop-opacity': .32 }, gl);
    el('stop', { offset: 1, 'stop-color': '#E0566C', 'stop-opacity': 0 }, gl);
    const halo = el('circle', { cx: C.x, cy: C.y, r: 96, fill: 'url(#fnGlow)', opacity: 0 }, svg);
    const baste = el('path', { d: starD, class: 'fn-baste' }, svg);
    // гладь: каждый полулуч — косые стежки от оси к краю, от центра к кончику
    const satin = el('g', { class: 'fn-satin' }, svg), stitches = [];
    rays.forEach((r) => {
      const tip = [C.x + Math.cos(r.a) * r.L, C.y + Math.sin(r.a) * r.L];
      [-1, 1].forEach((side) => {
        const aS = r.a + side * Math.PI / 8, base = [C.x + Math.cos(aS) * r.w, C.y + Math.sin(aS) * r.w], n = Math.round(r.L / 2.4);
        for (let i = 0; i < n; i++) {
          const t = i / n, t2 = Math.min(1, t + .1);
          const ax = C.x + (tip[0] - C.x) * t2, ay = C.y + (tip[1] - C.y) * t2;
          const ex = base[0] + (tip[0] - base[0]) * t, ey = base[1] + (tip[1] - base[1]) * t;
          stitches.push(el('line', { x1: ax.toFixed(2), y1: ay.toFixed(2), x2: ex.toFixed(2), y2: ey.toFixed(2), stroke: side < 0 ? '#C8304A' : '#8E1A30', opacity: 0 }, satin));
        }
      });
    });
    const edge = el('path', { d: starD, class: 'fn-edge', opacity: 0 }, svg);
    // нить приходит с карты пути, игла лежит у звезды (остриё в начале координат группы)
    const tail = el('path', { class: 'fn-tail', d: 'M 140 30 C 160 70, 166 84, 178 116 S 196 176, 232 200' }, svg);
    const needle = el('g', {}, svg);
    el('path', { class: 'fn-needle-body', d: 'M 0 0 L 2.6 -16 L 2.4 -92 L -2.4 -92 L -2.6 -16 Z' }, needle);
    el('ellipse', { class: 'fn-needle-eye', cx: 0, cy: -84, rx: 1.1, ry: 4.2 }, needle);
    const NEEDLE_REST = { x: 104, y: 82, r: -142 };
    const placeNeedle = (x, y, r) => needle.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r})`);
    placeNeedle(NEEDLE_REST.x, NEEDLE_REST.y, NEEDLE_REST.r);

    ui = {
      h: root.querySelector('#fnH'), sub: root.querySelector('.fn-sub'), foot: root.querySelector('.fn-foot'),
      snowCv: root.querySelector('.fn-snow'), letter: root.querySelector('.fn-letter'), veil: root.querySelector('.fn-veil'), sheet: root.querySelector('.fn-sheet'),
      halo, baste, stitches, edge, tail, needle, placeNeedle, NEEDLE_REST,
    };
    root.querySelector('.fn-close').addEventListener('click', close);
    root.querySelector('.fn-sheet-close').addEventListener('click', closeLetter);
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

  function showBefore() {
    root.classList.remove('is-night');
    ui.h.textContent = 'Небо над Минском';
    ui.sub.textContent = '1 января 2027, 00:00';
    ui.foot.innerHTML = '<div class="fn-count"><span class="fn-cd"></span><small class="fn-cdu"></small></div><p class="fn-cap">Звезда загорится, когда в Минске и Нижнем Новгороде наступит Новый год</p>';
    const cd = ui.foot.querySelector('.fn-cd'), cdu = ui.foot.querySelector('.fn-cdu');
    const tick = () => {
      let ms = target - Date.now();
      if (ms <= 0) { clearInterval(timer); timer = 0; midnight(true); return; }
      const d = Math.floor(ms / 864e5); ms -= d * 864e5;
      const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
      if (d > 0) { cd.textContent = d; cdu.textContent = `${plural(d)} ${pad(h)}:${pad(m)}:${pad(s)}`; }
      else { cd.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`; cdu.textContent = ''; }
    };
    tick(); timer = setInterval(tick, 250);
    ui.stitches.forEach((l) => l.setAttribute('opacity', 0));
    [ui.halo, ui.edge].forEach((n) => n.setAttribute('opacity', 0));
    ui.baste.style.opacity = ''; ui.tail.style.opacity = ''; ui.needle.style.opacity = '';
    ui.placeNeedle(ui.NEEDLE_REST.x, ui.NEEDLE_REST.y, ui.NEEDLE_REST.r);
    snow(false);
  }

  // полночь: лист темнеет, игла зашивает звезду, потом поздравление и письмо
  function midnight(live) {
    const st = ui.stitches, N = st.length;
    st.forEach((l) => l.setAttribute('opacity', 0));
    [ui.halo, ui.edge].forEach((n) => { n.setAttribute('opacity', 0); n.style.opacity = ''; });
    [ui.baste, ui.tail, ui.needle].forEach((n) => { n.style.opacity = ''; });
    root.classList.add('is-night');
    animate([ui.h, ui.sub, ui.foot], { opacity: [1, 0], duration: REDUCE ? 0 : 500, ease: 'inQuad' });
    const prog = { i: 0 }; let shown = 0;
    const tl = createTimeline({ defaults: { ease: 'inOutSine' } });
    tl.add(ui.tail, { opacity: 0, duration: REDUCE ? 0 : 600 }, live ? 900 : 200)
      .add(ui.baste, { opacity: 0, duration: REDUCE ? 0 : 1600 }, live ? 1200 : 300)
      .add(prog, {
        i: N, duration: REDUCE ? 0 : 4200, ease: 'inOutQuad',
        onUpdate: () => {
          const k = Math.min(N, Math.floor(prog.i));
          for (; shown < k; shown++) st[shown].setAttribute('opacity', 1);
          const l = st[Math.min(N - 1, Math.max(0, k - 1))];
          ui.placeNeedle(+l.getAttribute('x2'), +l.getAttribute('y2'), 32);
        },
      }, live ? 1400 : 400)
      .add(ui.needle, { opacity: 0, duration: REDUCE ? 0 : 500 }, '-=200')
      .add(ui.edge, { opacity: [0, .7], duration: REDUCE ? 0 : 900 }, '<<')
      .add(ui.halo, { opacity: [0, 1], duration: REDUCE ? 0 : 2200, ease: 'outSine' }, '<<');
    sewing = tl;
    tl.then(() => {
      for (; shown < N; shown++) st[shown].setAttribute('opacity', 1);
      sewing = null; showAfterText(); snow(true);
    });
  }

  function showAfterText() {
    ui.h.textContent = 'С Новым годом, котёнок';
    ui.sub.textContent = 'Нить дошла до конца';
    ui.foot.innerHTML = '<button class="fn-btn" type="button">Открыть письмо</button>';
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
    animate(ui.veil, { opacity: 0, duration: REDUCE ? 0 : 400 });
    animate(ui.sheet, { translateY: '105%', duration: REDUCE ? 0 : 600, ease: 'inQuart' }).then(() => { ui.letter.classList.remove('is-open'); ui.letter.setAttribute('aria-hidden', 'true'); });
  }

  let onClose = null;
  function open(cb) {
    if (!root) build();
    onClose = cb || null;
    root.hidden = false;
    animate(root, { opacity: [0, 1], duration: REDUCE ? 0 : 900, ease: 'outSine' });
    if (isNight()) { ui.h.textContent = ''; ui.sub.textContent = ''; ui.foot.innerHTML = ''; midnight(false); }
    else showBefore();
    root.focus({ preventScroll: true });
  }
  function close() {
    clearInterval(timer); timer = 0;
    if (sewing) { sewing.pause(); sewing = null; }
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
