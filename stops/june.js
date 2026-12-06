/* Остановка 7 — Июнь: «Дом в Майнкрафте» (05.06, 10.06, 07.07; время Лизы UTC+3). */
(() => {
  'use strict';
  const { animate, utils, stagger } = anime;
  const K = window.StopKit, { T } = K;

  // фотокарточки проявляются по тапу
  function photos(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="cards">
      <p class="quote__time">10 июня, 16:07. Твои фотокарточки из игры</p>
      <div class="cards__grid">${[1, 2, 3, 4].map((i) => `<button class="pc" type="button" aria-label="Проявить фотокарточку ${i}"><span class="pc__img" style="background-image:url(media/jun/mc${i}.jpg)"></span><span class="pc__veil"></span></button>`).join('')}</div>
      <p class="cards__hint">Нажимай, чтобы проявить</p>
      <div class="thread"></div>
    </div></div>`;
    const cards = [...el.querySelectorAll('.pc')], hint = el.querySelector('.cards__hint');
    const msgs = [T('her', '16:07', 'фотокарточки'), T('his', '16:09', 'Выбрала играться в майнкрафт, вместо посиделок со мной 😒'), T('her', '16:09', 'ты на учебе 😑')];
    msgs.forEach((m) => el.querySelector('.thread').appendChild(m.el));
    let shown = 0;
    cards.forEach((c, i) => {
      c.style.setProperty('--tilt', `${[-3, 2.5, 2, -2.5][i]}deg`);
      c.addEventListener('click', () => {
        if (c.dataset.on) return; c.dataset.on = '1'; shown++;
        animate(c.querySelector('.pc__veil'), { opacity: [1, 0], duration: K.REDUCE ? 0 : 1600, ease: 'inOutSine' });
        animate(c.querySelector('.pc__img'), { filter: ['sepia(1) brightness(1.6) blur(3px)', 'sepia(0) brightness(1) blur(0px)'], duration: K.REDUCE ? 0 : 2000, ease: 'outCubic' });
        if (shown === 1) animate(hint, { opacity: 0, duration: 300 });
        if (shown === cards.length) {
          K.reveal(msgs.map((m) => m.el), 1200, 700);
          K.later(() => { const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: 'smooth' }); }, 1500);
          K.later(() => sh.showNext(), 3600);
        }
      });
    });
    utils.set(cards, { opacity: 0 });
    return { enter() { sh.snow.set(0, true); animate(cards, { opacity: [0, 1], translateY: [16, 0], duration: 600, delay: stagger(K.REDUCE ? 0 : 120, { start: 300 }), ease: 'outCubic' }); } };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Июнь 2026', steps: 4, onClose });
    K.run(sh, [
      K.coverScene({ count: 'Остановка 7 из 12', name: 'Дом в&nbsp;Майнкрафте', time: '16:07', place: '10 июня', lead: 'Летом мы почти не переписывались, зато много играли вместе. В игре у нас появился свой дом.', snow: 0 }),
      photos,
      K.chatScene({ groups: () => [
        { sep: '5 июня', msgs: [T('her', '09:28', 'я тебя дождусь'), T('his', '09:28', 'Не сомневаюсь 😊')] },
        { sep: '7 июля', msgs: [T('her', '12:52', 'А как найти дом'), T('his', '12:53', 'Побегай по крепости этой, там где-то будет лесенка из блоков')] },
      ], gap: 800 }),
      K.finalScene({ l1: 'Дом, который мы построили,', l2: 'остался стоять.', note: 'Июнь пройден. Дальше начинается туман.' }),
    ]);
  }
  window.STOP_PAGES[6] = { open };
})();
