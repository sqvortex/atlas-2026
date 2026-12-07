/* Остановка 5 — Апрель: «Доброе утро в 7» (03.04, 10.04, 20.04; время Лизы UTC+3). */
(() => {
  'use strict';
  const { animate, utils, stagger } = anime;
  const K = window.StopKit, { T } = K;

  // «две Беларуси вдоль»
  function walk(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="quote">
      <p class="quote__time">3 апреля, ты смотришь на карту</p><div class="thread"></div>
    </div></div>`;
    const msgs = [T('her', '16:34', 'А так мы рядышком'), T('her', '16:34', 'Сейчас'), T('his', '16:35', 'Две Беларуси вдоль'), T('his', '16:35', 'Рядышком'), T('her', '16:35', 'За недельку дойти можно'), T('her', '16:35', 'Пешочком')];
    msgs.forEach((m) => el.querySelector('.thread').appendChild(m.el));
    utils.set(el.querySelector('.quote__time'), { opacity: 0 });
    return {
      enter() {
        sh.snow.set(0, true);
        K.reveal([el.querySelector('.quote__time'), ...msgs.map((m) => m.el)], 200, 550);
        K.later(() => sh.showNext(), 200 + msgs.length * 550 + 600);
      },
    };
  }

  // ритуал «доброго утра»: в 7 он просыпается, чтобы написать ей первым
  function morning(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="quote">
      <p class="quote__time">10 апреля, 18:10</p>
      <div class="thread"></div>
      <p class="alarm__count">В апреле у нас было 34 «доброго утра» и&nbsp;31 «сладких снов»</p>
    </div></div>`;
    const msgs = [T('his', '18:10', 'Привязался к балбесику сильно'), T('his', '18:10', 'Что даже в 7 просыпаюсь чтоб написать доброе утро'), T('her', '18:11', 'Хыхы'), T('his', '18:11', 'Это хыхы'), T('his', '18:11', 'Вообще добивает')];
    msgs.forEach((m) => el.querySelector('.thread').appendChild(m.el));
    const head = el.querySelector('.quote__time'), count = el.querySelector('.alarm__count');
    utils.set([head, count], { opacity: 0 });
    return {
      enter() {
        sh.snow.set(0, true);
        K.reveal([head, ...msgs.map((m) => m.el)], 200, 650);
        K.later(() => { animate(count, { opacity: [0, 1], translateY: [8, 0], duration: 700, ease: 'outCubic' }); const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: 'smooth' }); }, 200 + (msgs.length + 1) * 650);
        K.later(() => sh.showNext(), 200 + (msgs.length + 1) * 650 + 900);
      },
    };
  }

  function letter(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="letter">
      <p class="letter__head">Владислав, 20 апреля, 02:57</p>
      <div class="letter__body">
        <p>…Вроде бы и общаемся днями, и веселимся, когда в дс, и смотрим разные фильмы, в общем и целом - суперски проводим время; и практически всегда это время - <span class="hl">самое лучшее время за целый день</span>.</p>
        <p>На протяжении последнего месяца, я каждый день жду момента, когда мы встретимся в дискорде и пойдем заниматься различной фигней, которая нравится нам обоим.</p>
        <p>Очень сильно хочу чтобы мы всегда говорили.. не просто разговаривали, а именно говорили.</p>
      </div>
      <p class="letter__head" style="margin-top:26px">Владислав, 03:00</p>
      <div class="letter__body"><p>А теперь можно и спать, чтобы успеть немного выспаться до 7 часов, чтобы пожелать тебе доброго утра 😊</p></div>
      <p class="letter__sign">Лиза, 06:38: Доброго утра💓</p>
    </div></div>`;
    const ps = el.querySelectorAll('.letter__body p'), sign = el.querySelector('.letter__sign');
    return {
      enter() {
        sh.snow.set(0, true);
        K.reveal(ps, 300, 1000);
        animate(sign, { opacity: [0, 1], translateY: [10, 0], duration: 800, delay: K.REDUCE ? 0 : 300 + ps.length * 1000 + 300, ease: 'outCubic' });
        K.later(() => { const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: 'smooth' }); }, 300 + ps.length * 1000);
        K.later(() => sh.showNext(), 300 + ps.length * 1000 + 1000);
      },
    };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Апрель 2026', steps: 3, onClose });
    K.run(sh, [
      walk, morning, letter,
    ]);
  }
  window.STOP_PAGES[4] = { open };
})();
