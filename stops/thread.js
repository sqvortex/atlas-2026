/* Одна нить через весь сайт: одна красная нить и одна игла поверх всех экранов.
   Игла ведёт: шьёт по листу, впивается в бумагу в одном месте и выходит на следующем листе в том же месте
   или там, куда ведёт путь. Пройденные стежки остаются на своём листе и уходят вместе с ним.
   Нить не дрожит и не дёргается: она лежит там, где прошла игла, и двигается только вместе с иглой.

   Кто зовёт:
   - lock.js: после верного слова игла выходит из Нижнего на компасе и уходит в нитку конверта;
   - guide.js: от конверта до «Начать путь» и дротиком в Нижний на карте (дальше ведёт игла карты);
   - kit.js (Shell): каждая остановка — игла впивается в карту, выходит на листе, ведёт к «Дальше»;
   - app.js: передаёт точку иглы карты (THREAD.origin) и возвращает иглу карты после остановки. */
(() => {
  'use strict';
  const { animate } = anime;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = (ms) => (REDUCE ? 0 : ms);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; };
  const f1 = (n) => n.toFixed(1);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wait = (ms) => new Promise((r) => setTimeout(r, D(ms)));
  const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

  // игла как на карте: ушко в (0.6, 0), остриё в (28, 0), масштаб 1.45
  const NK = 1.45, NL = (28 - 0.6) * NK;

  let svg, live, needle, ring, probe, knotEl;
  const st = {
    runs: [],          // видимые куски живой нити (между ними нить шла под бумагой)
    anchor: null,      // функция: где сейчас начало нити (если оно уезжает вместе с листом)
    trim: 0,           // сколько нити уже протянуто в прокол (с начала)
    tip: [0, 0], u: [1, 0], sc: 1, shown: false,
    tipKnot: false,    // узелок бежит за свободным концом нити
  };
  let raf = 0, busy = 0, gen = 0;

  function build() {
    if (svg) return;
    svg = el('svg', { id: 'thread', 'aria-hidden': 'true' });
    document.body.appendChild(svg);
    probe = el('path', { class: 'th-probe' }, svg);
    live = rope(svg);
    ring = el('circle', { class: 'th-ring', r: 0, cx: -50, cy: -50 }, svg);
    knotEl = el('circle', { class: 'th-knot', r: 3.2, cx: -50, cy: -50 }, svg);
    knotEl.style.opacity = 0;
    needle = el('g', { class: 'th-needle' }, svg);
    el('path', { class: 'th-needle__body', d: 'M-3.2 0 C-3.2 -1.8 2 -2 7 -1.55 L24.5 -.38 L28 0 L24.5 .38 L7 1.55 C2 2 -3.2 1.8 -3.2 0Z' }, needle);
    el('ellipse', { class: 'th-needle__eye', cx: .6, cy: 0, rx: 2.3, ry: .5 }, needle);
    el('path', { class: 'th-needle__shine', d: 'M5.5 -.75 L22 -.2' }, needle);
    addEventListener('resize', () => { svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`); kick(); });
    svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
  }
  function rope(parent, cls) {
    const g = el('g', { class: 'th-rope' + (cls ? ' ' + cls : '') }, parent);
    const parts = ['sh', 'base', 'ply', 'hi'].map((c) => el('path', { class: 'th-rope__' + c }, g));
    return { g, set(d) { parts.forEach((p) => p.setAttribute('d', d)); } };
  }

  // ---------- геометрия нити ----------
  const eye = () => [st.tip[0] - st.u[0] * NL * st.sc, st.tip[1] - st.u[1] * NL * st.sc];
  function smooth(run) {
    if (run.length < 2) return '';
    let d = `M${f1(run[0][0])} ${f1(run[0][1])}`;
    for (let i = 1; i < run.length - 1; i++) { const mx = (run[i][0] + run[i + 1][0]) / 2, my = (run[i][1] + run[i + 1][1]) / 2; d += `Q${f1(run[i][0])} ${f1(run[i][1])} ${f1(mx)} ${f1(my)}`; }
    const e = run[run.length - 1]; return d + `L${f1(e[0])} ${f1(e[1])}`;
  }
  // протягивание в прокол: срезаем первые k пикселей нити
  function trimRuns(runs, k) {
    const out = [];
    for (const r of runs) {
      if (k <= 0) { out.push(r); continue; }
      let i = 1, acc = 0;
      for (; i < r.length; i++) {
        const sl = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
        if (acc + sl >= k) { const t = (k - acc) / (sl || 1); out.push([[r[i - 1][0] + (r[i][0] - r[i - 1][0]) * t, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * t], ...r.slice(i)]); k = 0; break; }
        acc += sl;
      }
      if (i >= r.length) k -= acc;
    }
    return out;
  }
  const runsLen = (runs) => runs.reduce((s, r) => { for (let i = 1; i < r.length; i++) s += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); return s; }, 0);
  function current() {
    let runs = st.runs.map((r) => r.slice());
    if (st.anchor && runs.length && runs[0].length) runs[0][0] = st.anchor();
    if (st.shown && runs.length) runs[runs.length - 1].push(eye());
    if (st.trim > 0) runs = trimRuns(runs, st.trim);
    return runs;
  }
  function render() {
    const runs = current();
    live.set(runs.map(smooth).join(''));
    if (st.tipKnot && knotEl) {
      const r = runs.find((q) => q.length > 1);
      if (r) { knotEl.setAttribute('cx', f1(r[0][0])); knotEl.setAttribute('cy', f1(r[0][1])); knotEl.style.opacity = 1; } else knotEl.style.opacity = 0;
    }
    const e = eye(), ang = Math.atan2(st.u[1], st.u[0]) * 180 / Math.PI;
    needle.style.visibility = st.shown ? 'visible' : 'hidden';
    needle.setAttribute('transform', `translate(${f1(e[0])} ${f1(e[1])}) rotate(${f1(ang)}) scale(${(NK * Math.max(0.001, st.sc)).toFixed(3)} ${NK})`);
  }
  function kick() { if (!raf && svg) raf = requestAnimationFrame(tick); }
  function tick() { raf = 0; render(); if (busy > 0 || st.anchor) raf = requestAnimationFrame(tick); }
  // все анимации нити — через play: пока она идёт, кадры рисуются
  function play(target, params) {
    busy++; kick();
    const a = animate(target, { ...params, duration: D(params.duration || 0) });
    return a.then(() => { busy = Math.max(0, busy - 1); kick(); }, () => { busy = Math.max(0, busy - 1); });
  }
  const record = () => {
    const r = st.runs[st.runs.length - 1]; if (!r) return;
    const e = eye(), l = r[r.length - 1];
    if (!l || Math.hypot(e[0] - l[0], e[1] - l[1]) > 2.5) r.push(e);
  };

  // ---------- движения иглы ----------
  // Catmull-Rom через точки → кубические сплайны, по ним идёт остриё (см. curveFrom)
  /** Остриё идёт через точки, нить ложится следом. lead — точка «до старта» для плавного выхода по текущему направлению. */
  function moveAlong(pts, o = {}) {
    const g = gen;
    const start = st.tip.slice();
    const P = [start, ...pts];
    // первая контрольная точка — по текущему направлению иглы, чтобы не было излома
    const lead = [start[0] - st.u[0] * 30, start[1] - st.u[1] * 30];
    // путь без первого (служебного) сегмента
    probe.setAttribute('d', curveFrom(lead, P));
    const L = probe.getTotalLength();
    if (L < 1) return Promise.resolve();
    const dur = o.dur != null ? o.dur : clamp(420 + L * 2.1, 600, 2600);
    const s = { l: 0 };
    // Игла — жёсткий стержень на пути: остриё в точке l, ушко на том же пути в точке l − длина иглы.
    // Так игла поворачивает плавно, как вагончик по рельсам, ушко всегда лежит на нити, и нить выходит
    // ровно из ушка, без заносов и рывков на поворотах. До старта путь продолжает прежнее направление иглы.
    const u0 = st.u.slice(), nl = NL * st.sc;
    const eyeAt = (l) => (l >= nl ? probe.getPointAtLength(l - nl) : { x: start[0] - u0[0] * (nl - l), y: start[1] - u0[1] * (nl - l) });
    return play(s, {
      l: L, duration: dur, ease: o.ease || 'inOutSine',
      onUpdate: () => {
        if (g !== gen) return;
        const p = probe.getPointAtLength(s.l), q = eyeAt(s.l);
        if (nl > 0.5 && Math.hypot(p.x - q.x, p.y - q.y) > 0.5) st.u = norm(p.x - q.x, p.y - q.y);
        else { const a = probe.getPointAtLength(Math.min(L, s.l + 1.5)), b = probe.getPointAtLength(Math.max(0, s.l - 1.5)); if (Math.hypot(a.x - b.x, a.y - b.y) > 0.2) st.u = norm(a.x - b.x, a.y - b.y); }
        st.tip = [p.x, p.y];
        record();
      },
    });
  }
  function curveFrom(lead, P) {
    const all = [lead, ...P];
    let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
    for (let i = 1; i < all.length - 1; i++) {
      const p0 = all[i - 1], p1 = all[i], p2 = all[i + 1], p3 = all[i + 2] || p2;
      // касательные не длиннее самого отрезка: иначе после длинного участка кривая проскакивает точку
      // и возвращается назад (игла разворачивается остриём от кнопки)
      const seg = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const cap = (x, y) => { const l = Math.hypot(x, y), k = l > seg ? seg / l : 1; return [x * k, y * k]; };
      const t1 = cap((p2[0] - p0[0]) / 2, (p2[1] - p0[1]) / 2), t2 = cap((p3[0] - p1[0]) / 2, (p3[1] - p1[1]) / 2);
      const c1 = [p1[0] + t1[0] / 3, p1[1] + t1[1] / 3], c2 = [p2[0] - t2[0] / 3, p2[1] - t2[1] / 3];
      d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return d;
  }
  /** Игла стоит в точке (остриё в tip), видна сразу — продолжение иглы карты. */
  function placeAt(tip, u) {
    build(); st.tip = tip.slice(); st.u = norm(u[0], u[1]); st.sc = 1; st.shown = true;
    kick();
  }
  /** Игла выходит из бумаги в точке hole по направлению u: ушко остаётся в проколе, из него начинается нить. */
  function emerge(hole, u, o = {}) {
    build();
    st.u = norm(u[0], u[1]); st.sc = 0; st.tip = hole.slice(); st.shown = true;
    st.runs.push([hole.slice()]);
    if (o.ring !== false) pulse(hole, 0.45);
    const s = { k: 0 };
    return play(s, {
      k: 1, duration: o.dur || 520, ease: 'outCubic',
      onUpdate: () => { st.sc = s.k; st.tip = [hole[0] + st.u[0] * NL * s.k, hole[1] + st.u[1] * NL * s.k]; },
    });
  }
  /** Игла уходит в бумагу: остриё стоит в проколе, ушко идёт к нему, нить заканчивается в проколе. */
  function dive(o = {}) {
    if (!st.shown) return Promise.resolve();
    const hole = st.tip.slice();
    if (o.ring !== false) pulse(hole, 0.6);
    const s = { k: st.sc };
    return play(s, {
      k: 0, duration: o.dur || 420, ease: 'inQuad',
      onUpdate: () => { st.sc = s.k; record(); },
    }).then(() => {
      st.shown = false;
      const r = st.runs[st.runs.length - 1]; if (r) r.push(hole);
      kick();
    });
  }
  function pulse(p, a) {
    if (REDUCE) return;
    build();
    ring.setAttribute('cx', f1(p[0])); ring.setAttribute('cy', f1(p[1]));
    animate(ring, { r: [2, 22], opacity: [a, 0], duration: 800, ease: 'outQuart' });
  }
  /** Нить протягивается в последний прокол целиком (уходит под бумагу вслед за иглой). */
  function pullThrough(o = {}) {
    const total = runsLen(current());
    if (total < 1) { clear(); return Promise.resolve(); }
    const s = { k: 0 };
    if (knotEl) animate(knotEl, { opacity: 0, duration: D(200) });
    return play(s, { k: total, duration: o.dur || clamp(300 + total * 0.6, 500, 1100), ease: o.ease || 'inOutSine', onUpdate: () => { st.trim = s.k; } })
      .then(() => clear());
  }
  /** Пройденные стежки переходят на лист (уходят вместе с ним). toTip — нить уже дотянута до острия. */
  function commit(paperEl, o = {}) {
    let runs = current();
    if (o.toTip && st.shown && runs.length) runs[runs.length - 1].push(st.tip.slice());
    const d = runs.map(smooth).join('');
    // toTip: игла сразу уходит в прокол без нити (нить уже дотянута до острия и лежит на листе)
    st.runs = st.shown && !o.toTip ? [[eye().slice()]] : [];
    st.anchor = null; st.trim = 0;
    if (paperEl && d) {
      let p = paperEl.querySelector(':scope > svg.th-paper');
      if (!p) {
        p = el('svg', { class: 'th-paper' + (o.under ? ' th-paper--under' : ''), 'aria-hidden': 'true' });
        if (o.under) paperEl.insertBefore(p, paperEl.firstChild); else paperEl.appendChild(p);
      }
      const r = paperEl.getBoundingClientRect();
      p.setAttribute('viewBox', `${f1(r.left)} ${f1(r.top)} ${f1(r.width || innerWidth)} ${f1(r.height || innerHeight)}`);
      rope(p, theme.cls).set(d);
    }
    kick();
  }
  function clear() { st.runs = []; st.anchor = null; st.trim = 0; st.tipKnot = false; if (knotEl) knotEl.style.opacity = 0; kick(); }
  /** Узелок на кончике нити (начало), уходит вместе с нитью. */
  function knot(p) { build(); knotEl.setAttribute('cx', f1(p[0])); knotEl.setAttribute('cy', f1(p[1])); knotEl.style.opacity = 1; }
  function hide() {
    gen++;
    st.shown = false; clear();
  }
  /** Начало нити уезжает вместе с листом (fn → [x,y]); null — закрепить там, где оно сейчас. */
  function setAnchor(fn) {
    if (!fn && st.anchor && st.runs.length && st.runs[0].length) st.runs[0][0] = st.anchor();
    st.anchor = fn; kick();
  }

  /** Нить перегибается через край листа: дальше новый видимый кусок с того же места. */
  function split() {
    const e = eye(), r = st.runs[st.runs.length - 1];
    if (r) r.push(e.slice());
    st.runs.push([e.slice()]);
  }
  /** Длины видимых кусков нити (без протянутого). */
  const lengths = () => st.runs.map((r) => runsLen([r]));
  /** Свободный конец бежит вдоль нити, пока протянуто to пикселей (нить уходит в последний прокол). */
  function pullTo(to, o = {}) {
    const s = { k: st.trim };
    const d = o.dur != null ? o.dur : clamp(300 + Math.abs(to - st.trim) * 2.4, 500, 1600);
    return play(s, { k: to, duration: d, ease: o.ease || 'inOutSine', onUpdate: () => { st.trim = s.k; } });
  }
  /** Первый кусок нити целиком протягивается к следующему (конец перегибается через край). */
  function dropFirst(o = {}) {
    if (st.runs.length < 2) return Promise.resolve();
    const first = st.runs[0], L = runsLen([first]);
    return pullTo(st.trim + L, o).then(() => { if (st.runs[0] === first) { st.runs.shift(); st.trim = Math.max(0, st.trim - L); kick(); } });
  }
  function tipKnot(on) { build(); st.tipKnot = !!on; if (!on && knotEl) knotEl.style.opacity = 0; kick(); }

  // ---------- оформление под лист ----------
  const theme = { cls: '' };
  function setTheme(cls) { build(); theme.cls = cls || ''; svg.setAttribute('class', theme.cls); }
  function themeOf(root) { return root.classList.contains('is-fog') ? 'th--fog' : root.classList.contains('is-night') ? 'th--night' : ''; }

  // ---------- остановки (kit.js Shell) ----------
  // ход: игла карты впивается в карту → выходит на листе остановки в том же месте → стежок к левому полю →
  // выходит у нижнего края и ведёт к «Дальше». «Дальше» — игла протыкает кнопку, выходит на следующей сцене.
  let S = null;
  const queue = (fn) => { const s = S; s.q = s.q.then(() => (s === S && !s.closing ? fn() : null)).catch((e) => console.warn('THREAD', e)); return s.q; };
  function footY(sh) {
    const r = sh.next.getBoundingClientRect();
    let ty = 0; try { ty = new DOMMatrixReadOnly(getComputedStyle(sh.next).transform).m42 || 0; } catch (e) { /* ok */ }
    return r.top + r.height / 2 - ty;
  }
  // игла ждёт у левого поля под шапкой (остриё вниз), к «Дальше» идёт вниз по полю
  const topPt = (sh) => { const t = sh.root.querySelector('.stop__top'); return [15, (t ? t.getBoundingClientRect().bottom : 70) + 10]; };
  function btnPt(sh) { const r = sh.next.getBoundingClientRect(); return [r.left - 9, footY(sh)]; }
  function toBtn(sh) {
    const b = btnPt(sh), x = 15, tip = st.tip;
    const pts = [];
    if (tip[1] < b[1] - 90) pts.push([x, b[1] - 64]);
    pts.push([x + 26, b[1] - 3], [b[0] - 40, b[1]], b);
    return pts;
  }
  async function comeUp(sh) {
    if (!st.shown) await emerge(topPt(sh), [0, 1]);
    await moveAlong(toBtn(sh), { dur: 1400 });
  }
  const activeScene = (sh) => sh.scenesEl.querySelector('.scene.is-active') || sh.scenesEl.lastElementChild || sh.root;

  function attachShell(sh) {
    build(); gen++;
    const origin = THREAD.origin; THREAD.origin = null;
    S = { sh, q: Promise.resolve(), closing: false, yielded: false, wantBtn: false, atBtn: false };
    const s = S;
    clear(); st.shown = false;
    setTheme(themeOf(sh.root));
    s.mo = new MutationObserver(() => setTheme(themeOf(sh.root)));
    s.mo.observe(sh.root, { attributes: true, attributeFilter: ['class'] });

    queue(async () => {
      if (origin) {
        // игла карты (та же самая) впивается в карту, пока проявляется лист остановки
        placeAt(origin.tip, origin.u);
        await dive({ dur: 320 });
        clear();
        await wait(140);
        // и выходит на листе в той же точке, бежит к левому полю под шапкой и уходит туда, нить протягивается следом
        const hole = origin.tip, m = topPt(sh);
        const mid = [(hole[0] + m[0]) / 2, (hole[1] + m[1]) / 2 - 18];
        await emerge(hole, norm(mid[0] - hole[0], mid[1] - hole[1]));
        await moveAlong([mid, m], { dur: 850 });
        await dive({ dur: 260 });
        await pullThrough({ dur: 440 });
      }
      if (s.yielded) return;
      await emerge(topPt(sh), [0, 1]);
      if (s.wantBtn) { await moveAlong(toBtn(sh), { dur: 1400 }); s.atBtn = true; }
    });

    const show = sh.showNext;
    sh.showNext = function (...a) {
      show.apply(this, a);
      s.wantBtn = true;
      queue(async () => {
        s.yielded = false;
        if (s.atBtn) return;
        await comeUp(sh);
        s.atBtn = true;
      });
    };
    // «Дальше»: игла протыкает кнопку (стежки уходят вместе со сценой) и выходит уже на новой сцене
    sh.next.addEventListener('click', () => {
      if (s !== S || s.closing) return;
      s.wantBtn = false; s.atBtn = false;
      if (st.shown) { commit(activeScene(sh), { toTip: true }); dive({ dur: 260 }); }
      const g0 = gen;
      setTimeout(() => queue(async () => {
        if (g0 !== gen || s.yielded || s.closing || st.shown) return;
        await emerge(topPt(sh), [0, 1]);
        if (s.wantBtn && !s.atBtn) { await moveAlong(toBtn(sh), { dur: 1400 }); s.atBtn = true; }
      }), D(620));
    }, true);

    const close = sh.close;
    sh.close = function (...a) {
      if (s.closing) return;
      s.closing = true; s.mo.disconnect();
      if (st.shown) { commit(sh.root, { toTip: true }); dive({ dur: 300 }).then(() => { if (S === s) hide(); }); }
      else hide();
      return close.apply(this, a);
    };
  }
  /** Сцена со своей нитью (декабрь, январь, февраль): игла уходит под бумагу, пока сцена ведёт свою нить. */
  function yieldScene() {
    if (!S) return;
    const s = S; s.yielded = true; s.atBtn = false;
    queue(async () => {
      if (!s.yielded) return;
      if (st.shown) { commit(activeScene(s.sh), { toTip: true }); await dive({ dur: 300 }); }
    });
  }

  window.THREAD = {
    origin: null, NL,
    build, knot, placeAt, emerge, moveAlong, dive, pullThrough, commit, clear, hide, setAnchor, setTheme, pulse,
    attachShell, yieldScene, split, lengths, pullTo, dropFirst, tipKnot,
    get tip() { return st.tip.slice(); }, get dir() { return st.u.slice(); }, get shown() { return st.shown; },
    newRun() { st.runs.push([]); },
  };
})();
