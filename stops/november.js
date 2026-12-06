/* Остановка 12 — Ноябрь: «Первая ночь на звонке» (16.11, 04:52–10:25 по времени Лизы, UTC+3). */
(() => {
  'use strict';
  const { animate, utils } = anime;
  const K = window.StopKit, { T, TV } = K;
  const W = window.NOV_WORDS;

  function cats(el, sh) {
    el.innerHTML = `<div class="photo"><img src="media/nov/cats.jpg" alt="Два кота спят в обнимку в кресле" style="object-position:50% 55%"><p class="photo__cap">15 ноября, 03:28. «Обормотики спят вместе»</p></div>`;
    const cap = el.querySelector('.photo__cap');
    return { enter() { sh.root.classList.add('on-photo'); sh.snow.set(0, true); animate(cap, { opacity: [0, 1], duration: 800, delay: 600 }); K.later(() => sh.showNext(), 1600); } };
  }

  function call(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="call">
      <p class="call__who">Владислав</p>
      <p class="call__time">00:00:00</p>
      <p class="call__clock">16 ноября, 04:52</p>
      <div class="slide"><span class="slide__track">Позвонить</span><button class="slide__knob" type="button" aria-label="Позвонить">
        <svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z"/></svg></button></div>
      <p class="call__end"></p>
    </div></div>`;
    const knob = el.querySelector('.slide__knob'), slide = el.querySelector('.slide'), timer = el.querySelector('.call__time'), clock = el.querySelector('.call__clock'), end = el.querySelector('.call__end');
    let drag = null, done = false, x = 0;
    const max = () => slide.clientWidth - knob.offsetWidth - 8;
    knob.addEventListener('pointerdown', (e) => { if (done) return; drag = e.clientX - x; knob.setPointerCapture(e.pointerId); });
    knob.addEventListener('pointermove', (e) => { if (drag === null) return; x = Math.max(0, Math.min(max(), e.clientX - drag)); knob.style.transform = `translateX(${x}px)`; });
    knob.addEventListener('pointerup', () => { if (drag === null) return; drag = null; if (x > max() * 0.8) start(); else { const o = { x }; animate(o, { x: 0, duration: 300, ease: 'outBack(1.5)', onUpdate: () => { x = o.x; knob.style.transform = `translateX(${x}px)`; } }); } });
    knob.addEventListener('click', () => { if (!done && x === 0 && K.REDUCE) start(); });
    const pad2 = (v) => String(v).padStart(2, '0');
    function start() {
      done = true; knob.style.transform = `translateX(${max()}px)`;
      animate(slide, { opacity: 0, duration: 400, delay: 200 });
      const total = 19991, from = 4 * 3600 + 51 * 60 + 52, o = { s: 0 };
      // ночь медленно светлеет, пока идёт звонок
      K.later(() => sh.root.classList.remove('is-night'), 2500);
      animate(o, { s: total, duration: K.REDUCE ? 0 : 9000, ease: 'inOutSine', onUpdate: () => {
        const s = Math.round(o.s); timer.textContent = `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`;
        const c = (from + s) % 86400; clock.textContent = `16 ноября, ${pad2(Math.floor(c / 3600))}:${pad2(Math.floor(c / 60) % 60)}`;
      }, onComplete: () => {
        end.textContent = 'Мы уснули, не положив трубку. Пять с половиной часов.';
        animate(end, { opacity: [0, 1], translateY: [8, 0], duration: 900, ease: 'outCubic' });
        K.later(() => sh.showNext(), 1400);
      } });
    }
    utils.set(end, { opacity: 0 });
    return { enter() { sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0, false); } };
  }

  window.STOP_PAGES[11] = { open(onClose) {
    const sh = K.Shell({ title: 'Ноябрь 2026', steps: 5, onClose, cls: 'is-night' });
    K.run(sh, [
      K.coverScene({ count: 'Остановка 12 из 12', name: 'Первая ночь на звонке', time: '04:52', place: '16 ноября', lead: 'В ноябре мы начали созваниваться ночами напролёт.', snow: 0, white: true }),
      cats, call,
      K.chatScene({ night: false, groups: () => [
        { sep: '17 ноября. Звонок длиной 8 часов 2 минуты', msgs: [TV('his', '12:35', { src: 'media/nov/01', words: W['01'], dur: 9 })] },
        { sep: '18 ноября', msgs: [T('his', '03:50', 'Ну се, не могу уснуть без тебя')] },
        { sep: '22 ноября', msgs: [T('her', '13:51', 'Просыпаюсь от звонка. … отвечаю а там твой голос🙃')] },
      ], gap: 800 }),
      K.finalScene({ l1: 'Мы уже засыпаем вместе.', l2: 'Осталось встретиться.', note: 'Ноябрь пройден. Последняя точка на карте: Минск.', night: false }),
    ]);
  } };
})();
