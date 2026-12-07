/* Глава «Развилка»: скрытое продолжение после новогоднего финала.
   Открывается только по второму слову, в коде лежит только его хэш. Сама по дате не открывается.
   Финал зовёт window.FORK.attach(foot, letter): когда новогоднее письмо закрыто, внизу появляются
   строка-намёк и зашитое поле. ?fork=open в адресе сразу проигрывает главу (для проверки, без запоминания).
   Анимации: anime.js v4. Карта — из map-data.js, геометрия пути — как в app.js. */
(() => {
  'use strict';
  const { animate, utils } = anime;
  const stagger = anime.stagger || utils.stagger;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const M = window.MAP;
  const KEY = 'liza.fork';
  const HASH = 4687159810566382;
  const Q = (location.search.match(/[?&]fork=(\w+)/) || [])[1];

  // ---------- утилиты ----------
  const D = (ms) => (REDUCE ? 0 : ms);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const play = (t, p) => new Promise((r) => animate(t, { ...p, onComplete: () => r() }));
  const el = (t, a, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sm = (t) => t * t * (3 - 2 * t);
  const norm = (s) => s.normalize('NFC').toLowerCase().replace(/[\s.,!?…«»"'\-]+/g, '');
  const cyrb53 = (str, seed = 2026) => {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  };
  const isWord = (v) => cyrb53(norm(v)) === HASH;
  const remembered = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const remember = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* приватный режим: спросим ещё раз */ } };
  const grainURL = () => {
    const c = document.createElement('canvas'); c.width = c.height = 220;
    const x = c.getContext('2d'), img = x.createImageData(220, 220);
    for (let i = 0; i < img.data.length; i += 4) { const v = 200 + Math.random() * 55; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 4; img.data[i + 3] = 26; }
    x.putImageData(img, 0, 0); return c.toDataURL();
  };

  // ================= намёк в финале =================
  let hintObs = null;
  function attach(foot, letter) {
    if (hintObs) { hintObs.disconnect(); hintObs = null; }
    if (!foot) return;
    if (remembered() || !letter) { buildHint(foot); return; }
    // строка появляется, только когда новогоднее письмо прочитано и закрыто
    let wasOpen = letter.classList.contains('is-open');
    hintObs = new MutationObserver(() => {
      const open = letter.classList.contains('is-open');
      if (wasOpen && !open && foot.isConnected) { hintObs.disconnect(); hintObs = null; buildHint(foot); }
      wasOpen = open;
    });
    hintObs.observe(letter, { attributes: true, attributeFilter: ['class'] });
  }

  function buildHint(foot) {
    if (foot.querySelector('.fk-hint')) return;
    const box = document.createElement('div');
    box.className = 'fk-hint';
    if (remembered()) {
      box.innerHTML = '<p class="fk-hint-line">Это ещё не конец пути</p><button class="fn-btn fk-again" type="button">Следующая глава</button>';
      foot.appendChild(box);
      box.querySelector('.fk-again').addEventListener('click', () => open());
      animate(box.children, { opacity: [0, 1], translateY: [8, 0], duration: D(900), delay: stagger(D(200)), ease: 'outCubic' });
      return;
    }
    box.innerHTML = `
      <p class="fk-hint-line">Это ещё не конец пути. Однажды здесь откроется следующая глава</p>
      <div class="fk-seal">
        <div class="fk-word" aria-hidden="true"><i class="fk-caret"></i></div>
        <svg class="fk-seam" viewBox="0 0 230 16" aria-hidden="true"></svg>
        <input class="fk-input" type="text" aria-label="Слово для следующей главы" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="16">
      </div>
      <p class="fk-msg" aria-live="polite"></p>`;
    foot.appendChild(box);
    const line = box.querySelector('.fk-hint-line'), seal = box.querySelector('.fk-seal'), word = box.querySelector('.fk-word');
    const caret = box.querySelector('.fk-caret'), seam = box.querySelector('.fk-seam'), input = box.querySelector('.fk-input'), msg = box.querySelector('.fk-msg');

    // шов: стежки тянутся слева направо, как на входе
    const sts = [];
    el('circle', { cx: 4, cy: 8, r: 1.1 }, seam); el('circle', { cx: 226, cy: 8, r: 1.1 }, seam);
    for (let x = 10; x + 9 <= 222; x += 15) {
      const g = el('g', {}, seam);
      el('line', { x1: x, y1: 8.9, x2: x + 9, y2: 8.5, class: 'fk-st fk-st--sh' }, g);
      el('line', { x1: x, y1: 8, x2: x + 9, y2: 7.6, class: 'fk-st' }, g);
      sts.push(g);
    }
    utils.set([line, msg], { opacity: 0 });
    utils.set(sts, { opacity: 0, scaleX: 0 });
    animate(line, { opacity: [0, 1], translateY: [8, 0], duration: D(1100), ease: 'outCubic' });
    animate(sts, { opacity: 1, scaleX: [0, 1], duration: D(260), delay: stagger(D(70), { start: D(700) }), ease: 'outQuad' });
    if (!REDUCE) animate(caret, { opacity: [1, 0.12], duration: 620, loop: true, alternate: true, ease: 'inOutSine' });

    let busy = false, msgT = 0;
    const render = () => {
      const v = input.value, spans = [...word.querySelectorAll('.fk-ch')];
      let i = 0;
      while (i < spans.length && i < v.length && spans[i].dataset.c === v[i]) i++;
      spans.slice(i).forEach((s) => s.remove());
      for (let j = i; j < v.length; j++) {
        const s = document.createElement('span');
        s.className = 'fk-ch'; s.dataset.c = v[j]; s.textContent = v[j] === ' ' ? ' ' : v[j];
        word.insertBefore(s, caret);
        animate(s, { opacity: [0, 1], translateY: [7, 0], duration: D(380), ease: 'outCubic' });
      }
    };
    const say = (t) => {
      clearTimeout(msgT); msg.textContent = t;
      animate(msg, { opacity: [0, 1], duration: D(300) });
      msgT = setTimeout(() => animate(msg, { opacity: 0, duration: D(600) }), 2600);
    };
    async function wrong() {
      busy = true;
      const shake = [{ to: -6 }, { to: 5 }, { to: -3 }, { to: 1.2 }, { to: 0 }];
      animate([seam, word], { translateX: shake, duration: D(520), ease: 'outSine' });
      say('Пока не то слово');
      await wait(D(380));
      const chs = [...word.querySelectorAll('.fk-ch')];
      await play(chs, { opacity: 0, translateX: 8, duration: D(240), delay: stagger(D(30), { from: 'last' }), ease: 'inQuad' });
      chs.forEach((s) => s.remove());
      input.value = ''; busy = false; input.focus();
    }
    async function right() {
      busy = true; input.readOnly = true; input.blur(); caret.remove();
      remember();
      // шов распарывается от середины, слово поднимается
      await play(sts, { opacity: 0, translateY: -5, rotate: () => utils.random(-30, 30), duration: D(420), delay: stagger(D(45), { from: 'center' }), ease: 'inQuad' });
      animate(word, { opacity: 0, translateY: -10, duration: D(500), ease: 'inQuad' });
      await wait(D(450));
      open();
    }
    const submit = () => { if (busy) return; if (!norm(input.value)) { input.focus(); return; } isWord(input.value) ? right() : wrong(); };
    input.addEventListener('input', () => { if (busy) return; render(); if (isWord(input.value)) setTimeout(right, 320); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    input.addEventListener('focus', () => word.classList.add('is-focus'));
    input.addEventListener('blur', () => word.classList.remove('is-focus'));
    seal.addEventListener('click', () => { if (!busy) input.focus(); });
  }

  // ================= глава =================
  const LETTER = {
    hi: 'Лиза,',
    body: [
      'весь этот сайт про дорогу. Год назад мы шагнули друг к другу с двух концов карты, и нить от Нижнего Новгорода до Минска всё это время держалась. Иногда она натягивалась так, что казалось, вот-вот порвётся. Иногда терялась в тумане. Но каждый раз кто-то из нас снова за неё брался.',
      'Я благодарен тебе за этот путь. За ночи, когда мы играли вместе, пока не начинало светать. За то, как мы засыпали, не кладя трубку: болтали всю ночь, слушали, как другой сопит или храпит. За смех, понятный только нам двоим. За твой голос: многим он казался странным, а я его так полюбил. Рядом с тобой мне всегда было спокойно и хорошо.',
      'Бывало, мы ссорились, обижались и молчали. Но потом всегда снова начинали говорить. Искали, как всё исправить и наладить, находили выход, и у нас всегда получалось. Это не мелочь. Это значит, что нам обоим было не всё равно.',
      'Только у любой дороги бывает развилка, и я до неё дошёл. Тысяча километров никуда не исчезла вместе с этим сайтом. Я понял, что мне нужен человек, которого можно увидеть и обнять, а не только напарник в дискорде и друг по интернету. Серьёзные отношения через интернет не строятся. Я говорил тебе это с самого начала, ещё в первых сообщениях: я боюсь сильно привязываться к людям из интернета, потому что там всё очень легко потерять.',
      'Ты не раз слышала от меня: «Лиза, я тебе не верю», «Лиза, никогда меня не обманывай». Я говорил это не со зла и не чтобы тебя задеть. Просто это очень сильно во мне копилось, а на таком расстоянии мне нечем было успокоить эту тревогу: ни посмотреть тебе в глаза, ни просто оказаться рядом. Я пытался с этим справиться, но не получилось. Я говорю это не в упрёк тебе. Это случилось именно со мной, и тащить это дальше было бы нечестно по отношению к нам обоим.',
      'Поэтому здесь наши нити расходятся, каждая к своему городу. Я не хотел говорить это в новогоднюю ночь и портить тебе праздник: он должен был остаться для тебя светлым и радостным.',
      'Я хочу, чтобы у тебя всё сложилось. Чтобы ты нашла настоящего человека, к которому можно по-настоящему прийти и поговорить. Который всегда поддержит, обнимет по-настоящему и скажет тебе правду в глаза.',
      'И будь внимательнее к людям. Многие просто хотят тобой воспользоваться. Не каждый, кто улыбается и зовёт выпить, желает тебе добра. Некоторые специально спаивают, чтобы воспользоваться. Другие сначала кажутся самыми нежными, а потом начинают давить, ревновать и решать всё за тебя. Избегай любого насилия, физического и морального. Если кто-то так с тобой поступит, виноват будет он, а не ты.',
      'После той ночи с официантом я написал тебе: «У тебя всё время кто-то виноват». Мне сразу стало за это стыдно, но я так и не сказал тебе об этом и не извинился. Поэтому говорю сейчас: прости меня. Тебе было страшно, а я ответил упрёком. В ту ночь виновата была не ты.',
      'Слушай себя. Если рядом с человеком тебе неспокойно, доверься этому чувству и сделай так, чтобы тебе было безопасно и комфортно. Тот, кто тебя правда любит, никогда не станет тебя спаивать, выпрашивать фотки, зазывать к себе и пользоваться тобой. Ты уже взрослая, Лиз, и я верю, что ты научишься различать людей. Главное, различай.',
      'Я правда в тебя верю. У тебя всё получится, и ты встретишь человека, который тебе подходит.',
      'И пожалуйста, не пей и не употребляй наркотики, как бы тяжело тебе ни было после всего, что случилось раньше. Это не помогает. Тебе кажется, что становится легче, но это иллюзия на минуту. А зависимость просто убивает тебя и твой организм.',
      'Ты достойна любви, которая рядом, а не за тысячу километров. И, как бы это ни звучало, не ищи мне замену в интернете. Займись своей жизнью, Лиз. Тебе двадцать пять, всё только впереди.',
      'Я ни о чём не жалею. Этот год с тобой я бы прошёл ещё раз. Спасибо за этот путь.',
      'Береги себя, Лиза. Люблю тебя.',
    ],
    sign: 'Влад',
  };

  const STOPS = [
    ['Декабрь 2025', 'Можно вернусь?'], ['Январь 2026', 'Метель на остановке'], ['Февраль 2026', 'Безумно ценное время'],
    ['Март 2026', 'Лёд с крыши'], ['Апрель 2026', 'Доброе утро в 7'], ['Май 2026', 'Обнимаю одеяльце — подушку'],
    ['Июнь 2026', 'Дом в Майнкрафте'], ['Июль 2026', 'Туман сгущается'], ['Август 2026', 'Туман стоит'],
    ['Сентябрь 2026', 'Туман рассеивается'], ['Октябрь 2026', 'Можно забронировать твоё время?'], ['Ноябрь 2026', 'Первая ночь на звонке'],
  ];
  const FOG = (i) => i >= 7 && i <= 9;

  let root = null, ui = null, geo = null, running = false, onKey = null;

  // ---------- геометрия пути (как в app.js: нить от Нижнего Новгорода к Минску) ----------
  function geometry() {
    const OFFSET = [-30, 26, -24, 34, -12, 30, -22, 58, -52, 46, -16, 10];
    const A = M.ends.nn, B = M.ends.minsk;
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
    const u = [dx / L, dy / L], nrm = [-u[1], u[0]];
    const at = (t, off) => [A[0] + u[0] * L * t + nrm[0] * off, A[1] + u[1] * L * t + nrm[1] * off];
    const stopT = STOPS.map((_, i) => 0.075 + i * (0.85 / 11));
    const stopPts = STOPS.map((_, i) => at(stopT[i], OFFSET[i]));
    const pts = [A], stopIdx = [];
    stopPts.forEach((p, i) => {
      pts.push(p); stopIdx.push(pts.length - 1);
      if (i === 8) { const t = (stopT[8] + stopT[9]) / 2; pts.push(at(t + 0.012, -18), at(t + 0.004, -62), at(t - 0.022, -40), at(t + 0.02, -6)); }
    });
    pts.push(B);
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`; const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      const s = `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
      segs.push(s); d += s;
    }
    return { A, B, nrm, stopPts, pts, stopIdx, segs, d, fogPts: [stopPts[7], stopPts[8], stopPts[9], at((stopT[7] + stopT[8]) / 2, 10), at((stopT[8] + stopT[9]) / 2, -40)] };
  }

  // ---------- сборка ----------
  function build() {
    geo = geometry();
    root = document.createElement('div');
    root.id = 'fork'; root.hidden = true; root.tabIndex = -1;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Развилка');
    root.innerHTML = `
      <div class="fk-stage" aria-hidden="true">
        <svg class="fk-map"></svg>
        <div class="fk-vignette"></div>
        <div class="fk-night"></div>
        <svg class="fk-sky"></svg>
        <div class="fk-labels"></div>
        <div class="fn-grain"></div>
      </div>
      <div class="fk-caption" aria-hidden="true"><p class="fk-month"></p><p class="fk-name"></p></div>
      <div class="fk-title"><h1>${[...'Развилка'].map((c) => `<span>${c}</span>`).join('')}</h1></div>
      <div class="fk-foot"></div>
      <button class="fn-close fk-close" type="button" aria-label="Вернуться к финалу"><svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button>
      <div class="fn-letter" aria-hidden="true">
        <div class="fn-veil"></div>
        <article class="fn-sheet" role="document" aria-label="Письмо">
          <div class="fn-grain" aria-hidden="true"></div>
          <p class="fn-hi">${LETTER.hi}</p>
          ${LETTER.body.map((p) => `<p>${p}</p>`).join('')}
          <p class="fn-sign">${LETTER.sign}</p>
          <button class="fn-sheet-close" type="button">Закрыть письмо</button>
        </article>
      </div>
      <div class="fk-dark" aria-hidden="true"></div>`;
    document.body.appendChild(root);
    const g = grainURL();
    root.querySelectorAll('.fn-grain').forEach((n) => { n.style.backgroundImage = `url(${g})`; });

    // карта: тот же атлас, что на пути
    const svg = root.querySelector('.fk-map');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    const defs = el('defs', {}, svg);
    const hatch = el('pattern', { id: 'fkHatch', patternUnits: 'userSpaceOnUse', width: 4, height: 2.2 }, defs);
    el('rect', { width: 4, height: 2.2, fill: '#D5E0E3' }, hatch);
    el('line', { x1: 0, y1: 1.1, x2: 4, y2: 1.1, stroke: '#7E97AB', 'stroke-width': .35 }, hatch);
    const fogG = el('radialGradient', { id: 'fkFog' }, defs);
    el('stop', { offset: 0, 'stop-color': '#F0F4F4', 'stop-opacity': .8 }, fogG);
    el('stop', { offset: .6, 'stop-color': '#F0F4F4', 'stop-opacity': .45 }, fogG);
    el('stop', { offset: 1, 'stop-color': '#F0F4F4', 'stop-opacity': 0 }, fogG);
    el('rect', { class: 'water', x: -3000, y: -3000, width: M.w + 6000, height: M.h + 6000, fill: 'url(#fkHatch)' }, svg);
    M.land.forEach((d) => el('path', { class: 'land', d }, svg));
    el('path', { class: 'lake', d: M.lakes.join('') }, svg);
    el('path', { class: 'grat', d: M.grat.join('') }, svg);
    el('path', { class: 'region', d: M.regions.join('') }, svg);
    el('path', { class: 'border-halo', d: M.borders.join('') }, svg);
    el('path', { class: 'border', d: M.borders.join('') }, svg);
    const rw = (r) => (r <= 3 ? 1.9 : r <= 5 ? 1.4 : r <= 7 ? 1.05 : .7), byRank = {};
    M.rivers.forEach((r) => { const k = rw(r.r); (byRank[k] = byRank[k] || []).push(r.d); });
    Object.keys(byRank).forEach((k) => el('path', { class: 'river', d: byRank[k].join(''), 'stroke-width': k }, svg));
    // за пределами листа атласа — чистая бумага, как в обзоре карты
    const [px0, py0, px1, py1] = M.plate;
    el('path', { class: 'plate-mask', 'fill-rule': 'evenodd', d: `M-4000,-4000H${M.w + 4000}V${M.h + 4000}H-4000Z M${px0},${py0}V${py1}H${px1}V${py0}Z` }, svg);
    const neat = el('rect', { class: 'neat', x: px0, y: py0, width: px1 - px0, height: py1 - py0 }, svg);
    geo.fogPts.forEach((p, i) => el('circle', { cx: p[0], cy: p[1], r: [80, 105, 85, 85, 95][i], fill: 'url(#fkFog)' }, svg));

    // нить: видимая часть задаётся маской [0, eL] и [eR, конец]
    const mask = el('mask', { id: 'fkThreadMask', maskUnits: 'userSpaceOnUse', x: -3000, y: -3000, width: M.w + 6000, height: M.h + 6000 }, defs);
    const reveal = el('path', { class: 'reveal', d: geo.d }, mask);
    el('path', { class: 'plan', d: geo.d }, svg);
    const shadow = el('path', { class: 'thread-shadow', d: geo.d, mask: 'url(#fkThreadMask)', transform: 'translate(0.6 0.9)' }, svg);
    const thread = el('path', { class: 'thread', d: geo.d, mask: 'url(#fkThreadMask)' }, svg);
    const probe = el('path', { d: geo.d, fill: 'none', stroke: 'none' }, svg);
    const TOTAL = probe.getTotalLength();
    const lenAt = [0];
    { let d = `M${geo.pts[0][0]},${geo.pts[0][1]}`; for (const s of geo.segs) { d += s; probe.setAttribute('d', d); lenAt.push(probe.getTotalLength()); } probe.setAttribute('d', geo.d); }
    const stopLen = geo.stopIdx.map((i) => lenAt[i]);
    const ptAt = window.pathTable(geo.d, lenAt).at;   // точки по длине таблицей (см. thread.js)

    // остановки
    const stopsG = el('g', { class: 'fk-stops' }, svg);
    const stops = geo.stopPts.map((p, i) => {
      const gg = el('g', { class: 'fk-stop' + (FOG(i) ? ' is-fog' : '') }, stopsG);
      const ring = el('circle', { cx: p[0], cy: p[1], class: 'fk-stop-ring' }, gg);
      const dot = el('circle', { cx: p[0], cy: p[1], class: 'fk-stop-dot' }, gg);
      return { ring, dot };
    });

    // свободные концы нити: хвост, который расплетается на две пряди и волокна
    const tails = [0, 1].map(() => {
      const tg = el('g', { class: 'fk-tail-g' }, svg);
      return { g: tg, base: el('path', { class: 'fk-tail' }, tg), plies: [el('path', { class: 'fk-ply' }, tg), el('path', { class: 'fk-ply fk-ply--dk' }, tg)], hairs: [el('path', { class: 'fk-hair' }, tg), el('path', { class: 'fk-hair' }, tg)] };
    });

    // подписи концов пути
    const labels = root.querySelector('.fk-labels');
    const ends = [['nn', 'Нижний Новгород', 'Лиза'], ['minsk', 'Минск', 'Владислав']].map(([k, city, who]) => {
      const e = M.ends[k], west = e[0] < (geo.A[0] + geo.B[0]) / 2;
      const mk = document.createElement('div'); mk.className = 'lb mk-end'; labels.appendChild(mk);
      const lb = document.createElement('div'); lb.className = 'lb lb-end'; lb.style.textAlign = west ? 'left' : 'right';
      lb.innerHTML = west ? `${city}<small>${who}</small>` : `<small>${who}</small>${city}`; labels.appendChild(lb);
      return { k, e, mk, lb, west };
    });
    const stopsGroup = stopsG;

    ui = {
      svg, neat, stopsG: stopsGroup, reveal, thread, shadow, probe, ptAt, TOTAL, stopLen, stops, tails, ends,
      sky: root.querySelector('.fk-sky'), night: root.querySelector('.fk-night'), dark: root.querySelector('.fk-dark'),
      caption: root.querySelector('.fk-caption'), month: root.querySelector('.fk-month'), name: root.querySelector('.fk-name'),
      title: root.querySelector('.fk-title'), chars: [...root.querySelectorAll('.fk-title span')], foot: root.querySelector('.fk-foot'),
      close: root.querySelector('.fk-close'), letter: root.querySelector('.fn-letter'), veil: root.querySelector('.fn-veil'), sheet: root.querySelector('.fn-sheet'),
    };
    ui.close.addEventListener('click', close);
    root.querySelector('.fn-sheet-close').addEventListener('click', closeLetter);
    ui.veil.addEventListener('click', closeLetter);
    addEventListener('resize', () => { if (!root.hidden) { layout(); applyCam(); placeStars(); } });
  }

  // ---------- камера ----------
  const cam = { x: 0, y: 0, s: 1 };
  let W = innerWidth, H = innerHeight, sTour = 1, frame = { x: 0, y: 0, s: 1 };
  const st = { eL: 0, eR: 0, tail: 0, spread: 0, t: 0 };
  const toScreen = (x, y) => [(x - cam.x) * cam.s + W / 2, (y - cam.y) * cam.s + H / 2];

  function layout() {
    W = innerWidth; H = innerHeight;
    sTour = Math.min(W, H * 0.75) / 300;
    // общий план: весь путь в верхней части экрана, внизу место для надписи
    const xs = geo.pts.map((p) => p[0]), ys = geo.pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const top = 70, bottom = H * 0.64, padX = Math.min(90, W * 0.16);
    const s = Math.min((W - padX * 2) / (x1 - x0), (bottom - top) / Math.max(1, y1 - y0 + 60));
    frame = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - ((top + bottom) / 2 - H / 2) / s, s };
  }
  const camAtLen = (len) => { const p = ui.ptAt(clamp(len, 0, ui.TOTAL)); return { x: p.x, y: p.y + (H * 0.06) / sTour, s: sTour }; };

  function applyCam() {
    const vw = W / cam.s, vh = H / cam.s;
    ui.svg.setAttribute('viewBox', `${cam.x - vw / 2} ${cam.y - vh / 2} ${vw} ${vh}`);
    const tw = 2.6 / cam.s;
    ui.thread.style.strokeWidth = tw; ui.shadow.style.strokeWidth = tw;
    ui.thread.style.strokeDasharray = `${7 / cam.s} ${3.6 / cam.s}`;
    ui.reveal.style.strokeWidth = 16 / cam.s;
    ui.neat.style.opacity = clamp((frame.s * 2.2 - cam.s) / (frame.s * 1.2), 0, 1); // рамка листа видна только на общем плане
    ui.stops.forEach((s) => { s.ring.setAttribute('r', 5.5 / cam.s); s.dot.setAttribute('r', 3.2 / cam.s); });
    for (const o of ui.ends) {
      const [sx, sy] = toScreen(o.e[0], o.e[1]);
      o.mk.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`;
      o.lb.style.transform = `translate(${(sx).toFixed(1)}px,${(sy + (o.west ? 15 : -15)).toFixed(1)}px) translate(${o.west ? -20 : -80}%,${o.west ? 0 : -100}%)`;
    }
    drawThread();
  }

  function flyTo(target, duration, ease = 'inOutCubic') {
    const from = { ...cam }, ls0 = Math.log(from.s), ls1 = Math.log(target.s), o = { k: 0 };
    return play(o, {
      k: 1, duration: D(duration), ease,
      onUpdate: () => {
        const s = Math.exp(ls0 + (ls1 - ls0) * o.k);
        const w = (1 / from.s - 1 / s) / ((1 / from.s - 1 / target.s) || 1);
        const kk = Math.abs(ls1 - ls0) > 0.01 ? w : o.k;
        cam.s = s; cam.x = from.x + (target.x - from.x) * kk; cam.y = from.y + (target.y - from.y) * kk;
        applyCam();
      },
    });
  }

  // ---------- нить и её свободные концы ----------
  function drawThread() {
    const { eL, eR, TOTAL } = { ...st, TOTAL: ui.TOTAL };
    ui.reveal.style.strokeDasharray = `${Math.max(0, eL)} ${Math.max(0, eR - eL)} ${TOTAL + 20}`;
    ui.tails.forEach((t, i) => drawTail(t, i === 0 ? eL : eR, i === 0 ? 1 : -1));
  }
  function drawTail(t, len, dir) {
    if (st.tail <= 0.001) { t.g.style.display = 'none'; return; }
    t.g.style.display = '';
    const k = 1 / cam.s, P = ui.ptAt(clamp(len, 0, ui.TOTAL)), Q = ui.ptAt(clamp(len + dir * 2, 0, ui.TOTAL));
    let tx = Q.x - P.x, ty = Q.y - P.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    if (len >= ui.TOTAL - 0.5 && dir > 0) { tx = -tx; ty = -ty; }
    const nx = -ty * dir, ny = tx * dir;
    const Lt = 46 * k * st.tail, sway = REDUCE ? 0 : Math.sin(st.t / 900 + (dir > 0 ? 0 : 2)) * 0.12;
    // хвост — мягкая дуга, на конце распадается на две пряди и пару волокон
    const N = 18, base = [], pt = (u, off) => {
      const bend = (0.32 + sway) * u * u, cx = tx + nx * bend, cy = ty + ny * bend;
      return [P.x + cx * Lt * u + nx * off, P.y + cy * Lt * u + ny * off];
    };
    const split = 0.5;
    for (let i = 0; i <= N; i++) { const u = (i / N) * split; base.push(pt(u, 0)); }
    const strand = (sideMul, from, to, len2) => {
      const a = [];
      for (let i = 0; i <= N; i++) {
        const u = from + (to - from) * (i / N) * len2, f = clamp((u - from) / (to - from), 0, 1);
        a.push(pt(u, sideMul * 11 * k * st.spread * Math.pow(f, 1.5)));
      }
      return a;
    };
    const dPath = (a) => 'M' + a.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join('L');
    t.base.setAttribute('d', dPath(base)); t.base.style.strokeWidth = 2.6 * k;
    t.plies[0].setAttribute('d', dPath(strand(1, split, 1, 1))); t.plies[1].setAttribute('d', dPath(strand(-1, split, 1, 0.94)));
    t.plies.forEach((p) => { p.style.strokeWidth = 1.45 * k; });
    t.hairs[0].setAttribute('d', dPath(strand(2.1, split + 0.1, 1, 0.72))); t.hairs[1].setAttribute('d', dPath(strand(-1.7, split + 0.14, 1, 0.6)));
    t.hairs.forEach((p) => { p.style.strokeWidth = 0.6 * k; p.style.opacity = 0.8 * st.spread; });
  }
  let swayRaf = 0;
  function swayLoop(t) { st.t = t; if (st.tail > 0.001) drawThread(); swayRaf = requestAnimationFrame(swayLoop); }

  // ---------- две звезды над городами ----------
  let starsBuilt = null;
  function buildStars() {
    const sky = ui.sky; sky.innerHTML = '';
    // фоновые звёзды, постоянный рисунок
    const sd = el('defs', {}, sky), gl = el('radialGradient', { id: 'fkGlow' }, sd);
    el('stop', { offset: 0, 'stop-color': '#E0566C', 'stop-opacity': .34 }, gl);
    el('stop', { offset: 1, 'stop-color': '#E0566C', 'stop-opacity': 0 }, gl);
    const bg = el('g', { class: 'fk-bgstars' }, sky);
    let s = 1301; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 140; i++) { const m = rnd(); el('circle', { cx: (rnd() * 100).toFixed(2) + '%', cy: (rnd() * 78).toFixed(2) + '%', r: m > .96 ? 1.5 : m > .8 ? 1 : .6, opacity: m > .6 ? .75 : .4 }, bg); }
    const mk = (seedRot) => {
      const g = el('g', { class: 'fk-star' }, sky), inner = el('g', {}, g);
      const C = { x: 0, y: 0 }, Wd = 14;
      const rays = []; for (let k = 0; k < 8; k++) rays.push({ a: k * Math.PI / 4 - Math.PI / 2 + seedRot, L: k % 2 ? 40 : (k === 0 || k === 4 ? 118 : 92), w: k % 2 ? Wd * .75 : Wd });
      const pts = []; rays.forEach((r) => { const aL = r.a - Math.PI / 8; pts.push([C.x + Math.cos(aL) * r.w, C.y + Math.sin(aL) * r.w], [C.x + Math.cos(r.a) * r.L, C.y + Math.sin(r.a) * r.L]); });
      const starD = 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
      const halo = el('circle', { r: 120, fill: 'url(#fkGlow)', opacity: 0 }, inner);
      const baste = el('path', { d: starD, class: 'fk-baste', opacity: 0 }, inner);
      const satin = el('g', { class: 'fk-satin' }, inner), stitches = [];
      rays.forEach((r) => {
        const tip = [C.x + Math.cos(r.a) * r.L, C.y + Math.sin(r.a) * r.L];
        [-1, 1].forEach((side) => {
          const aS = r.a + side * Math.PI / 8, b = [C.x + Math.cos(aS) * r.w, C.y + Math.sin(aS) * r.w], n = Math.round(r.L / 3.4);
          for (let i = 0; i < n; i++) {
            const t = i / n, t2 = Math.min(1, t + .1);
            stitches.push(el('line', { x1: (C.x + (tip[0] - C.x) * t2).toFixed(2), y1: (C.y + (tip[1] - C.y) * t2).toFixed(2), x2: (b[0] + (tip[0] - b[0]) * t).toFixed(2), y2: (b[1] + (tip[1] - b[1]) * t).toFixed(2), stroke: side < 0 ? '#D2384F' : '#9A1E35', opacity: 0 }, satin));
          }
        });
      });
      const edge = el('path', { d: starD, class: 'fk-edge', opacity: 0 }, inner);
      const needle = el('g', { opacity: 0 }, inner);
      el('path', { class: 'fn-needle-body', d: 'M 0 0 L 2.6 -16 L 2.4 -92 L -2.4 -92 L -2.6 -16 Z' }, needle);
      el('ellipse', { class: 'fn-needle-eye', cx: 0, cy: -84, rx: 1.1, ry: 4.2 }, needle);
      return { g, halo, baste, stitches, edge, needle };
    };
    starsBuilt = { bg, list: [mk(0), mk(Math.PI / 8 * 0.18)] };
    placeStars();
    return starsBuilt;
  }
  function placeStars() {
    if (!starsBuilt) return;
    const size = clamp(Math.min(W, H) * 0.12, 40, 70) / 118;
    ui.ends.forEach((o, i) => {
      const [sx, sy] = toScreen(o.e[0], o.e[1]);
      starsBuilt.list[i].g.setAttribute('transform', `translate(${sx.toFixed(1)} ${(sy - size * 118 - (o.west ? 22 : 64)).toFixed(1)}) scale(${size.toFixed(4)})`);
    });
  }
  function sewStars() {
    const S = buildStars();
    animate(S.bg, { opacity: [0, 1], duration: D(2400), ease: 'inOutSine' });
    const list = S.list, prog = { p: 0 }, shown = [0, 0];
    list.forEach((s) => { animate(s.baste, { opacity: [0, .8], duration: D(700) }); animate(s.needle, { opacity: [0, 1], duration: D(400), delay: D(300) }); });
    return play(prog, {
      p: 1, duration: D(4200), delay: D(700), ease: 'inOutQuad',
      onUpdate: () => list.forEach((s, j) => {
        const N = s.stitches.length, k = Math.min(N, Math.floor(prog.p * N));
        for (; shown[j] < k; shown[j]++) s.stitches[shown[j]].setAttribute('opacity', 1);
        const l = s.stitches[Math.max(0, k - 1)];
        s.needle.setAttribute('transform', `translate(${l.getAttribute('x2')} ${l.getAttribute('y2')}) rotate(${j ? -28 : 32})`);
      }),
    }).then(() => {
      list.forEach((s, j) => {
        for (; shown[j] < s.stitches.length; shown[j]++) s.stitches[shown[j]].setAttribute('opacity', 1);
        animate(s.needle, { opacity: 0, duration: D(500) });
        animate(s.baste, { opacity: 0, duration: D(900) });
        animate(s.edge, { opacity: [0, .7], duration: D(900) });
        animate(s.halo, { opacity: [0, 1], duration: D(2200), ease: 'outSine' });
      });
    });
  }

  // ---------- письмо ----------
  let letterDone = null;
  function openLetter() {
    ui.letter.classList.add('is-open'); ui.letter.setAttribute('aria-hidden', 'false'); ui.sheet.scrollTop = 0;
    animate(ui.veil, { opacity: [0, 1], duration: D(500) });
    animate(ui.sheet, { translateY: ['105%', '0%'], duration: D(900), ease: 'outQuart' });
    ui.sheet.tabIndex = -1; ui.sheet.focus({ preventScroll: true });
    return new Promise((r) => { letterDone = r; });
  }
  function closeLetter() {
    animate(ui.veil, { opacity: 0, duration: D(400) });
    animate(ui.sheet, { translateY: '105%', duration: D(600), ease: 'inQuart' }).then(() => {
      ui.letter.classList.remove('is-open'); ui.letter.setAttribute('aria-hidden', 'true');
      if (letterDone) { const r = letterDone; letterDone = null; r(); }
    });
  }

  // ---------- сцена ----------
  function reset() {
    root.classList.remove('is-night');
    st.eL = st.eR = ui.TOTAL; st.tail = 0; st.spread = 0;
    utils.set(ui.dark, { opacity: 0 }); utils.set(ui.night, { opacity: 0 });
    utils.set([ui.caption, ui.foot, ui.close], { opacity: 0 }); ui.close.style.pointerEvents = 'none';
    utils.set(ui.chars, { opacity: 0, translateY: 14 }); utils.set(ui.stopsG, { opacity: 1 }); ui.foot.innerHTML = '';
    ui.sky.innerHTML = ''; starsBuilt = null;
    ui.letter.classList.remove('is-open'); ui.letter.setAttribute('aria-hidden', 'true'); ui.sheet.style.transform = ''; ui.veil.style.opacity = 0;
    layout(); Object.assign(cam, camAtLen(0)); applyCam();
  }
  const setCaption = (i) => {
    animate(ui.caption, { opacity: 0, duration: D(140), ease: 'inQuad' }).then(() => {
      ui.month.textContent = STOPS[i][0]; ui.name.textContent = STOPS[i][1];
      ui.caption.classList.toggle('is-fog', FOG(i));
      animate(ui.caption, { opacity: [0, 1], translateY: [6, 0], duration: D(320), ease: 'outCubic' });
    });
  };
  const pulse = (i) => {
    if (REDUCE) return;
    const p = ui.stops[i].ring, r0 = 5.5 / cam.s;
    const c = el('circle', { cx: p.getAttribute('cx'), cy: p.getAttribute('cy'), r: r0, class: 'fk-pulse' }, p.parentNode);
    animate(c, { r: [r0, r0 * 3.6], opacity: [0.7, 0], duration: 1100, ease: 'outQuart' }).then(() => c.remove());
  };

  async function scene() {
    const alive = () => running;
    // 1. экран тихо темнеет, музыка затихает
    if (window.BGM) window.BGM.fadeOut(3200);
    await play(ui.dark, { opacity: [0, 1], duration: D(1800), ease: 'inOutSine' });
    await wait(D(500));
    // 2. карта снова появляется, камера проходит по остановкам, как воспоминание
    animate(ui.dark, { opacity: 0, duration: D(1600), ease: 'inOutSine' });
    await wait(D(900));
    if (!alive()) return;
    let len = 0;
    for (let i = 0; i < STOPS.length; i++) {
      const to = ui.stopLen[i], o = { l: len };
      await play(o, { l: to, duration: D(i === 0 ? 900 : 620), ease: 'inOutSine', onUpdate: () => { Object.assign(cam, camAtLen(o.l)); applyCam(); } });
      if (!alive()) return;
      len = to; setCaption(i); pulse(i);
      await wait(D(i === STOPS.length - 1 ? 900 : 260));
    }
    animate(ui.caption, { opacity: 0, duration: D(500) });
    // 3. середина пути: нить расплетается на две, и каждая уходит к своему городу
    const mid = ui.TOTAL / 2, pm = ui.probe.getPointAtLength(mid);
    await flyTo({ x: pm.x, y: pm.y + (H * 0.08) / (frame.s * 2.4), s: frame.s * 2.4 }, 1900);
    if (!alive()) return;
    st.eL = st.eR = mid;
    await wait(D(250));
    const o1 = { tail: 0, spread: 0, gap: 0 };
    await play(o1, { tail: 1, spread: 1, gap: 6, duration: D(1700), ease: 'outCubic', onUpdate: () => { st.tail = o1.tail; st.spread = o1.spread; st.eL = mid - o1.gap; st.eR = mid + o1.gap; drawThread(); } });
    if (!alive()) return;
    await wait(D(300));
    const o2 = { eL: st.eL, eR: st.eR };
    const from = { ...cam };
    const pull = { k: 0 };
    animate(pull, { k: 1, duration: D(4200), ease: 'inOutSine', onUpdate: () => {
      const ls0 = Math.log(from.s), ls1 = Math.log(frame.s), s = Math.exp(ls0 + (ls1 - ls0) * pull.k);
      const w = (1 / from.s - 1 / s) / ((1 / from.s - 1 / frame.s) || 1);
      cam.s = s; cam.x = from.x + (frame.x - from.x) * w; cam.y = from.y + (frame.y - from.y) * w; applyCam();
    } });
    animate(ui.stopsG, { opacity: [1, 0.3], duration: D(4400), ease: 'inOutSine' });
    await play(o2, { eL: 0, eR: ui.TOTAL, duration: D(4400), ease: 'inOutQuad', onUpdate: () => { st.eL = o2.eL; st.eR = o2.eR; drawThread(); } });
    if (!alive()) return;
    // 4. надпись «Развилка»
    await play(ui.chars, { opacity: [0, 1], translateY: [14, 0], duration: D(900), delay: stagger(D(90)), ease: 'outCubic' });
    animate(ui.close, { opacity: [0, 1], duration: D(600) }); ui.close.style.pointerEvents = '';
    await wait(D(1800));
    if (!alive()) return;
    // 5. письмо
    await openLetter();
    if (!alive()) return;
    // 6. ночь и две звезды, каждая над своим городом
    root.classList.add('is-night');
    animate(ui.night, { opacity: [0, .86], duration: D(2200), ease: 'inOutSine' });
    const ot = { tail: 1 };
    animate(ot, { tail: 0, duration: D(1600), delay: D(1400), ease: 'inQuad', onUpdate: () => { st.tail = ot.tail; drawThread(); } });
    await wait(D(1200));
    if (!alive()) return;
    await sewStars();
    if (!alive()) return;
    ui.foot.innerHTML = '<button class="fn-btn" type="button">Перечитать письмо</button>';
    ui.foot.querySelector('.fn-btn').addEventListener('click', () => openLetter());
    animate(ui.foot, { opacity: [0, 1], translateY: [8, 0], duration: D(800), ease: 'outCubic' });
  }

  function open() {
    if (running) return;
    if (!root) build();
    running = true;
    root.hidden = false;
    reset();
    utils.set(ui.dark, { opacity: 0 });
    root.focus({ preventScroll: true });
    cancelAnimationFrame(swayRaf); swayRaf = requestAnimationFrame(swayLoop);
    scene();
  }
  function close() {
    if (!root || root.hidden) return;
    running = false; letterDone = null;
    animate(root, { opacity: 0, duration: D(600), ease: 'inSine' }).then(() => {
      root.hidden = true; root.style.opacity = '';
      cancelAnimationFrame(swayRaf);
      if (window.BGM) window.BGM.fadeIn(2500);
      const f = document.getElementById('finale');
      if (f && !f.hidden) f.focus({ preventScroll: true });
    });
  }

  // Escape: сначала письмо, потом глава. Слушатель ставится раньше финального, чтобы финал не закрылся под главой.
  addEventListener('keydown', (e) => {
    if (!root || root.hidden || e.key !== 'Escape') return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (ui.letter.classList.contains('is-open')) closeLetter(); else close();
  }, true);

  window.FORK = { attach, open, close };
  // для проверки: ?fork=open сразу проигрывает главу
  if (Q === 'open') (window.LOCK_GATE || Promise.resolve()).then(() => setTimeout(open, 300));
})();
