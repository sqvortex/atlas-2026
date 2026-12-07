/* Остановка 3 — Февраль: «Безумно ценное время», ночь на 27 февраля 2026 (время Лизы, UTC+3).
   Одна страница: её голосовые той ночью, его письмо на бумаге (фраза прошита красной нитью), утром — её ответ. */
(() => {
  'use strict';
  const K = window.StopKit, W = window.FEB_WORDS;
  const M = 'media/feb/';
  const V = (n, dur) => ({ src: M + n, words: W[n], dur });

  function night(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="page feb">
      <div class="feb__top">
        <p class="page__date">Ночь на 27 февраля 2026</p>
        <h2 class="page__h">Той ночью ты говорила, а&nbsp;я&nbsp;написал письмо</h2>
        <div class="slips feb__voices"></div>
      </div>
      <article class="paper feb__letter">
        <p class="paper__head">Владислав, 04:31</p>
        <p>То, что мы с тобой общаемся, это очень круто, мне это очень нравится, мне комфортно с тобой и весело.</p>
        <p>Время, которое мы играем с тобой или просто общаемся, это <span class="feb__hl">безумно ценное время для меня</span>.</p>
        <p>Да, у нас бывают различные недопонимания, обиды, даже чуть до конфликтов не доходит, но всё же время, которое мы проводим вместе, когда нам весело и комфортно, стоит этих конфликтов.</p>
        <p>Я не собираюсь прерывать это общение.</p>
        <p class="paper__head">04:46</p>
        <p>Никто никуда не пропадёт и не разорвёт общение.</p>
        <p class="paper__sign">Доброй ночи, улыбнись, когда проснёшься&nbsp;😊</p>
      </article>
      <div class="page__sec feb__morning"><p class="page__date">Утром</p><div class="slips"></div></div>
    </div></div>`;
    const cd = K.coda('В ту ночь ты написала «я не хочу терять общение», а я ответил «никто никуда не пропадёт». Мы оба взялись за эту нить.');
    el.querySelector('.feb').appendChild(cd);
    const voices = [K.slip('her', '02:54', null, V('01', 5)), K.slip('her', '04:04', null, V('02', 4))];
    voices.forEach((m) => el.querySelector('.feb__voices').appendChild(m.el));
    voices[0].voice.onEnd = () => voices[1].voice.play();
    const morning = K.slip('her', '08:09', ['Меня отрубило тогда извини', 'Как по щелчку']);
    el.querySelector('.feb__morning .slips').appendChild(morning.el);
    const top = el.querySelector('.feb__top'), letter = el.querySelector('.feb__letter'), sec = el.querySelector('.feb__morning');
    anime.utils.set([top, letter, sec], { opacity: 0 });
    [...voices, morning].forEach((m) => { m.el.style.opacity = 1; });
    return {
      theme: 'night',
      enter() {
        sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0.12, false);
        // одно появление: верх, письмо, утро — три блока
        K.reveal([top, letter, sec], 150, 450);
        K.later(() => K.stitchUnder(el.querySelector('.feb__hl'), 0, 1500), 1500);
        K.codaIn(cd, el.querySelector('.scene__pad'), 3600);
        sh.showNext();
      },
      leave() { K.stopAllVoices(); },
    };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Февраль 2026', steps: 1, onClose, cls: 'is-night' });
    K.run(sh, [night]);
  }

  window.STOP_PAGES[2] = { open };
})();
