/* Остановка 11 — Октябрь: «Можно забронировать твоё время?» (08.10 → 15.10, время Лизы UTC+3). */
(() => {
  'use strict';
  const { animate, utils, stagger } = anime;
  const K = window.StopKit, { T } = K;

  function calendar(el, sh) {
    const first = 3; // 1 октября 2026 — четверг (пн = 0)
    const cells = [];
    for (let i = 0; i < first; i++) cells.push('<span class="cal__d is-empty"></span>');
    for (let d = 1; d <= 31; d++) cells.push(`<button type="button" class="cal__d${d === 8 ? ' is-today' : ''}${d === 15 ? ' is-target' : ''}" data-d="${d}">${d}</button>`);
    el.innerHTML = `<div class="scene__pad"><div class="quote">
      <div class="thread t1"></div>
      <div class="cal"><p class="cal__m">Октябрь 2026</p>
        <div class="cal__w">${['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((w) => `<span>${w}</span>`).join('')}</div>
        <div class="cal__g">${cells.join('')}</div>
      </div>
      <p class="cal__hint">Поставь бронь на 15-е</p>
      <div class="thread t2"></div>
    </div></div>`;
    const t1 = [T('her', '11:20', 'Привет, можно заранее забронировать твое время?)'), T('her', '11:20', 'На 15 число'), T('her', '11:20', 'Ночь')];
    const t2 = [T('his', '11:22', 'Приветик'), T('his', '11:22', 'Ну вроде я свободен'), T('her', '11:24', 'Ну просто, чтобы планы не делал)')];
    t1.forEach((m) => el.querySelector('.t1').appendChild(m.el));
    t2.forEach((m) => el.querySelector('.t2').appendChild(m.el));
    const cal = el.querySelector('.cal'), hint = el.querySelector('.cal__hint'), d15 = el.querySelector('[data-d="15"]');
    let done = false;
    el.querySelectorAll('.cal__d[data-d]').forEach((b) => b.addEventListener('click', () => {
      if (done) return;
      if (b !== d15) { animate(b, { scale: [1, 0.9, 1], duration: 300 }); return; }
      done = true; d15.classList.add('is-booked'); d15.innerHTML = '15<small>ночь</small>';
      animate(d15, { scale: [1.6, 1], rotate: [-12, 0], duration: K.REDUCE ? 0 : 500, ease: 'outBack(2)' });
      animate(hint, { opacity: 0, duration: 300 });
      K.reveal(t2.map((m) => m.el), 500, 650);
      K.later(() => { const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: 'smooth' }); }, 600);
      K.later(() => sh.showNext(), 2700);
    }));
    utils.set([cal, hint], { opacity: 0 });
    return {
      enter() {
        sh.snow.set(0, true);
        K.reveal(t1.map((m) => m.el), 200, 600);
        animate(cal, { opacity: [0, 1], translateY: [12, 0], duration: 600, delay: K.REDUCE ? 0 : 2100, ease: 'outCubic' });
        animate(hint, { opacity: [0, 1], duration: 500, delay: K.REDUCE ? 0 : 2600 });
      },
    };
  }

  window.STOP_PAGES[10] = { open(onClose) {
    const sh = K.Shell({ title: 'Октябрь 2026', steps: 4, onClose });
    K.run(sh, [
      K.coverScene({ count: 'Остановка 11 из 12', name: 'Можно забронировать твоё время?', time: '11:20', place: '8 октября', lead: 'После тумана ты сама шла навстречу. А восьмого октября заранее заняла у меня целую ночь.', snow: 0 }),
      calendar,
      K.chatScene({ groups: () => [
        { sep: '15 октября', msgs: [T('her', '12:11', 'Сегодня 15)'), T('her', '12:12', 'Есс')] },
        { sep: 'Ночь на 16-е', msgs: [T('her', '00:10', 'Скоро буду'), T('her', '00:12', 'Лечу'), T('her', '00:15', 'Лечу лечу')] },
      ], gap: 700 }),
      K.finalScene({ l1: 'Ты забронировала моё время.', l2: 'Оно и так было твоим.', note: 'Октябрь пройден. Нить идёт дальше, к ноябрю.' }),
    ]);
  } };
})();
