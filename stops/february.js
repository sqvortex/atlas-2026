/* Остановка 3 — Февраль: «Безумно ценное время», ночь на 27 февраля 2026 (время Лизы, UTC+3). */
(() => {
  'use strict';
  const { animate, utils } = anime;
  const K = window.StopKit, W = window.FEB_WORDS;
  const M = 'media/feb/';
  const V = (n, dur) => ({ src: M + n, words: W[n], dur });
  const LIZA = 'Лиза', VLAD = 'Владислав';

  function open(onClose) {
    // весь февраль — одна ночь: её голосовые и его письмо, без вышивки и рассвета
    const sh = K.Shell({ title: 'Февраль 2026', steps: 2, onClose, cls: 'is-night' });
    K.run(sh, [voices, letter]);
  }

  // ---------- 1. её голосовые ----------
  function voices(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="quote"><p class="quote__time">Той ночью ты говорила</p><div class="thread"></div></div></div>`;
    const thread = el.querySelector('.thread');
    const msgs = [
      K.message({ who: 'her', name: LIZA, time: '02:54', voice: V('01', 5) }),
      K.message({ who: 'her', name: LIZA, time: '04:04', voice: V('02', 4) }),
    ];
    msgs.forEach((m) => thread.appendChild(m.el));
    msgs[0].voice.onEnd = () => msgs[1].voice.play();
    return {
      theme: 'night',
      enter() { sh.root.classList.remove('on-photo'); sh.snow.set(0.2, false); K.reveal([el.querySelector('.quote__time'), ...msgs.map((m) => m.el)], 200, 700); setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 2200); },
      leave() { K.stopAllVoices(); },
    };
  }

  // ---------- 2. письмо (ночь), утром — её ответ ----------
  function letter(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="letter">
      <p class="letter__head">${VLAD}, 04:31</p>
      <div class="letter__body">
        <p>То, что мы с тобой общаемся, это очень круто, мне это очень нравится, мне комфортно с тобой и весело.</p>
        <p>Время, которое мы играем с тобой или просто общаемся, это <span class="hl">безумно ценное время для меня</span>.</p>
        <p>Да, у нас бывают различные недопонимания, обиды, даже чуть до конфликтов не доходит, но всё же время, которое мы проводим вместе, когда нам весело и комфортно, стоит этих конфликтов.</p>
        <p>Я не собираюсь прерывать это общение.</p>
      </div>
      <p class="letter__head" style="margin-top:28px">${VLAD}, 04:46</p>
      <div class="letter__body"><p>Никто никуда не пропадёт и не разорвёт общение.</p></div>
      <p class="letter__sign">Доброй ночи, улыбнись, когда проснёшься&nbsp;😊</p>
      <p class="datesep">Утром</p><div class="thread"></div>
    </div></div>`;
    const ps = el.querySelectorAll('.letter__body p'), sign = el.querySelector('.letter__sign'), sep = el.querySelector('.datesep');
    const morning = [
      K.message({ who: 'her', name: LIZA, time: '08:09', text: 'Меня отрубило тогда извини' }),
      K.message({ who: 'her', name: LIZA, time: '08:09', text: 'Как по щелчку' }),
    ];
    morning.forEach((m) => el.querySelector('.thread').appendChild(m.el));
    utils.set([sep, ...morning.map((m) => m.el)], { opacity: 0 });
    const tEnd = 900 + ps.length * 1100 + 400;
    return {
      theme: 'night',
      enter() {
        sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0.12, false);
        K.later(() => K.reveal([sep, ...morning.map((m) => m.el)], 0, 700), tEnd + 1400);
        K.later(() => { const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: K.REDUCE ? 'auto' : 'smooth' }); }, tEnd + 1400 + 3 * 700);
        K.reveal(ps, K.REDUCE ? 0 : 900, 1100);
        animate(sign, { opacity: [0, 1], translateY: [10, 0], duration: K.REDUCE ? 0 : 900, delay: K.REDUCE ? 0 : 900 + ps.length * 1100 + 400, ease: 'outCubic' });
        setTimeout(() => { const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: K.REDUCE ? 'auto' : 'smooth' }); }, K.REDUCE ? 0 : 900 + ps.length * 1100 + 500);
        K.later(() => sh.showNext(), tEnd + 1400 + 3 * 700 + 600);
      },
    };
  }

  window.STOP_PAGES[2] = { open };
})();
