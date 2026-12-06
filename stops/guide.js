/* Ниточка-проводник: та же красная нить из конверта (stops/intro.js), её ведёт общая игла (stops/thread.js).
   Лист с конвертом улетает вверх, а игла выходит из узелка нитки и ведёт её по полю у ближнего края экрана к «Начать путь»
   (в обход текста и шкалы). Там игла спокойно лежит сбоку и показывает на кнопку. Нажатие: игла протыкает кнопку и уходит
   в бумагу, нить с узелком утягивается в прокол, а в Нижнем Новгороде расходится круг: игла вышла там под бумагой,
   дальше её ведёт игла карты (app.js делает зум в Нижний). Без дрожания и без свайпа.
   Включается только после конверта (intro.js зовёт GUIDE.adopt()); app.js перед полётом ждёт GUIDE.sew(). */
(() => {
  'use strict';
  let active = false, phase = 'off', pending = false;
  let resolveSew = null; const sewDone = new Promise((r) => { resolveSew = r; });
  const T = () => window.THREAD;
  const btn = () => document.getElementById('btnStart');
  const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  // игла лежит сбоку от кнопки и смотрит на неё: right — справа (остриё у правого края), иначе слева
  let side = false;
  const restTip = (right) => { const r = btn().getBoundingClientRect(); return [right ? r.right + 10 : r.left - 10, r.top + r.height / 2]; };

  // ---------- 1. игла выходит из узелка и ведёт нить к кнопке ----------
  // Нить идёт только по свободному полю у края экрана: не перечёркивает подписи, шкалу и кнопку, без петель.
  // надписи титула и легенды: нить их не перечёркивает (ни узелком, ни стежком)
  function obstacles() {
    return ['.intro__title', '.intro__sub', '.scale__num', '.scale__bar', '.scale__cap']
      .map((q) => document.querySelector(q)).filter(Boolean)
      .map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0)
      .map((r) => ({ l: r.left - 12, t: r.top - 10, r: r.right + 12, b: r.bottom + 10 }));
  }
  const inside = (p, o) => p[0] > o.l && p[0] < o.r && p[1] > o.t && p[1] < o.b;
  async function adopt(anchorFn) {
    if (!T() || !btn()) return;
    active = true; phase = 'fall';
    const W = innerWidth, H = innerHeight;
    const k = anchorFn ? anchorFn() : [W * 0.5, H - 60];
    // лист с письмом сначала почти растворяется, и только потом нитка ложится на карту
    await new Promise((res) => setTimeout(res, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420));
    T().setTheme(''); T().clear();
    const k0 = [Math.min(W - 30, Math.max(30, k[0])), Math.min(H - 46, Math.max(60, k[1]))];
    // кончик нитки упал на подпись — сдвигаем его на поле рядом с ней, к ближнему краю экрана
    const obs = obstacles();
    for (const o of obs) {
      if (!inside(k0, o)) continue;
      const toLeft = k0[0] - o.l < o.r - k0[0];
      k0[0] = toLeft ? Math.max(18, o.l - 4) : Math.min(W - 18, o.r + 4);
    }
    const rb = btn().getBoundingClientRect();
    side = k0[0] >= (rb.left + rb.right) / 2;      // к ближнему краю
    const r = restTip(side), sg = side ? 1 : -1;
    const mx = side ? W - 16 : 16;                  // поле у края экрана
    // кончик нитки — узелок, он остаётся на месте и потом уходит вслед за нитью в прокол
    T().knot(k0); T().tipKnot(true);
    // к полю и вдоль него к кнопке, без возвратов назад (узелок может быть выше или ниже кнопки)
    const dy = r[1] - k0[1], vs = dy >= 0 ? 1 : -1;
    let y1 = k0[1] + vs * Math.min(40, Math.max(14, Math.abs(dy) * 0.3));
    // путь к полю не идёт по строке подписи: ровно по полю между строками
    const xa = Math.min(k0[0], mx), xb = Math.max(k0[0], mx);
    for (const o of obs) if (o.l < xb && o.r > xa && y1 > o.t && y1 < o.b) y1 = vs > 0 ? o.b + 2 : o.t - 2;
    const pts = [[mx - sg * 4, y1]];
    if (Math.abs(r[1] - y1) > 120) pts.push([mx, r[1] - vs * 70]);
    if (Math.abs(r[1] - y1) > 40) pts.push([mx - sg * 16, r[1] - vs * 12]);
    pts.push([r[0] + sg * 30, r[1]], r);
    await T().emerge(k0, norm(pts[0][0] - k0[0], pts[0][1] - k0[1]), { ring: false, dur: 520 });
    await T().moveAlong(pts, { dur: 2200 });
    phase = 'wait';
    if (pending) pierce();
  }

  // ---------- 2. нажатие: игла протыкает кнопку, под бумагой выходит в Нижнем ----------
  function nnPoint() {
    const lb = [...document.querySelectorAll('#labels .lb-end')].find((n) => /Нижний/.test(n.textContent));
    const mk = lb && lb.previousElementSibling;
    const r = (mk || lb).getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }
  async function pierce() {
    if (phase !== 'wait') { pending = true; return; }
    phase = 'pierce';
    const t = T(), r = btn().getBoundingClientRect(), cy = r.top + r.height / 2;
    // короткий укол в кнопку, игла уходит в бумагу
    await t.moveAlong([[side ? r.right - 6 : r.left + 6, cy]], { dur: 320, ease: 'inQuad' });
    await t.dive({ dur: 220, ring: false });
    // нить с узелком утягивается в прокол, а под бумагой игла приходит в Нижний: там расходится круг
    const total = t.lengths().reduce((a, b) => a + b, 0);
    await t.pullTo(total, { dur: 900 });
    t.clear();
    t.pulse(nnPoint(), 0.7);
    await new Promise((res) => setTimeout(res, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260));
    active = false; phase = 'off';
    resolveSew();
  }

  function sew() {
    if (!active) return Promise.resolve();
    pierce();
    return sewDone;
  }

  window.GUIDE = { adopt, sew };
})();
