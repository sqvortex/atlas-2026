/* Остановка 6 — Май: «Обнимаю одеяльце — подушку» (06–07.05, время Лизы UTC+3). */
(() => {
  'use strict';
  const { animate, utils } = anime;
  const K = window.StopKit, { T } = K;

  // зажать экран — «обнять»
  function hug(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="hug">
      <div class="thread hug__t1"></div>
      <button class="hug__btn" type="button" aria-label="Зажми, чтобы обнять">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="hug__ring" cx="60" cy="60" r="52"/><circle class="hug__fill" cx="60" cy="60" r="52"/></svg>
        <span>Зажми и&nbsp;держи</span>
      </button>
      <div class="thread hug__t2"></div>
    </div></div>`;
    const m1 = [T('his', '03:45', 'Спокойной ночи 🥰'), T('her', '03:45', 'Сладких снов🥰'), T('his', '03:45', 'Обнимаю одеяльце 😊')];
    const m2 = [T('her', '03:46', 'Подушку))')];
    m1.forEach((m) => el.querySelector('.hug__t1').appendChild(m.el));
    m2.forEach((m) => el.querySelector('.hug__t2').appendChild(m.el));
    const btn = el.querySelector('.hug__btn'), fill = el.querySelector('.hug__fill');
    const C = 2 * Math.PI * 52; fill.style.strokeDasharray = C; fill.style.strokeDashoffset = C;
    let prog = null, done = false;
    const st = { p: 0 };
    const draw = () => { fill.style.strokeDashoffset = C * (1 - st.p); };
    const down = (e) => { e.preventDefault(); if (done) return; prog && prog.pause(); prog = animate(st, { p: 1, duration: K.REDUCE ? 0 : 1600 * (1 - st.p), ease: 'linear', onUpdate: draw, onComplete: finish }); };
    const up = () => { if (done) return; prog && prog.pause(); prog = animate(st, { p: 0, duration: 400, ease: 'outQuad', onUpdate: draw }); };
    btn.addEventListener('pointerdown', down); btn.addEventListener('pointerup', up); btn.addEventListener('pointerleave', up); btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    function finish() {
      done = true;
      animate(btn, { scale: [1, 1.12, 0], opacity: [1, 1, 0], duration: K.REDUCE ? 0 : 700, ease: 'inOutQuad', onComplete: () => { btn.style.display = 'none'; } });
      K.reveal(m2.map((m) => m.el), 600, 0);
      K.later(() => sh.showNext(), 1800);
    }
    utils.set([btn, ...m2.map((m) => m.el)], { opacity: 0 });
    return {
      enter() {
        sh.snow.set(0, false);
        K.reveal(m1.map((m) => m.el), 200, 700);
        animate(btn, { opacity: [0, 1], scale: [0.9, 1], duration: 600, delay: K.REDUCE ? 0 : 2400, ease: 'outCubic' });
      },
    };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Май 2026', steps: 5, onClose, cls: 'is-night' });
    K.run(sh, [
      K.coverScene({ count: 'Остановка 6 из 12', name: 'Обнимаю одеяльце — подушку', time: '00:36', place: '6 мая, ночь', lead: 'После полуночи шестого мая мы впервые сказали это прямо.', snow: 0, white: true }),
      K.chatScene({ groups: () => [{ sep: '6 мая', msgs: [
        T('her', '00:32', 'Не ну правда) на столько комфортик мне с тобой, что когда мы расходимся спать, у меня включается воображение иногда, что я тебя обнимаю (подушку). Желание сильное какое то прям🥺'),
        T('her', '00:32', 'Пум пум пууум'), T('his', '00:33', 'Пум пум пум 🥰'),
        T('his', '00:36', 'Ты мне нравишься сильно 🥺'),
        T('his', '00:37', 'Ну а вдруг я тебя как-то обижу и ты просто пропадешь 🙁'),
        T('her', '00:41', 'А ты думаешь я не боюсь, что ты пропадешь?'), T('her', '00:41', 'Тоже очень сильно боюсь'), T('her', '00:41', 'Но верю))'), T('her', '00:41', 'В хорошее'),
        T('his', '00:41', 'Не пропадем, не я, не ты'),
        T('his', '00:43', 'Со второй подушкой ложусь'),
      ] }], gap: 750 }),
      K.chatScene({ groups: () => [{ sep: '7 мая', msgs: [
        T('his', '03:41', 'Ну да, я и надеюсь на это, но все же нужно получше узнать друг друга пока что через интернет, мы каждый день узнаем что-то новое друг о друге.'),
        T('his', '03:42', 'И если все хорошо будет, полечу за 5к км встретится с тобой'),
        T('her', '03:43', 'Или я🫣'),
        T('his', '03:44', 'Но я надеюсь'), T('his', '03:44', '🥰'),
      ] }], gap: 900 }),
      hug,
      K.finalScene({ l1: 'Не пропадём,', l2: 'ни я, ни ты.', note: 'Май пройден. Нить идёт дальше, к июню.', night: false }),
    ]);
  }
  window.STOP_PAGES[5] = { open };
})();
