/* Остановка 11 — Октябрь: «Можно забронировать твоё время?» (08.10 → 16.10, время Лизы UTC+3).
   Одна страница ежедневника на бумаге: её просьба, бронь на 15-е, и ночь на 16-е — её фото «Лечу лечу». */
(() => {
  'use strict';
  const { animate } = anime;
  const K = window.StopKit;

  function diary(el, sh) {
    const first = 3; // 1 октября 2026 — четверг (пн = 0)
    const cells = [];
    for (let i = 0; i < first; i++) cells.push('<span class="cal__d is-empty"></span>');
    for (let d = 1; d <= 31; d++) cells.push(`<button type="button" class="cal__d${d === 8 ? ' is-today' : ''}${d === 15 ? ' is-target' : ''}" data-d="${d}">${d}</button>`);
    el.innerHTML = `<div class="scene__pad"><div class="page oct">
      <div class="oct__a"><p class="page__date">8 октября 2026</p><div class="slips oct__s1"></div></div>
      <div class="diary oct__page">
        <p class="diary__m">Октябрь</p>
        <div class="cal__w">${['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((w) => `<span>${w}</span>`).join('')}</div>
        <div class="cal__g">${cells.join('')}</div>
        <p class="diary__note">Поставь бронь на 15-е</p>
      </div>
      <div class="slips oct__s2"></div>
      <div class="page__sec oct__night">
        <p class="page__date">Ночь на 16 октября</p>
        <figure class="print oct__photo" style="--r:2deg"><img src="media/oct/lechu.jpg" alt="Ночная приборная панель машины"></figure>
        <div class="slips oct__s3"></div>
      </div>
    </div></div>`;
    const s1 = [K.slip('her', '11:20', ['Привет, можно заранее забронировать твое время?)', 'На 15 число', 'Ночь'])];
    const s2 = [K.slip('his', '11:22', ['Приветик', 'Ну вроде я свободен']), K.slip('her', '11:24', 'Ну просто, чтобы планы не делал)')];
    const s3 = [K.slip('her', '00:15', 'Лечу лечу')];
    const cd = K.coda('Ты бронировала моё время заранее, чтобы я не строил планов. А я и не строил: все мои планы и так были про тебя.');
    el.querySelector('.oct__night').appendChild(cd);
    s1.forEach((m) => el.querySelector('.oct__s1').appendChild(m.el));
    s2.forEach((m) => el.querySelector('.oct__s2').appendChild(m.el));
    s3.forEach((m) => el.querySelector('.oct__s3').appendChild(m.el));
    [...s1, ...s3].forEach((m) => { m.el.style.opacity = 1; });
    const page = el.querySelector('.oct__page'), note = el.querySelector('.diary__note'), d15 = el.querySelector('[data-d="15"]');
    const top = el.querySelector('.oct__a'), night = el.querySelector('.oct__night');
    let done = false;
    el.querySelectorAll('.cal__d[data-d]').forEach((b) => b.addEventListener('click', () => {
      if (done) return;
      if (b !== d15) { animate(b, { scale: [1, 0.88, 1], duration: 300, ease: 'outQuad' }); return; }
      done = true; d15.classList.add('is-booked'); d15.innerHTML = '15<small>ночь</small>';
      // бронь пришивается: кружок нитью вокруг числа (маленькая пружина)
      animate(d15, K.REDUCE ? { scale: 1, duration: 0 } : { scale: [1.5, 1], rotate: [-10, 0], ease: anime.spring({ mass: 1, stiffness: 240, damping: 12 }) });
      K.haptic();
      animate(note, { opacity: 0, duration: 300, ease: 'inQuad', onComplete: () => { note.textContent = 'Бронь: 15-е, ночь'; animate(note, { opacity: [0, 1], duration: 500, ease: 'outCubic' }); } });
      K.reveal(s2.map((m) => m.el), 500, 400);
      K.reveal([night], 1400, 0);
      K.later(() => { const pad = el.querySelector('.scene__pad'); K.glide(pad, pad.scrollHeight, 3200); }, 1800);
      K.codaIn(cd, el.querySelector('.scene__pad'), 5600);
    }));
    anime.utils.set([top, page, night], { opacity: 0 });
    return {
      theme: 'day',
      enter() {
        sh.root.classList.remove('on-photo', 'is-night'); sh.snow.set(0, true);
        K.reveal([top, page], 150, 400);
        // календарь ниже экрана: после паузы на чтение лист сам доезжает до него
        K.later(() => { const pad = el.querySelector('.scene__pad'), pr = pad.getBoundingClientRect(), cr = page.getBoundingClientRect(), over = cr.bottom + 16 - pr.bottom; if (over > 0) K.glide(pad, pad.scrollTop + over); }, 2600);
        sh.showNext();
      },
    };
  }

  window.STOP_PAGES[10] = { open(onClose) {
    const sh = K.Shell({ title: 'Октябрь 2026', steps: 1, onClose });
    K.run(sh, [diary]);
  } };
})();
