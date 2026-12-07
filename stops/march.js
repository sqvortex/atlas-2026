/* Остановка 4 — Март: «Лёд с крыши», 12 и 26 марта 2026 (время Лизы, UTC+3). Фото льда и переписка, без игры. */
(() => {
  'use strict';
  const { animate } = anime;
  const K = window.StopKit, W = window.MAR_WORDS;
  const M = 'media/mar/';
  const V = (n, dur) => ({ src: M + n, words: W[n], dur });
  const LIZA = 'Лиза', VLAD = 'Владислав';

  const msg = (who, time, text) => K.message({ who, name: who === 'her' ? LIZA : VLAD, time, text });
  const vmsg = (who, time, voice) => K.message({ who, name: who === 'her' ? LIZA : VLAD, time, voice });

  // ---------- 1. её фото: столько льда она сняла с крыши ----------
  function photo(el, sh) {
    el.innerHTML = `<div class="photo"><img src="${M}ice.jpg" alt="Глыбы льда, сброшенные с крыши"><p class="photo__cap">12 марта, 15:33. Твоё фото: вот столько льда ты сняла с крыши</p></div>`;
    const cap = el.querySelector('.photo__cap');
    return { enter() { sh.root.classList.add('on-photo'); sh.snow.set(0, true); animate(cap, { opacity: [0, 1], duration: 800, delay: K.REDUCE ? 0 : 600 }); K.later(() => sh.showNext(), 1800); } };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Март 2026', steps: 3, onClose });
    K.run(sh, [
      photo,
      K.chatScene({ groups: () => [{ sep: '12 марта', msgs: [
        msg('her', '15:32', 'Мне надо с крыши весь лед снять'),
        msg('her', '15:32', 'Уже почти просто до счетчика вода течет и чета страшно'),
        msg('her', '15:33', 'Чуть не убило'),
        vmsg('his', '15:34', V('01', 2.6)),
        msg('her', '15:34', 'Я силач 💪🏻'),
        vmsg('his', '15:35', V('02', 2.2)),
        msg('her', '15:35', 'Ну в аккуратненько, не вставая под нее'),
      ] }], gap: 700 }),
      K.chatScene({ groups: () => [
        { sep: '12 марта', msgs: [
          msg('her', '15:36', '7 градусов тепла ептэ'), msg('her', '15:36', 'Очень рада'), msg('her', '15:36', 'Настроение шик'),
          msg('his', '15:38', 'Уже девочки в юбках ходят'), msg('his', '15:38', 'Уже повод на улицу выйти'), msg('his', '15:39', 'А не в кампухтере сидеть'),
          msg('her', '15:39', 'Ты пробил моё хорошее настроение🥲'), msg('her', '15:39', 'Хах'),
          msg('her', '15:40', 'Я тебе так скажу'), msg('her', '15:40', 'В 9'), vmsg('his', '15:42', V('03', 2)),
        ] },
        { sep: '26 марта', msgs: [
          msg('her', '12:27', 'А ты спокойно можешь забыть про меня на неделю'),
          msg('his', '12:28', 'Каждый день вспоминал'), msg('his', '12:28', 'Но не было повода'),
          msg('her', '12:36', 'Ура меня позвали поиграть🥳'),
        ] },
      ], gap: 600 }),
    ]);
  }
  window.STOP_PAGES[3] = { open };
})();
