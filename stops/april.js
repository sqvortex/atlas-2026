/* Остановка 5 — Апрель: «Доброе утро в 7» (03.04, 10.04, 20.04; время Лизы UTC+3). */
(() => {
  'use strict';
  const { animate, utils, stagger } = anime;
  const K = window.StopKit, { T } = K;

  // «две Беларуси вдоль» + маршрут пешком из его скриншота карты
  function walk(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="quote">
      <p class="quote__time">3 апреля, ты смотришь на карту</p><div class="thread"></div>
      <div class="route"><p class="route__num"><span class="route__km">0</span> км</p><p class="route__cap">пешком: 8 дней 11 часов 53 минуты. Так показала карта, которую я тебе прислал</p></div>
    </div></div>`;
    const msgs = [T('her', '16:34', 'А так мы рядышком'), T('her', '16:34', 'Сейчас'), T('his', '16:35', 'Две Беларуси вдоль'), T('his', '16:35', 'Рядышком'), T('her', '16:35', 'За недельку дойти можно'), T('her', '16:35', 'Пешочком')];
    msgs.forEach((m) => el.querySelector('.thread').appendChild(m.el));
    const route = el.querySelector('.route'), km = el.querySelector('.route__km');
    utils.set([el.querySelector('.quote__time'), route], { opacity: 0 });
    return {
      enter() {
        sh.snow.set(0, true);
        K.reveal([el.querySelector('.quote__time'), ...msgs.map((m) => m.el)], 200, 550);
        K.later(() => {
          animate(route, { opacity: [0, 1], translateY: [10, 0], duration: 600, ease: 'outCubic' });
          const o = { v: 0 };
          animate(o, { v: 1180, duration: K.REDUCE ? 0 : 1600, ease: 'outCubic', onUpdate: () => { km.textContent = Math.round(o.v).toLocaleString('ru-RU'); } });
          const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: 'smooth' });
        }, 200 + msgs.length * 550 + 300);
        K.later(() => sh.showNext(), 200 + msgs.length * 550 + 1600);
      },
    };
  }

  // будильник на 7:00
  function alarm(el, sh) {
    const ticks = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line x1="${100 + Math.sin(a) * 62}" y1="${110 - Math.cos(a) * 62}" x2="${100 + Math.sin(a) * 70}" y2="${110 - Math.cos(a) * 70}" class="ck-tick"/>`; }).join('');
    el.innerHTML = `<div class="scene__pad"><div class="alarm">
      <p class="quote__time">10 апреля, 18:10</p>
      <svg class="clock" viewBox="0 0 200 210" aria-label="Будильник">
        <g class="clock__bells"><path class="ck-bell" d="M40 52 A28 28 0 0 1 82 30 Z"/><path class="ck-bell" d="M160 52 A28 28 0 0 0 118 30 Z"/><line class="ck-leg" x1="62" y1="176" x2="48" y2="198"/><line class="ck-leg" x1="138" y1="176" x2="152" y2="198"/></g>
        <circle class="ck-face" cx="100" cy="110" r="78"/><circle class="ck-rim" cx="100" cy="110" r="72"/>${ticks}
        <text class="ck-num" x="100" y="58">12</text><text class="ck-num" x="100" y="174">6</text>
        <line class="ck-h" x1="100" y1="110" x2="100" y2="72" id="ckH"/><line class="ck-m" x1="100" y1="110" x2="100" y2="54" id="ckM"/><circle cx="100" cy="110" r="4" class="ck-pin"/>
      </svg>
      <p class="alarm__hint">Выключи будильник</p>
      <div class="thread"></div>
      <p class="alarm__count"></p>
    </div></div>`;
    const svg = el.querySelector('.clock'), H = el.querySelector('#ckH'), Mn = el.querySelector('#ckM'), hint = el.querySelector('.alarm__hint'), count = el.querySelector('.alarm__count');
    const setTime = (h, m) => { H.setAttribute('transform', `rotate(${(h % 12) * 30 + m * 0.5} 100 110)`); Mn.setAttribute('transform', `rotate(${m * 6} 100 110)`); };
    setTime(6, 58);
    let ring = null, done = false;
    const msgs = [T('his', '18:10', 'Привязался к балбесику сильно'), T('his', '18:10', 'Что даже в 7 просыпаюсь чтоб написать доброе утро'), T('her', '18:11', 'Хыхы'), T('his', '18:11', 'Это хыхы'), T('his', '18:11', 'Вообще добивает')];
    msgs.forEach((m) => el.querySelector('.thread').appendChild(m.el));
    utils.set([hint, count], { opacity: 0 });
    svg.addEventListener('click', () => {
      if (done || !ring) return; done = true; ring.pause(); utils.set(svg, { rotate: 0 });
      animate(hint, { opacity: 0, duration: 200 });
      K.reveal(msgs.map((m) => m.el), 200, 650);
      K.later(() => { count.innerHTML = 'В апреле у нас было 34 «доброго утра» и&nbsp;31 «сладких снов»'; animate(count, { opacity: [0, 1], duration: 700 }); const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: 'smooth' }); }, 200 + msgs.length * 650);
      K.later(() => sh.showNext(), 200 + msgs.length * 650 + 600);
    });
    return {
      enter() {
        sh.snow.set(0, true);
        const o = { m: 58 * 60 };
        animate(o, { m: 60 * 60, duration: K.REDUCE ? 0 : 1800, delay: 400, ease: 'inOutSine', onUpdate: () => setTime(6 + Math.floor(o.m / 3600), (o.m / 60) % 60), onComplete: () => {
          setTime(7, 0);
          ring = animate(svg, { rotate: [-4, 4], duration: 70, loop: true, alternate: true, ease: 'linear' });
          animate(hint, { opacity: 1, duration: 300 });
        } });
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
    const sh = K.Shell({ title: 'Апрель 2026', steps: 5, onClose });
    K.run(sh, [
      K.coverScene({ count: 'Остановка 5 из 12', name: 'Доброе утро в&nbsp;7', time: '07:00', place: 'Апрель, оба города', lead: 'В апреле у нас появился ритуал: «доброго утра» каждое утро и «сладких снов» каждый вечер.', snow: 0 }),
      walk, alarm, letter,
      K.finalScene({ l1: 'Каждое утро начиналось с тебя.', l2: 'И каждый вечер тоже.', note: 'Апрель пройден. Нить идёт дальше, к маю.' }),
    ]);
  }
  window.STOP_PAGES[4] = { open };
})();
