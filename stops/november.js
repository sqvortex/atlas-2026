/* Остановка 12 — Ноябрь: «Первая ночь на звонке» (время Лизы, UTC+3). Весь месяц ночной.
   1) 11–12.11 «я переезжаю к тебе» — «мы будем гулять» (вместо котов, 07.12);
   2) звонок 16.11: тап по экрану «снимает трубку», время бежит само до 05:33:11, экран темнеет — уснули;
   3) «А на следующую ночь — ещё дольше»: 17.11 скриншот звонка 8 ч 2 мин, кружок в пяльцах, голосовое; утро 18.11; итог. */
(() => {
  'use strict';
  const { animate, utils, stagger } = anime;
  const K = window.StopKit;
  const W = window.NOV_WORDS;
  const D = (n) => (K.REDUCE ? 0 : n);

  // 11–12.11: «я переезжаю к тебе» — «мы будем гулять», её меню против его холодильника
  const move = K.chatScene({ night: true, snow: 0.12, coda: 'А через несколько дней мы впервые уснули, не положив трубку.', groups: () => [
    { sep: '11 ноября', msgs: [
      K.T('her', '17:56', 'Я все равно переезжаю к тебе'),
      K.T('her', '17:56', 'Мне просто компык поставить'),
      K.T('his', '17:57', 'Мы не будем играть в каспухтер если что'),
      K.T('his', '17:57', 'Мы будем гулять'),
      K.T('her', '18:00', 'Вообщем хочу на ужин ребра свиные барбекю'),
      K.T('her', '18:00', 'Сделаешь?'),
      K.T('his', '18:01', 'Я не рожден для готовки'),
      K.T('his', '18:01', 'У меня в холодильнике десяток яиц и 4 пачки пельменей с чибупицами'),
      K.T('her', '18:02', 'Хочу дранники еще'),
      K.T('her', '18:03', 'А еще хочу чтобы ты подстрелил утку и сделал гуляшик'),
      K.T('her', '18:03', 'И жульен хочу'),
    ] },
    { sep: '12 ноября', msgs: [
      K.T('his', '16:26', 'И мне нужен шеф повар из нижнего Новгорода'),
      K.T('his', '16:27', 'Который гуляет'),
      K.T('his', '16:27', 'И смотрит красивый город Минск'),
    ] },
  ] });

  function call(el, sh) {
    el.innerHTML = `<div class="ncall">
      <div class="ncall__body">
        <p class="page__date">16 ноября 2026</p>
        <p class="ncall__who">Владислав</p>
        <p class="ncall__state">входящий звонок</p>
        <p class="ncall__time">00:00:00</p>
        <p class="ncall__clock">04:52</p>
        <p class="ncall__hint">Коснись экрана, чтобы ответить</p>
      </div>
      <div class="ncall__dark"></div>
      <p class="ncall__end">Мы уснули, не положив трубку.</p>
    </div>`;
    const root = el.querySelector('.ncall'), timer = el.querySelector('.ncall__time'), clock = el.querySelector('.ncall__clock');
    const hint = el.querySelector('.ncall__hint'), state = el.querySelector('.ncall__state'), dark = el.querySelector('.ncall__dark'), end = el.querySelector('.ncall__end');
    const body = el.querySelector('.ncall__body');
    const pad2 = (v) => String(v).padStart(2, '0');
    let picked = false, pulse = null;
    utils.set([body, end], { opacity: 0 }); utils.set(dark, { opacity: 0 });
    function pick() {
      if (picked) return; picked = true;
      if (pulse) pulse.pause();
      K.haptic();
      animate(hint, { opacity: 0, duration: D(300), ease: 'inQuad' });
      animate(state, { opacity: [1, 0], duration: D(250), ease: 'inQuad', onComplete: () => { state.textContent = 'на связи'; animate(state, { opacity: [0, 1], duration: D(400), ease: 'outCubic' }); } });
      animate(timer, { scale: [0.94, 1], duration: D(600), ease: 'outCubic' });
      // 16.11: с 04:51:52 до 10:25:03 — 5:33:11 на звонке
      const total = 5 * 3600 + 33 * 60 + 11, from = 4 * 3600 + 51 * 60 + 52, o = { s: 0 };
      animate(o, { s: total, duration: D(9000), ease: 'inOutSine', onUpdate: () => {
        const s = Math.round(o.s); timer.textContent = `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`;
        const c = (from + s) % 86400; clock.textContent = `${pad2(Math.floor(c / 3600))}:${pad2(Math.floor(c / 60) % 60)}`;
      } });
      // экран темнеет, как будто уснули
      animate(dark, { opacity: [0, 0.86], duration: D(7000), delay: D(2600), ease: 'inQuad' });
      animate(end, { opacity: [0, 1], translateY: [8, 0], duration: D(1000), delay: D(9300), ease: 'outCubic' });
      K.later(() => sh.showNext(), 10200);
    }
    root.addEventListener('pointerdown', pick);
    return {
      theme: 'night',
      enter() {
        sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0, false);
        animate(body, { opacity: [0, 1], translateY: [10, 0], duration: D(800), ease: 'outCubic' });
        if (!K.REDUCE) pulse = animate(hint, { opacity: [0.55, 1, 0.55], duration: 2000, loop: true, ease: 'inOutSine' });
      },
    };
  }

  function morning(el, sh) {
    const R = 82, C = R + 30, S = C * 2;   // 07.12: кружок меньше, сидит в правом нижнем углу экрана звонка
    const st = Array.from({ length: 40 }, (_, i) => {
      const n = 40, a1 = (i / n) * Math.PI * 2 - Math.PI / 2, a2 = a1 + (Math.PI * 2 / n) * 0.55, r = R + 14;
      const p = (a) => `${(C + r * Math.cos(a)).toFixed(1)} ${(C + r * Math.sin(a)).toFixed(1)}`;
      return `<path class="hoop__st" d="M${p(a1)}A${r} ${r} 0 0 1 ${p(a2)}"/>`;
    }).join('');
    el.innerHTML = `<div class="scene__pad"><div class="page nov3">
      <p class="page__cap nov3__lead">А на следующую ночь — ещё дольше.</p>
      <p class="page__date">17 ноября 2026</p>
      <figure class="nov3__shot nov3__call"><img src="media/nov/call-full.png" alt="Звонок с Лизой, 8:02:34"><svg class="nov3__x" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path d="M6 2l12 12M18 2L6 14M282 2l12 12M294 2l-12 12"/></svg>
      <div class="hoop" style="width:${S}px;height:${S}px">
        <video class="hoop__v" src="media/nov/dog.mp4" playsinline preload="metadata" style="width:${2 * R}px;height:${2 * R}px"></video>
        <svg class="hoop__svg" viewBox="0 0 ${S} ${S}" aria-hidden="true">
          <circle class="hoop__band" cx="${C}" cy="${C}" r="${R + 14}"/>
          <circle class="hoop__rim" cx="${C}" cy="${C}" r="${R + 22}"/>
          <circle class="hoop__rim" cx="${C}" cy="${C}" r="${R + 6}"/>
          ${st}
          <circle class="hoop__pr" cx="${C}" cy="${C}" r="${R - 5}" transform="rotate(-90 ${C} ${C})"/>
          <g transform="translate(${C} ${C})"><g class="hoop__btn"><circle r="24"/><path d="M-6 -9L10 0L-6 9Z"/></g></g>
        </svg>
        <button class="hoop__hit" type="button" aria-label="Включить видео со звуком"></button>
      </div></figure>
      <p class="page__cap nov3__len">Звонок длиной 8 часов 2 минуты</p>
      <p class="page__cap nov3__time">тап — видео со звуком</p>
      <div class="slips nov3__v"></div>
      <div class="page__sec nov3__m"><p class="page__date">18 ноября, утро</p><div class="slips"></div></div>
    </div></div>`;
    const mor = [K.slip('his', '03:50', 'Ну се, не могу уснуть без тебя'), K.slip('her', '12:23', 'А я седня проснулась рядом не было звонка с тобой, растроилась🙄')];
    mor.forEach((m) => { el.querySelector('.nov3__m .slips').appendChild(m.el); m.el.style.opacity = 1; });
    const cd = K.coda('Ноябрь — это когда мы перестали класть трубку. Тысяча километров, а засыпали рядом.');
    el.querySelector('.nov3').appendChild(cd);
    const v = el.querySelector('video'), btn = el.querySelector('.hoop__btn'), pr = el.querySelector('.hoop__pr'), tEl = el.querySelector('.nov3__time');
    const voice = K.slip('his', '12:35', null, { src: 'media/nov/01', words: W['01'], dur: 9 });
    el.querySelector('.nov3__v').appendChild(voice.el); voice.el.style.opacity = 1;
    const PR = 2 * Math.PI * (R - 5); pr.style.strokeDasharray = PR; pr.style.strokeDashoffset = PR;
    let raf = 0;
    const fmt = (s) => `0:${String(Math.floor(s)).padStart(2, '0')}`;
    const tick = () => { const d = v.duration || 10.8; pr.style.strokeDashoffset = PR * (1 - Math.min(1, v.currentTime / d)); tEl.textContent = `${fmt(v.currentTime)} / ${fmt(d)}`; if (!v.paused) raf = requestAnimationFrame(tick); };
    v.addEventListener('play', () => { window.BGM && window.BGM.duck(true); animate(btn, { opacity: 0, scale: 0.8, duration: D(350), ease: 'inQuad' }); tick(); });
    v.addEventListener('pause', () => { window.BGM && window.BGM.duck(false); cancelAnimationFrame(raf); animate(btn, { opacity: 1, scale: 1, duration: D(350), ease: 'outCubic' }); });
    v.addEventListener('ended', () => { pr.style.strokeDashoffset = 0; tEl.textContent = 'тап — ещё раз'; });
    el.querySelector('.hoop__hit').addEventListener('click', () => {
      K.stopAllVoices();
      animate(el.querySelector('.hoop'), { scale: [1, 0.975, 1], duration: D(380), ease: 'outQuad' });
      if (v.paused) { v.muted = false; v.play().catch(() => {}); } else v.pause();
    });
    voice.voice.audio.addEventListener('play', () => { if (!v.paused) v.pause(); });
    const shot = el.querySelector('.nov3__shot'), date = el.querySelector('.page__date'), cap = el.querySelector('.nov3__len');
    const hoop = el.querySelector('.hoop'), rest = [tEl, el.querySelector('.nov3__v'), el.querySelector('.nov3__m')], lead = el.querySelector('.nov3__lead');
    const sts = el.querySelectorAll('.hoop__st');
    utils.set([lead, date, shot, cap, hoop, ...rest], { opacity: 0 }); utils.set(sts, { opacity: 0 });
    return {
      theme: 'night',
      enter() {
        sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0.1, false);
        K.reveal([lead, date, shot], 150, 250);
        animate(hoop, { opacity: [0, 1], scale: [0.6, 1], duration: D(800), delay: D(1400), ease: 'outBack(1.4)' });
        K.reveal([cap], 2000, 0);
        // край прошивается: стежки ложатся по кругу
        animate(sts, { opacity: [0, 1], duration: D(140), delay: stagger(D(30), { start: D(1300) }) });
        K.reveal(rest, 2200, 700);
        // утро и итог ниже экрана: лист медленно доезжает до них
        K.later(() => { const pad = el.querySelector('.scene__pad'); K.glide(pad, pad.scrollHeight, 6000); }, 5200);
        K.codaIn(cd, null, 6400);
        sh.showNext();
      },
      leave() { v.pause(); cancelAnimationFrame(raf); K.stopAllVoices(); },
    };
  }

  window.STOP_PAGES[11] = { open(onClose) {
    const sh = K.Shell({ title: 'Ноябрь 2026', steps: 3, onClose, cls: 'is-night' });
    K.run(sh, [move, call, morning]);
  } };
})();
