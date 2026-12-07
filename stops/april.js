/* Остановка 5 — Апрель: «Доброе утро в 7» (03.04, 10.04, 20.04; время Лизы UTC+3).
   Одна страница-коллаж: фотографии, дневник из 34 «Доброго утра💓» столбиком (одна строка прошита нитью)
   и «две Беларуси вдоль». */
(() => {
  'use strict';
  const K = window.StopKit;
  const M = 'media/apr/';

  function collage(el, sh) {
    // 34 «доброго утра» за апрель (Конспект, 04-апрель): строки без дат, одна — 20 апреля, 06:38
    const MARK = 21;
    const rows = Array.from({ length: 34 }, (_, i) => `<li${i === MARK ? ' class="is-mark"' : ''}><span>Доброго утра💓</span>${i === MARK ? '<small>20 апреля, 06:38</small>' : ''}</li>`).join('');
    el.innerHTML = `<div class="scene__pad"><div class="page apr">
      <div class="apr__head">
        <p class="page__date">Апрель 2026</p>
        <h2 class="page__h">34 «доброго утра» и&nbsp;31 «сладких снов»</h2>
      </div>
      <div class="apr__collage">
        <figure class="print apr__p1" style="--r:-3deg"><img src="${M}zakat.jpg" alt="Закат"></figure>
        <figure class="print apr__p2" style="--r:4deg"><img src="${M}ikarus.jpg" alt="Скриншот из Icarus"><figcaption>Icarus</figcaption></figure>
      </div>
      <div class="apr__diary">
        <ol class="apr__rows">${rows}</ol>
        <div class="slips apr__why"></div>
      </div>
      <div class="page__sec apr__map"><p class="page__date">3 апреля, ты смотришь на карту</p><div class="slips"></div></div>
    </div></div>`;
    const cd = K.coda('Апрель — это когда я вставал в семь утра, только чтобы ты проснулась от моего «доброго утра».');
    el.querySelector('.apr').appendChild(cd);
    const why = K.slip('his', '10 апреля, 18:10', ['Привязался к балбесику сильно', 'Что даже в 7 просыпаюсь чтоб написать доброе утро']);
    el.querySelector('.apr__why').appendChild(why.el);
    const map = [K.slip('her', '16:34', ['А так мы рядышком', 'Сейчас']), K.slip('his', '16:35', ['Две Беларуси вдоль', 'Рядышком']), K.slip('her', '16:35', ['За недельку дойти можно', 'Пешочком'])];
    map.forEach((m) => el.querySelector('.apr__map .slips').appendChild(m.el));
    [why, ...map].forEach((m) => { m.el.style.opacity = 1; });
    const blocks = [el.querySelector('.apr__head'), el.querySelector('.apr__collage'), el.querySelector('.apr__diary')];
    const mapSec = el.querySelector('.apr__map');
    anime.utils.set([...blocks, mapSec], { opacity: 0 });
    return {
      theme: 'day',
      enter() {
        sh.root.classList.remove('on-photo', 'is-night'); sh.snow.set(0, true);
        K.reveal(blocks, 150, 0);
        K.reveal([mapSec], 600, 0);
        K.codaIn(cd, el.querySelector('.scene__pad'), 2600);
        K.later(() => K.stitchUnder(el.querySelector('.apr__rows .is-mark span'), 0, 1100), 1500);
        sh.showNext();
      },
    };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Апрель 2026', steps: 1, onClose });
    K.run(sh, [collage]);
  }
  window.STOP_PAGES[4] = { open };
})();
