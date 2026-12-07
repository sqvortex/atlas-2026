/* Остановка 1 — Декабрь 2025: «Можно вернусь?» (19.12, время Лизы UTC+3).
   Она сама набирает своё первое сообщение (любые клавиши печатают её слова), отправляет — и в ответ вышивается его огонёк 🔥. */
(() => {
  'use strict';
  const { animate, utils, stagger, spring: springEase } = anime;
  const K = window.StopKit, { T } = K;
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (t, a, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); p && p.appendChild(n); return n; };
  const MSG = 'Доброго вечера. Прости я психанула, если еще не снял - можно вернусь?';
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- живая нить: основная прядь, вторая скрученная прядь, блик и тень; провисает под своим весом ----------
  const f1 = (n) => n.toFixed(1);
  function rope(parent, cls) {
    const g = svgEl('g', { class: 'dec-rope' + (cls ? ' ' + cls : '') }, parent);
    const parts = ['shadow', 'base', 'ply', 'hi'].map((c) => svgEl('path', { class: 'dec-rope__' + c }, g));
    return { g, set(d) { parts.forEach((p) => p.setAttribute('d', d)); } };
  }
  // провисание: парабола от A до B, середина опускается на sag (вниз, по гравитации), wind чуть сносит её вбок
  const hang = (ax, ay, bx, by, sag, wind = 0) => `M${f1(ax)} ${f1(ay)} Q${f1((ax + bx) / 2 + wind)} ${f1((ay + by) / 2 + sag * 2)} ${f1(bx)} ${f1(by)}`;
  const poly = (pts) => pts.length ? 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') : '';
  // игла: ушко в (0,0), остриё смотрит по +x; нить крепится к ушку
  function needle(parent) {
    const g = svgEl('g', { class: 'dec-needle' }, parent);
    svgEl('path', { class: 'dec-needle__body', d: 'M-3.2 0 C-3.2 -1.8 2 -2 7 -1.55 L24.5 -.38 L28 0 L24.5 .38 L7 1.55 C2 2 -3.2 1.8 -3.2 0Z' }, g);
    svgEl('ellipse', { class: 'dec-needle__eye', cx: .6, cy: 0, rx: 2.3, ry: .5 }, g);
    svgEl('path', { class: 'dec-needle__shine', d: 'M5.5 -.75 L22 -.2' }, g);
    return { g, at(x, y, ang, sc = 1) { g.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) rotate(${f1(ang)}) scale(${sc.toFixed(3)})`); } };
  }
  const angOf = (x0, y0, x1, y1) => Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
  const qPt = (a, c, b, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };

  // следы стёртой переписки: росчерки строк, затёртые ластиком (ниже — сильнее)
  function ghosts(svg) {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const rnd = seeded(1912);
    const f = svgEl('filter', { id: 'decSmudge', x: '-10%', y: '-50%', width: '120%', height: '200%' }, svgEl('defs', {}, svg));
    svgEl('feTurbulence', { type: 'fractalNoise', baseFrequency: '.9', numOctaves: 2, seed: 7, result: 'n' }, f);
    svgEl('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 5 }, f);
    svgEl('feGaussianBlur', { stdDeviation: '.7' }, f);
    // один фильтр на всю группу, а не на каждый росчерк: результат тот же (шум общий, в координатах листа),
    // а рисуется он один раз вместо нескольких десятков (замер: тяжёлый кадр при открытии декабря)
    const gg = svgEl('g', { filter: 'url(#decSmudge)' }, svg);
    let y = 12;
    while (y < H - 46) {
      const her = rnd() > .5, w = W * (.38 + rnd() * .38), x0 = her ? 6 : W - w - 6, lines = rnd() > .7 ? 2 : 1;
      const fade = Math.min(1, (y + 30) / (H * .9));
      for (let l = 0; l < lines; l++) {
        let d = `M${x0} ${y + l * 13}`, x = x0; const lw = l === lines - 1 ? w * (.5 + rnd() * .5) : w;
        while (x < x0 + lw) { const dx = 4 + rnd() * 7; d += ` q${dx / 2} ${(rnd() - .5) * 7} ${dx} ${(rnd() - .5) * 2}`; x += dx; if (rnd() > .86) { x += 6; d += ' m6 0'; } }
        svgEl('path', { d, class: 'dec__ghost', 'stroke-width': 1.5, opacity: (.85 - fade * .45).toFixed(2) }, gg);
      }
      svgEl('rect', { x: x0 - 8, y: y - 9, width: w + 16, height: 14 + (lines - 1) * 13, rx: 7, style: 'fill: var(--snow)', opacity: (.18 + fade * .4).toFixed(2) }, gg);
      y += 24 + (lines - 1) * 13 + rnd() * 14;
    }
  }

  // сцена 1: набор её сообщения
  function typing(el, sh) {
    const rows = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбю'];
    const key = (ch, cls = '') => `<button class="dec__k${cls}" type="button" tabindex="-1">${ch}</button>`;
    el.innerHTML = `<div class="dec">
      <p class="dec__date">19 декабря 2025<span class="dot"> ·</span> <b>до этого дня — пусто</b></p>
      <p class="dec__time">16:07</p>
      <div class="dec__erased"><svg aria-hidden="true"></svg><p class="dec__cap">Всё, что было раньше, стёрлось.<br>Начнём с твоего сообщения.</p></div>
      <p class="dec__hint">Печатай что угодно — слова всё равно твои</p>
      <div class="dec__draft"><p class="dec__who">Лиза · черновик</p><p class="dec__txt" aria-live="polite"></p>
        <button class="dec__send" type="button" aria-label="Отправить" disabled><svg viewBox="0 0 16 16"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg></button></div>
      <div class="dec__kb">
        <div class="dec__row">${[...rows[0]].map((c) => key(c)).join('')}</div>
        <div class="dec__row">${[...rows[1]].map((c) => key(c)).join('')}</div>
        <div class="dec__row">${key('⇧', ' dec__k--wide')}${[...rows[2]].map((c) => key(c)).join('')}${key('⌫', ' dec__k--wide')}</div>
        <div class="dec__row">${key('123', ' dec__k--wide')}${key('пробел', ' dec__k--space')}${key(',', ' dec__k--wide')}${key('.', ' dec__k--wide')}</div>
      </div></div>`;
    const txt = el.querySelector('.dec__txt'), send = el.querySelector('.dec__send'), hint = el.querySelector('.dec__hint');
    const top = el.querySelectorAll('.dec__date, .dec__time, .dec__erased, .dec__hint'), draft = el.querySelector('.dec__draft'), kb = el.querySelector('.dec__kb');
    let n = 0, sent = false, pulse = null;
    const render = () => { txt.innerHTML = `${esc(MSG.slice(0, n))}<span class="dec__caret"></span><span class="rest">${esc(MSG.slice(n))}</span>`; };
    render();
    function press(k) {
      if (sent) return;
      if (k) { k.classList.add('is-on'); setTimeout(() => k.classList.remove('is-on'), 110); }
      if (n >= MSG.length) return;
      if (n === 0) animate(hint, { opacity: 0, duration: 400 });
      n = Math.min(MSG.length, n + 2 + Math.floor(Math.random() * 3));
      render();
      if (n >= MSG.length) {
        send.disabled = false; send.classList.add('is-ready');
        pulse = animate(send, { scale: [1, 1.12, 1], duration: 1100, loop: true, ease: 'inOutSine' });
      }
    }
    kb.addEventListener('pointerdown', (e) => { const k = e.target.closest('.dec__k'); if (!k) return; e.preventDefault(); press(k); });
    const onKey = (e) => {
      if (!el.isConnected) return document.removeEventListener('keydown', onKey);
      if (e.key === 'Enter' && n >= MSG.length) { e.preventDefault(); return doSend(); }
      if (e.key.length === 1 || e.key === 'Backspace') { e.preventDefault(); press(null); }
    };
    document.addEventListener('keydown', onKey);
    function doSend() {
      if (sent || n < MSG.length) return; sent = true;
      if (pulse) pulse.pause();
      document.removeEventListener('keydown', onKey);
      animate(kb, { translateY: [0, kb.offsetHeight + 20], opacity: [1, 0], duration: K.REDUCE ? 0 : 500, ease: 'inCubic' });
      animate(top, { opacity: 0, duration: K.REDUCE ? 0 : 400 });
      animate(send, { opacity: 0, scale: .6, duration: 300 });
      // черновик улетает вверх — на его место встанет отправленное сообщение следующей сцены
      animate(draft, { translateY: -(draft.getBoundingClientRect().top - el.getBoundingClientRect().top - 90), duration: K.REDUCE ? 0 : 750, delay: K.REDUCE ? 0 : 250, ease: 'inOutCubic',
        onComplete: () => sh.next.click() });
    }
    send.addEventListener('click', doSend);
    utils.set([...top, draft, kb], { opacity: 0 });
    // 07.12: тёмная клавиатура на той же бумажной фактуре, что и лист
    kb.style.setProperty('--grain', sh.root.querySelector('.stop__grain').style.backgroundImage);
    return {
      theme: 'day',
      enter() {
        // 07.12: первый экран снова светлый (16:07 — день), клавиатура тёмная; ночь начинается с огонька
        sh.root.classList.remove('on-photo', 'is-night'); sh.snow.set(0.15, true);
        requestAnimationFrame(() => ghosts(el.querySelector('.dec__erased svg')));
        K.reveal([...top], 150, 220);
        animate([draft, kb], { opacity: [0, 1], translateY: [16, 0], duration: K.REDUCE ? 0 : 600, delay: stagger(150, { start: K.REDUCE ? 0 : 1000 }), ease: 'outCubic' });
      },
    };
  }

  // сцена 2: отправлено — прилетает его 🔥 и садится реакцией; через паузу этот же огонёк растёт к центру листа
  // и становится вышивкой: та же игла кладёт крупные стежки по контуру, гладь проступает за ней.
  // Потом нить от огонька уходит за край, и лист едет за ней в 31 декабря — без жеста.
  const FLAME = 'M0 78 C-40 78 -60 50 -56 16 C-53 -10 -38 -26 -32 -52 C-20 -40 -16 -26 -16 -14 C-6 -40 6 -70 2 -104 C40 -80 60 -40 56 6 C53 48 36 78 0 78 Z';
  const CORE = 'M0 70 C-20 70 -30 54 -28 36 C-26 22 -16 12 -12 -4 C-2 6 4 16 4 26 C10 20 12 12 12 4 C24 18 26 40 22 52 C18 64 10 70 0 70 Z';
  let flameN = 0, threadY = 0; // threadY — где нить уходит за правый край; на следующем экране она входит слева на той же высоте
  // живой огонёк (реакция): тёплые цвета, два слоя дрожат с разным ритмом. parent — svg или группа внутри svg
  function flameLayers(parent, defs) {
    const id = 'decLf' + (++flameN);
    const g1 = svgEl('linearGradient', { id: id + 'o', x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
    svgEl('stop', { offset: '0', 'stop-color': '#C8243A' }, g1); svgEl('stop', { offset: '.55', 'stop-color': '#EE5B2F' }, g1); svgEl('stop', { offset: '1', 'stop-color': '#F7A23B' }, g1);
    const g2 = svgEl('linearGradient', { id: id + 'c', x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
    svgEl('stop', { offset: '0', 'stop-color': '#F68A2E' }, g2); svgEl('stop', { offset: '1', 'stop-color': '#FFE08A' }, g2);
    const outer = svgEl('g', { class: 'dec-lf__o' }, parent); svgEl('path', { d: FLAME, fill: `url(#${id}o)` }, outer);
    const core = svgEl('g', { class: 'dec-lf__c' }, parent); svgEl('path', { d: CORE, fill: `url(#${id}c)` }, core);
    const loops = [];
    if (!K.REDUCE) {
      loops.push(animate(outer, { scaleY: [1, 1.07, .96, 1.04, 1], skewX: [0, -3, 2, -1, 0], duration: 1400, loop: true, ease: 'inOutSine' }));
      loops.push(animate(core, { scaleY: [1, .9, 1.1, .95, 1], scaleX: [1, 1.05, .95, 1.03, 1], duration: 900, loop: true, ease: 'inOutSine' }));
    }
    return { stop: () => loops.forEach((l) => l.pause()) };
  }
  function liveFlame() {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-64 -112 128 196'); svg.setAttribute('class', 'dec-lf'); svg.setAttribute('aria-hidden', 'true');
    const f = flameLayers(svg, svgEl('defs', {}, svg));
    return { svg, stop: f.stop };
  }

  function flame(el, sh) {
    el.innerHTML = `<div class="dec dec2">
      <p class="dec__date">19 декабря 2025</p>
      <div class="dec2__sent"><p>${esc(MSG)}</p><small>16:07 · отправлено</small><span class="dec2__react"></span></div>
      <div class="dec2__sky"><svg aria-hidden="true" viewBox="-200 -150 400 300"></svg><p class="dec2__reply">Владик<b>ответил огоньком</b></p></div>
      <div class="dec2__after"><h2>Так всё и началось</h2><p>Ты просилась обратно на&nbsp;сервер. А&nbsp;вернулась ко&nbsp;мне.</p></div></div>
      <svg class="dec2__trace" aria-hidden="true"></svg>`;
    const svg = el.querySelector('.dec2__sky svg'), trace = el.querySelector('.dec2__trace'), rnd = seeded(2025);
    const defs = svgEl('defs', {}, svg);
    const dots = [];
    for (let i = 0; i < 60; i++) { const r = 80 + rnd() * 110, a = rnd() * Math.PI * 2, m = rnd();
      dots.push(svgEl('circle', { cx: Math.cos(a) * r * 1.15, cy: Math.sin(a) * r * .8 - 10, r: m > .9 ? 1.6 : m > .6 ? 1 : .6, fill: '#EEF2F1', opacity: 0, 'data-o': m > .6 ? .8 : .45 }, svg)); }
    // гладь: параллельные косые стежки внутри контура (через clipPath); проявляются за иглой
    const ART = 'translate(0 30) scale(.88)';
    const art = svgEl('g', { transform: ART }, svg);
    const rowsF = [], rowsC = [];
    function satin(id, d, color, angle, step, y0, y1, out) {
      const cp = svgEl('clipPath', { id }, defs); svgEl('path', { d }, cp);
      const g = svgEl('g', { 'clip-path': `url(#${id})`, stroke: color, 'stroke-linecap': 'round' }, art);
      const tan = Math.tan(angle * Math.PI / 180);
      for (let y = y1; y >= y0; y -= step) {
        const ln = svgEl('line', { x1: -80, y1: (y + 80 * tan).toFixed(2), x2: 80, y2: (y - 80 * tan).toFixed(2), 'stroke-width': 1.75, opacity: 0 }, g);
        out.push({ ln, y, o: .8 + rnd() * .2, on: false });
      }
    }
    satin('decFlame', FLAME, '#B0213A', 28, 2.6, -150, 150, rowsF);
    satin('decCore', CORE, '#E9853C', -24, 2.4, -60, 120, rowsC);
    const outline = svgEl('path', { d: FLAME, fill: 'none', stroke: 'none' }, art);
    // крупные стежки по контуру — та же живая нить, что и в ночи 31.12
    const stG = svgEl('g', {}, art);
    const live = svgEl('g', {}, svg);              // огонёк-реакция, который растёт к центру
    const top = svgEl('g', { transform: ART }, svg);
    const ndl = needle(top); utils.set(ndl.g, { opacity: 0 });

    const reply = el.querySelector('.dec2__reply'), after = [...el.querySelectorAll('.dec2__after > *')], sentEl = el.querySelector('.dec2__sent');
    const react = el.querySelector('.dec2__react');
    utils.set([reply, ...after, react], { opacity: 0 });
    const lfs = [], timers = [];
    const at = (fn, ms) => timers.push(setTimeout(fn, K.REDUCE ? 0 : ms));
    const D = K.REDUCE ? 0 : 1;
    let pillFlame = null;

    // 1) огонёк летит снизу справа (с «его» стороны) и садится реакцией под сообщением: маленькая пружина,
    //    вместе с посадкой — подпись «ответил огоньком»
    function flyReaction() {
      const lf = liveFlame(); lfs.push(lf); react.appendChild(lf.svg); pillFlame = lf;
      const fly = liveFlame(); lfs.push(fly); fly.svg.classList.add('dec-lf--fly'); el.appendChild(fly.svg);
      const er = el.getBoundingClientRect(), rr = react.getBoundingClientRect();
      const tx = rr.left - er.left + 12, ty = rr.top - er.top + 2;
      const sx = er.width - 70, sy = er.height * .62;
      utils.set(fly.svg, { left: 0, top: 0, translateX: sx, translateY: sy, scale: 2.4, opacity: 0 });
      animate(fly.svg, { opacity: [0, 1], duration: 200 * D });
      animate(fly.svg, { translateX: [sx, sx - 60, tx], translateY: [sy, sy - 160, ty], scale: [2.4, 1.6, 1], duration: 900 * D, ease: 'inOutCubic',
        onComplete: () => {
          fly.stop(); fly.svg.remove();
          utils.set(react, { opacity: 1 });
          animate(react, K.REDUCE ? { scale: 1, duration: 0 } : { scale: [.4, 1], ease: springEase({ mass: 1, stiffness: 260, damping: 11 }) });
          animate(reply, { opacity: [0, 1], translateY: [6, 0], duration: 600 * D, ease: 'outCubic' });
          try { navigator.vibrate && navigator.vibrate(10); } catch (e) { /* нет вибро — не страшно */ }
        } });
    }

    // 2) этот же огонёк растёт к центру листа (0,9 с, ease-out)
    function grow() {
      const ctm = svg.getScreenCTM(); if (!ctm) return;
      const fr = pillFlame.svg.getBoundingClientRect();
      const pt = svg.createSVGPoint(); pt.x = fr.left + fr.width / 2; pt.y = fr.top + fr.height / 2;
      const p = pt.matrixTransform(ctm.inverse());
      const s0 = (fr.height / 196) / ctm.a;                 // размер огонька в реакции, в единицах неба
      const f = flameLayers(live, defs); lfs.push(f);
      const o = { x: p.x, y: p.y + 14 * s0, s: s0 };
      const put = () => live.setAttribute('transform', `translate(${o.x.toFixed(2)} ${o.y.toFixed(2)}) scale(${o.s.toFixed(4)})`);
      put();
      utils.set(pillFlame.svg, { opacity: 0 });
      animate(react, { scale: .6, opacity: 0, duration: 320 * D, ease: 'inQuad' });
      animate(o, { x: 0, y: 30, s: .88, duration: 900 * D, ease: 'outCubic', onUpdate: put, onComplete: put });
    }

    // 3) игла кладёт 7 крупных стежков по контуру; гладь проступает за ней, живой огонёк уступает вышивке
    function embroider() {
      const N = 240, Lo = outline.getTotalLength(), P = [];
      for (let i = 0; i <= N; i++) { const q = outline.getPointAtLength(Lo * i / N); P.push([q.x, q.y]); }
      // самая верхняя точка контура: до неё гладь растёт снизу вверх, после — проступает ядро
      let peak = 0; P.forEach((q, i) => { if (q[1] < P[peak][1]) peak = i; });
      const minY = []; P.forEach((q, i) => { minY[i] = i ? Math.min(minY[i - 1], q[1]) : q[1]; });
      const NS_ = 7, seg = N / NS_, sts = [];
      for (let k = 0; k < NS_; k++) sts.push({ a: Math.round(k * seg), b: Math.round(k * seg + seg * .74), r: rope(stG, 'dec-rope--big') });
      rowsC.sort((a, b) => a.y - b.y);
      const showRow = (r) => { if (r.on) return; r.on = true; animate(r.ln, { opacity: r.o, duration: 160 * D }); };
      const S = { i: 0 };
      const step = () => {
        const i = Math.min(N, S.i), fi = Math.floor(i);
        let gap = true;
        sts.forEach((t) => {
          if (i <= t.a) { t.r.set(''); return; }
          const e = Math.min(i, t.b);
          if (i <= t.b) gap = false;
          t.r.set(poly(P.slice(t.a, Math.floor(e) + 1)));
        });
        const q = P[fi], q2 = P[Math.min(N, fi + 2)], q0 = P[Math.max(0, fi - 2)];
        ndl.at(q[0], q[1], angOf(q0[0], q0[1], q2[0], q2[1]), 1.5 * (gap ? .88 : 1));
        utils.set(ndl.g, { opacity: gap ? .5 : 1 });
        const yTop = minY[Math.min(fi, peak)];
        rowsF.forEach((r) => { if (r.y >= yTop - 6) showRow(r); });
        if (fi >= peak) { const k = (fi - peak) / (N - peak), n = Math.ceil(rowsC.length * k); for (let j = 0; j < n; j++) showRow(rowsC[j]); }
      };
      const DUR = 2600;
      animate(ndl.g, { opacity: [0, 1], duration: 200 * D });
      animate(live, { opacity: [1, 0], duration: DUR * D, ease: 'inQuad' });
      return animate(S, { i: N, duration: DUR * D, ease: 'inOutSine', onUpdate: step, onComplete: () => { step(); rowsF.concat(rowsC).forEach(showRow); } });
    }

    // 4) нить от огонька уходит за правый край; лист едет за ней в 31 декабря
    function leave() {
      const er = el.getBoundingClientRect(), W = er.width, H = er.height, ctm = svg.getScreenCTM(), b = outline.getPointAtLength(0);
      const pt = svg.createSVGPoint();
      // низ огонька (начало контура) в координатах сцены
      pt.x = b.x * .88; pt.y = b.y * .88 + 30;
      const sp = pt.matrixTransform(ctm);
      const P0 = [sp.x - er.left, sp.y - er.top];
      threadY = Math.min(H - 150, Math.max(H * .45, P0[1] + 36));
      const P1 = [W + 48, threadY], C = [P0[0] + (W - P0[0]) * .45, Math.max(P0[1], threadY) + 46];
      trace.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const r = rope(trace), n2 = needle(trace);
      utils.set(ndl.g, { opacity: 0 });
      const st = { t: 0 };
      const draw = () => {
        const pts = []; for (let k = 0; k <= 24; k++) pts.push(qPt(P0, C, P1, st.t * k / 24));
        r.set(poly(pts));
        const a = qPt(P0, C, P1, st.t), a2 = qPt(P0, C, P1, Math.min(1, st.t + .02));
        n2.at(a[0], a[1], angOf(a[0], a[1], a2[0], a2[1]), 1.45);
      };
      draw();
      return animate(st, { t: 1, duration: 1300 * D, ease: 'inOutSine', onUpdate: draw, onComplete: draw }).then(() => n2.g.remove());
    }

    return {
      theme: 'night',
      enter() {
        sh.root.classList.add('is-night'); sh.snow.set(0.2, false);
        animate(sentEl, { opacity: [0, 1], duration: 300 * D });
        animate(dots, { opacity: (t) => +t.dataset.o, duration: 900 * D, delay: stagger(12 * D, { start: 1200 * D, from: 'random' }) });
        at(flyReaction, 1000);                       // посадка ~1,9 с
        at(grow, 1900 + 600);                        // пауза 0,6 с после посадки
        at(() => embroider().then(() => {
          K.reveal(after, 200, 500);
          // пауза на чтение, потом нить уходит за край и лист едет за ней
          at(() => leave().then(() => {
            animate(el, { translateX: [0, -el.offsetWidth], duration: 1200 * D, ease: 'inOutCubic',
              onComplete: () => { el.style.opacity = 0; sh.next.click(); } });
          }), 2600);
        }), 1900 + 600 + 700);
      },
      leave() { timers.forEach(clearTimeout); lfs.forEach((l) => l.stop && l.stop()); },
    };
  }

  // сцена 3: ночь 31.12 — нить входит слева, подшивает её «Мне не с кем праздновать», его ответ и в полночь завязывается узелком
  function night(el, sh) {
    el.innerHTML = `<div class="dec3">
      <p class="dec__date">31 декабря 2025</p>
      <p class="dec3__clock"><span class="dec3__h">23</span><i>:</i><span class="dec3__m">35</span></p>
      <div class="dec3__msgs"></div>
      <div class="dec3__cap"><p>В ту ночь нам обоим было грустно.</p><p>Но нить между нами уже была.</p></div></div>
      <svg class="dec3__svg" aria-hidden="true"></svg>`;
    const her = T('her', '23:35', 'Мне не с кем праздновать'), his = T('his', '23:55', 'Тоже грустно');
    const box = el.querySelector('.dec3__msgs'); box.appendChild(her.el); box.appendChild(his.el);
    const hEl = el.querySelector('.dec3__h'), mEl = el.querySelector('.dec3__m'), svg = el.querySelector('.dec3__svg');
    const cap = [...el.querySelectorAll('.dec3__cap p')], head = el.querySelectorAll('.dec__date, .dec3__clock');
    utils.set([...cap, ...head], { opacity: 0 });
    const timers = [], at = (fn, ms) => timers.push(setTimeout(fn, K.REDUCE ? 0 : ms));
    const clock = { t: 23 * 60 + 35 };
    const show = () => { const t = Math.round(clock.t) % (24 * 60); hEl.textContent = String(Math.floor(t / 60)).padStart(2, '0'); mEl.textContent = String(t % 60).padStart(2, '0'); };
    const tick = (to, ms) => animate(clock, { t: to, duration: K.REDUCE ? 0 : ms, ease: 'inOutSine', onUpdate: show, onComplete: show });
    // раскладка от высоты, на которой нить вошла: её сообщение стоит прямо на нити, его — ниже
    const textBox = (n) => { const rg = document.createRange(); rg.selectNodeContents(n.querySelector('.msg__text')); const b = rg.getBoundingClientRect(), er = el.getBoundingClientRect(); return { l: b.left - er.left, r: b.right - er.left, b: b.bottom - er.top, t: b.top - er.top }; };
    function layout() {
      const er = el.getBoundingClientRect(), W = er.width, H = er.height;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const clockB = el.querySelector('.dec3__clock').getBoundingClientRect().bottom - er.top;
      const capT = el.querySelector('.dec3__cap').getBoundingClientRect().top - er.top;
      const hh = her.el.offsetHeight, sh2 = his.el.offsetHeight;
      let y0 = threadY || H * .55;
      y0 = Math.max(clockB + hh + 30, Math.min(y0, capT - sh2 - 110));
      const mT = box.getBoundingClientRect().top - er.top;
      her.el.style.top = (y0 - hh - 4 - mT) + 'px';
      his.el.style.top = (y0 + 58 - mT) + 'px';
      const a = textBox(her.el), b = textBox(his.el);
      const ya = y0 + 2, yb = b.b + 6;
      const g = { W, E: [-8, (threadY ? threadY : y0) + 4], A1: [a.l - 8, ya], B1: [a.r + 7, ya], A2: [b.r + 8, yb], B2: [b.l - 6, yb] };
      g.N0 = [-46, g.E[1] - 26]; g.C1 = [g.A1[0] * .5, Math.min(g.E[1], ya) - 46];
      g.C2 = [Math.min(W - 12, Math.max(a.r, b.r) + 46), (ya + yb) / 2 + 14];
      const L1 = Math.hypot(g.A1[0] - g.E[0], g.A1[1] - g.E[1]), L2 = Math.hypot(g.A2[0] - g.B1[0], g.A2[1] - g.B1[1]);
      g.full1 = Math.min(L1 * .1, 42); g.full2 = Math.min(L2 * .12, 54);
      g.taut1 = L1 * .02; g.taut2 = L2 * .02;
      // узелок: игла делает петлю у начала его слов и затягивает её; хвостик свисает
      g.K = [g.B2[0], yb]; g.KC = [g.K[0] - 4, yb - 7]; g.T = [g.K[0] - 3, yb + 24];
      return g;
    }
    // ряд стежков под строкой: ~2/3 шага видно, остальное нить идёт с изнанки
    const stitchesOf = (x0, x1, y) => { const out = [], dir = Math.sign(x1 - x0), len = Math.abs(x1 - x0), n = Math.max(3, Math.round(len / 23)), step = len / n;
      for (let i = 0; i < n; i++) { const s = x0 + dir * i * step; out.push({ s, e: s + dir * step * .66, y }); } return out; };

    // всё движение задаёт anime.js, а один покадровый рендер собирает из этого состояния форму нити
    const st = { n1: 0, sag1: 0, k1: 0, n2: 0, sag2: 0, k2: 0, lp: 0, tight: 0, out: 0, sw1: 0, sw2: 0, sw3: 0 };
    let G = null, raf = 0, ropes = null, ndl = null, knot = null, sts1 = [], sts2 = [], loopPts = [];
    const spring = (o) => (K.REDUCE ? { duration: 0 } : { ease: springEase(o) });
    function build() {
      G = layout();
      const back = svgEl('g', {}, svg), mid = svgEl('g', {}, svg);
      ropes = { s1: rope(back), s2: rope(back), tail: rope(mid) };
      sts1 = stitchesOf(G.A1[0], G.B1[0], G.A1[1]).map((t) => Object.assign(t, { r: rope(mid, 'dec-rope--st') }));
      sts2 = stitchesOf(G.A2[0], G.B2[0], G.A2[1]).map((t) => Object.assign(t, { r: rope(mid, 'dec-rope--st') }));
      knot = svgEl('circle', { class: 'dec3__knot', cx: G.K[0], cy: G.K[1], r: 0 }, mid);
      ndl = needle(svg);
      // петля: 1.15 оборота вокруг KC, затем к концу хвостика
      const r = Math.hypot(G.K[0] - G.KC[0], G.K[1] - G.KC[1]), a0 = Math.atan2(G.K[1] - G.KC[1], G.K[0] - G.KC[0]);
      loopPts = [];
      for (let i = 0; i <= 44; i++) { const a = a0 - (i / 44) * Math.PI * 2.3; loopPts.push({ a, r }); }
    }
    function loopShape(tight) {
      // петля стягивается к узлу: радиус уходит в ноль, центр съезжает к узелку
      const c = [G.KC[0] + (G.K[0] - G.KC[0]) * tight, G.KC[1] + (G.K[1] - G.KC[1]) * tight];
      return loopPts.map((p) => [c[0] + Math.cos(p.a) * p.r * (1 - tight), c[1] + Math.sin(p.a) * p.r * (1 - tight)]);
    }
    function stitchRow(sts, k, y, x0, x1) {
      const x = x0 + (x1 - x0) * k, dir = Math.sign(x1 - x0);
      let gap = false;
      sts.forEach((t) => {
        const past = dir > 0 ? x - t.s : t.s - x;
        if (past <= 0) { t.r.set(''); return; }
        const e = dir > 0 ? Math.min(x, t.e) : Math.max(x, t.e);
        if ((dir > 0 && x > t.e) || (dir < 0 && x < t.e)) { if ((dir > 0 ? x - t.e : t.e - x) < Math.abs(t.e - t.s) * .56) gap = true; }
        t.r.set(`M${f1(t.s)} ${f1(y)} Q${f1((t.s + e) / 2)} ${f1(y - 2.2)} ${f1(e)} ${f1(y)}`);
      });
      return { x, gap };
    }
    function render(now) {
      const t = now / 1000, g = G;
      const w1 = Math.sin(t * 1.9) * 2.2 * st.sw1, w2 = Math.sin(t * 1.5 + 1.3) * 2.6 * st.sw2, w3 = Math.sin(t * 2.4 + .4) * 1.8 * st.sw3;
      let nx = null, ny = 0, na = 0, ns = 1, no = 1;
      // 1) нить входит слева и тянется за иглой к её словам
      if (st.n1 > 0) {
        const tip = st.n1 >= 1 ? g.A1 : qPt(g.N0, g.C1, g.A1, st.n1);
        ropes.s1.set(hang(g.E[0], g.E[1], tip[0], tip[1], st.sag1 + Math.sin(t * 1.3) * 1.2 * st.sw1, w1));
        if (st.n1 < 1) { const p2 = qPt(g.N0, g.C1, g.A1, Math.min(1, st.n1 + .02)); nx = tip[0]; ny = tip[1]; na = angOf(tip[0], tip[1], p2[0], p2[1]); }
      }
      // 2) стежки под её строкой
      if (st.n1 >= 1 && st.k1 > 0 && st.n2 === 0) { const r = stitchRow(sts1, st.k1, g.A1[1], g.A1[0], g.B1[0]); nx = r.x; ny = g.A1[1]; na = r.gap ? 26 : -5; no = r.gap ? .55 : 1; ns = r.gap ? .9 : 1; }
      else if (st.k1 > 0) stitchRow(sts1, st.k1, g.A1[1], g.A1[0], g.B1[0]);
      // 3) от конца её слов нить провисает к его словам
      if (st.n2 > 0) {
        const tip = st.n2 >= 1 ? g.A2 : qPt(g.B1, g.C2, g.A2, st.n2);
        ropes.s2.set(hang(g.B1[0], g.B1[1], tip[0], tip[1], st.sag2 + Math.sin(t * 1.1 + .7) * 1.5 * st.sw2, w2));
        if (st.n2 < 1) { const p2 = qPt(g.B1, g.C2, g.A2, Math.min(1, st.n2 + .02)); nx = tip[0]; ny = tip[1]; na = angOf(tip[0], tip[1], p2[0], p2[1]); }
      }
      // 4) стежки под его строкой (справа налево)
      if (st.n2 >= 1 && st.k2 > 0 && st.lp === 0) { const r = stitchRow(sts2, st.k2, g.A2[1], g.A2[0], g.B2[0]); nx = r.x; ny = g.A2[1]; na = r.gap ? 154 : 185; no = r.gap ? .55 : 1; ns = r.gap ? .9 : 1; }
      else if (st.k2 > 0) stitchRow(sts2, st.k2, g.A2[1], g.A2[0], g.B2[0]);
      // 5) полночь: петля, узелок и свисающий хвостик
      if (st.lp > 0) {
        const lp = loopShape(st.tight), n = Math.max(2, Math.round(lp.length * Math.min(1, st.lp / .7)));
        const pts = lp.slice(0, n);
        if (st.lp > .7) {
          const u = (st.lp - .7) / .3, end = lp[lp.length - 1];
          const sag = 5 + Math.sin(t * 1.7) * 1.4 * st.sw3;
          for (let i = 1; i <= 12; i++) { const v = (i / 12) * u; pts.push([end[0] + (g.T[0] + w3 - end[0]) * v, end[1] + (g.T[1] - end[1]) * v + Math.sin(Math.PI * v) * sag * u]); }
        }
        ropes.tail.set(poly(pts));
        if (st.out < 1) {
          const tip = pts[pts.length - 1], pr = pts[Math.max(0, pts.length - 3)];
          nx = tip[0] + (-26) * st.out; ny = tip[1] + 34 * st.out; na = angOf(pr[0], pr[1], tip[0], tip[1]); no = 1 - st.out;
        }
        knot.setAttribute('r', (3.4 * st.tight).toFixed(2));
      }
      if (nx === null) utils.set(ndl.g, { opacity: 0 });
      else { ndl.at(nx, ny, na, ns); utils.set(ndl.g, { opacity: no }); }
    }
    const loopFn = (now) => { render(now); raf = requestAnimationFrame(loopFn); };
    return {
      theme: 'night',
      enter() {
        window.THREAD && THREAD.yieldScene();   // своя нить сцены: общая игла уходит под бумагу
        sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0.45, false);
        K.reveal([...head], 100, 200);
        requestAnimationFrame(() => {
          build();
          raf = requestAnimationFrame(loopFn);
          const D = K.REDUCE ? 0 : 1, g = G;
          // 1) игла тянет нить слева к её сообщению; нить натянута, а как игла воткнулась — оседает и качается
          st.sag1 = g.taut1;
          animate(st, { n1: [0, 1], duration: 1500 * D, delay: 300 * D, ease: 'inOutSine' });
          K.reveal([her.el], 1300, 0);
          at(() => {
            animate(st, { sag1: g.full1, ...spring({ mass: 1, stiffness: 90, damping: 5 }) });
            animate(st, { sw1: 1, duration: 1800 * D, ease: 'inQuad' });
          }, 1800);
          const d1 = Math.max(800, Math.abs(g.B1[0] - g.A1[0]) * 6.5);
          at(() => { animate(st, { k1: [0, 1], duration: d1 * D, ease: 'linear' }); }, 1850);
          at(() => { tick(23 * 60 + 55, 1600); }, 2300);
          // 2) от конца её слов игла уводит нить вниз, к его ответу
          const t2 = 1850 + d1 + 150;
          st.sag2 = g.taut2;
          at(() => { animate(st, { n2: [0, 1], duration: 1500 * D, ease: 'inOutSine' }); }, t2);
          K.reveal([his.el], t2 + 900, 0);
          at(() => {
            animate(st, { sag2: g.full2, ...spring({ mass: 1, stiffness: 70, damping: 4.5 }) });
            animate(st, { sw2: 1, duration: 2000 * D, ease: 'inQuad' });
          }, t2 + 1500);
          const d2 = Math.max(700, Math.abs(g.B2[0] - g.A2[0]) * 6.5), t3 = t2 + 1550;
          at(() => { animate(st, { k2: [0, 1], duration: d2 * D, ease: 'linear' }); }, t3);
          // 3) ровно к полуночи — петля и узелок
          const t4 = t3 + d2 + 100;
          at(() => { tick(24 * 60, 1300); }, t4 - 500);
          at(() => { animate(st, { lp: [0, 1], duration: 1100 * D, ease: 'inOutSine' }); }, t4);
          at(() => {
            animate(st, { tight: 1, ...spring({ mass: 1, stiffness: 160, damping: 9 }) });
            animate(st, { out: 1, duration: 700 * D, ease: 'inQuad' });
            animate(st, { sw3: 1, duration: 1200 * D, ease: 'inQuad' });
            if (!K.REDUCE) animate(knot, { scale: [1, 1.35, 1], duration: 600, delay: 250, ease: 'outBack' });
          }, t4 + 1150);
          K.reveal(cap, t4 + 2100, 700);
          at(() => sh.showNext(), t4 + 3700);
        });
      },
      leave() { timers.forEach(clearTimeout); cancelAnimationFrame(raf); },
    };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Декабрь 2025', steps: 3, onClose });
    K.run(sh, [typing, flame, night]);
  }
  window.STOP_PAGES[0] = { open };
})();
