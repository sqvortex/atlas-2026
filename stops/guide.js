/* Титул → путь: нити у края больше нет, игла видна только в момент перехода (stops/thread.js).
   Нажатие «Начать путь»: игла выходит из кнопки, одним броском протыкает Нижний Новгород и уходит в бумагу,
   там расходится круг, и app.js сразу делает зум (короткая нитка за иглой утягивается в прокол уже во время зума).
   Включается только после конверта (intro.js зовёт GUIDE.adopt()); app.js перед полётом ждёт GUIDE.sew(). */
(() => {
  'use strict';
  let active = false, busy = false;
  const T = () => window.THREAD;
  const btn = () => document.getElementById('btnStart');
  const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

  // после конверта: лист титула чистый, нитки на нём нет
  function adopt() {
    if (!T() || !btn()) return;
    active = true;
    T().setTheme(''); T().tipKnot(false); T().hide();
  }

  function nnPoint() {
    const lb = [...document.querySelectorAll('#labels .lb-end')].find((n) => /Нижний/.test(n.textContent));
    const mk = lb && lb.previousElementSibling;
    const r = (mk || lb).getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }

  function sew() {
    if (!active || busy || !T()) return Promise.resolve();
    busy = true;
    const t = T(), r = btn().getBoundingClientRect(), nn = nnPoint();
    const from = [r.left + r.width / 2, r.top + 4];
    // дуга вверх: игла выходит из кнопки и бросается к Нижнему
    const mid = [(from[0] + nn[0]) / 2 + (nn[0] < from[0] ? 30 : -30), Math.min(from[1], nn[1]) - 40];
    return (async () => {
      await t.emerge(from, norm(mid[0] - from[0], mid[1] - from[1]), { ring: false, dur: 260 });
      await t.moveAlong([mid, nn], { dur: 760, ease: 'inOutCubic' });
      await t.dive({ dur: 240 });
      // нитка утягивается в прокол уже на фоне зума
      t.pullThrough({ dur: 600 });
      active = false; busy = false;
    })();
  }

  window.GUIDE = { adopt, sew };
})();
