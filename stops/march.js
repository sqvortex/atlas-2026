/* Остановка 4 — Март: «Лёд с крыши», 12 марта 2026 (время Лизы, UTC+3).
   Одна страница: её фото льда, «Я силач 💪🏻» и его голосовые. */
(() => {
  'use strict';
  const K = window.StopKit, W = window.MAR_WORDS;
  const M = 'media/mar/';
  const V = (n, dur) => ({ src: M + n, words: W[n], dur });

  function ice(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="page mar">
      <p class="page__date">12 марта 2026 · <b>15:33</b></p>
      <figure class="print mar__photo" style="--r:-1.6deg"><img src="${M}ice.jpg" alt="Глыбы льда, сброшенные с крыши"><figcaption>Твоё фото: вот столько льда ты сняла с крыши</figcaption></figure>
      <div class="slips mar__a"></div>
      <p class="mar__big"><span>Я силач 💪🏻</span></p>
      <div class="slips mar__b"></div>
    </div></div>`;
    const a = [K.slip('her', '15:32', ['Мне надо с крыши весь лед снять', 'Чуть не убило']), K.slip('his', '15:34', null, V('01', 2.6))];
    const b = [K.slip('his', '15:35', null, V('02', 2.2))];
    a.forEach((m) => el.querySelector('.mar__a').appendChild(m.el));
    b.forEach((m) => el.querySelector('.mar__b').appendChild(m.el));
    [...a, ...b].forEach((m) => { m.el.style.opacity = 1; });
    const photo = el.querySelector('.mar__photo'), rest = [el.querySelector('.mar__a'), el.querySelector('.mar__big'), el.querySelector('.mar__b')];
    const date = el.querySelector('.page__date');
    anime.utils.set([date, photo, ...rest], { opacity: 0 });
    return {
      theme: 'day',
      enter() {
        sh.root.classList.remove('on-photo', 'is-night'); sh.snow.set(0, true);
        K.reveal([date, photo], 150, 300);
        K.reveal(rest, 900, 0);
        K.later(() => K.stitchUnder(el.querySelector('.mar__big span'), 0, 1000), 1700);
        sh.showNext();
      },
      leave() { K.stopAllVoices(); },
    };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Март 2026', steps: 1, onClose });
    K.run(sh, [ice]);
  }
  window.STOP_PAGES[3] = { open };
})();
