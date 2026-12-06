/* Ниточка-проводник: та же красная нить из конверта (stops/intro.js), её ведёт общая игла (stops/thread.js).
   Лист с конвертом улетает вверх, а игла выходит из узелка нитки и ведёт её вниз по левому полю к «Начать путь».
   Там игла спокойно лежит и показывает на кнопку. Нажатие: игла протыкает кнопку насквозь (под ней нить не видна),
   выходит справа, дугой уходит вправо и вверх и впивается в Нижний Новгород. Нить протягивается в прокол,
   дальше её ведёт игла карты (app.js делает зум в Нижний). Без дрожания и без свайпа.
   Включается только после конверта (intro.js зовёт GUIDE.adopt()); app.js перед полётом ждёт GUIDE.sew(). */
(() => {
  'use strict';
  let active = false, phase = 'off', pending = false;
  let resolveSew = null; const sewDone = new Promise((r) => { resolveSew = r; });
  const T = () => window.THREAD;
  const btn = () => document.getElementById('btnStart');
  // остриё у левого края кнопки, игла смотрит на неё
  const restTip = () => { const r = btn().getBoundingClientRect(); return [r.left - 10, r.top + r.height / 2]; };

  // ---------- 1. игла выходит из узелка и ведёт нить к кнопке ----------
  async function adopt(anchorFn) {
    if (!T() || !btn()) return;
    active = true; phase = 'fall';
    const W = innerWidth;
    T().setTheme(''); T().clear();
    // кончик нитки остаётся на листе карты узелком, игла выходит из него
    const H = innerHeight, r = restTip();
    const k = anchorFn ? anchorFn() : [W * 0.5, H - 60];
    const k0 = [Math.min(W - 30, Math.max(30, k[0])), Math.min(H - 46, Math.max(60, k[1]))];
    T().knot(k0);
    // петелька: от узелка влево под кнопкой, у левого поля разворот, остриё ложится к кнопке
    const x = Math.max(44, r[0] - 46);
    const low = Math.min(H - 24, Math.max(k0[1], r[1]) + 20);
    await T().emerge(k0, [-0.8, 0.45], { ring: false, dur: 520 });
    await T().moveAlong([
      [Math.max(x + 34, k0[0] - 70), low],
      [x, r[1] + 6],
      [r[0] - 34, r[1]],
      r,
    ], { dur: 2400 });
    phase = 'wait';
    if (pending) pierce();
  }

  // ---------- 2. нажатие: игла протыкает кнопку и уходит в Нижний ----------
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
    await t.moveAlong([[r.left + 6, cy]], { dur: 320, ease: 'inQuad' });
    await t.dive({ dur: 200, ring: false });
    // под кнопкой нить не видна — игла выходит с правого края
    await t.emerge([r.right - 4, cy], [1, -0.12], { ring: false, dur: 260 });
    // дугой вверх к Нижнему, заходит снизу
    const to = nnPoint();
    await t.moveAlong([
      [r.right + 34, cy - 30],
      [Math.max(r.right + 20, to[0] - 26), (cy + to[1]) / 2 + 20],
      [to[0] - 4, to[1] + 44],
      to,
    ], { dur: 1500 });
    await t.dive({ dur: 420 });
    // нить уходит в карту вслед за иглой; дальше её ведёт игла маршрута
    await t.pullThrough({ dur: 700 });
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
