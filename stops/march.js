/* Остановка 4 — Март: «Лёд с крыши», 12 и 26 марта 2026 (время Лизы, UTC+3). */
(() => {
  'use strict';
  const { animate, utils, stagger } = anime;
  const K = window.StopKit, W = window.MAR_WORDS;
  const M = 'media/mar/';
  const V = (n, dur) => ({ src: M + n, words: W[n], dur });
  const LIZA = 'Лиза', VLAD = 'Владислав';

  function open(onClose) {
    const sh = K.Shell({ title: 'Март 2026', steps: 5, onClose });
    const scenes = [cover, ice, temps, later, final];
    let idx = -1, cur = null;
    function go(i) {
      if (cur && cur.leave) cur.leave();
      const prevEl = sh.scenesEl.querySelector('.scene.is-active');
      sh.hideNext(); idx = i; sh.step(i);
      const el = document.createElement('div'); el.className = 'scene';
      sh.scenesEl.appendChild(el);
      cur = scenes[i](el, sh);
      const show = () => { el.classList.add('is-active'); animate(el, { opacity: [0, 1], duration: K.REDUCE ? 0 : 600, ease: 'outQuad' }); cur.enter && cur.enter(); };
      if (prevEl) animate(prevEl, { opacity: [1, 0], duration: K.REDUCE ? 0 : 350, ease: 'inQuad', onComplete: () => { prevEl.remove(); show(); } });
      else show();
    }
    sh.next.addEventListener('click', () => { if (idx < scenes.length - 1) go(idx + 1); else sh.close(); });
    go(0);
  }

  // ---------- 1. обложка ----------
  function cover(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="cover">
      <p class="cover__count">Остановка 4 из 12</p>
      <h2 class="cover__name">Лёд с&nbsp;крыши</h2>
      <p class="cover__time">15:32</p>
      <p class="cover__place">12 марта, Нижний Новгород</p>
      <p class="cover__lead">В начале марта тебя неделю не было, я ждал. А двенадцатого ты уже полезла на крышу сбивать лёд.</p>
    </div></div>`;
    const parts = el.querySelectorAll('.cover > *'); utils.set(parts, { opacity: 0 });
    return { enter() { sh.snow.set(0.15, true); K.reveal(parts, 150, 260); setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 1800); } };
  }

  // ---------- 2. сбить лёд ----------
  function ice(el, sh) {
    // куски льда: x, ширина, длина, тип (глыба/сосулька)
    const P = [[18, 50, 120, 's'], [74, 22, 150, 'i'], [104, 62, 96, 's'], [172, 26, 178, 'i'], [204, 70, 132, 's'], [282, 24, 160, 'i'], [312, 60, 110, 's']];
    const TOP = 150;
    const shape = ([x, w, h, t]) => {
      if (t === 'i') return `M${x},${TOP} L${x + w},${TOP} L${x + w * 0.62},${TOP + h * 0.55} L${x + w * 0.5},${TOP + h} L${x + w * 0.36},${TOP + h * 0.6}Z`;
      const j = (k) => (Math.sin(x * 0.7 + k * 1.9) * 0.5 + 0.5);
      return `M${x},${TOP} L${x + w},${TOP} L${x + w - 2},${TOP + h * (0.55 + 0.3 * j(1))} L${x + w * 0.78},${TOP + h * (0.8 + 0.2 * j(2))} L${x + w * 0.5},${TOP + h * (0.62 + 0.2 * j(3))} L${x + w * 0.3},${TOP + h} L${x + 4},${TOP + h * (0.7 + 0.2 * j(4))}Z`;
    };
    const lines = ([x, w, h, t]) => t === 'i' ? `M${x + w * 0.5},${TOP + 8} L${x + w * 0.5},${TOP + h * 0.8}` : `M${x + w * 0.25},${TOP + 10} L${x + w * 0.3},${TOP + h * 0.6} M${x + w * 0.6},${TOP + 8} L${x + w * 0.55},${TOP + h * 0.5} M${x + w * 0.8},${TOP + 14} L${x + w * 0.78},${TOP + h * 0.4}`;
    const shine = ([x, w, h, t]) => `M${x + w * 0.18},${TOP + 12} L${x + w * 0.2},${TOP + Math.min(40, h * 0.35)}`;
    el.innerHTML = `<div class="ice">
      <svg viewBox="0 0 390 560" preserveAspectRatio="xMidYMax meet">
        <defs>
          <pattern id="shHatch" patternUnits="userSpaceOnUse" width="16" height="9"><rect width="16" height="9" fill="#6B5A50"/><path d="M0 8.5H16M8 0V8.5" stroke="#3B312C" stroke-width=".8"/></pattern>
          <pattern id="brick" patternUnits="userSpaceOnUse" width="34" height="16"><rect width="34" height="16" fill="#D9B86A"/><path d="M0 15.5H34M0 7.5H34M17 0V7.5M0 7.5V15.5M34 7.5V15.5" stroke="#5B4A2E" stroke-width=".9"/></pattern>
        </defs>
        <g class="sun"><circle class="sun-disc" cx="330" cy="70" r="22"/>${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line class="sun-ray" x1="${330 + Math.cos(a) * 28}" y1="${70 + Math.sin(a) * 28}" x2="${330 + Math.cos(a) * 38}" y2="${70 + Math.sin(a) * 38}"/>`; }).join('')}</g>
        <rect class="wall" x="-20" y="150" width="430" height="440"/>
        <path class="roof-hatch" d="M-20 150 L-20 96 L410 96 L410 150Z" stroke="#1E2C40" stroke-width="1"/>
        <rect class="gutter" x="-20" y="138" width="430" height="14"/>
        <path d="M-20 560 Q100 528 200 540 T410 532 L410 600 L-20 600Z" fill="#EEF2F1" stroke="#1E2C40" stroke-width="1"/>
        <g class="pieces">${P.map((p, i) => `<g class="ip" data-i="${i}"><path class="ice-piece" d="${shape(p)}"/><path class="ice-line" d="${lines(p)}"/><path class="ice-shine" d="${shine(p)}"/></g>`).join('')}</g>
        <g class="shards"></g>
      </svg>
      <div class="ice__toast"></div>
      <div class="ice__hint">Смахни лёд вниз</div>
    </div>`;
    const svg = el.querySelector('svg'), toast = el.querySelector('.ice__toast'), hint = el.querySelector('.ice__hint');
    const sun = el.querySelector('.sun'), shardsG = el.querySelector('.shards'), box = el.querySelector('.ice');
    const SEQ = [
      { who: 'her', name: LIZA, time: '15:32', text: 'Мне надо с крыши весь лед снять' },
      { who: 'her', name: LIZA, time: '15:32', text: 'Уже почти просто до счетчика вода течет и чета страшно' },
      { who: 'her', name: LIZA, time: '15:33', text: 'Чуть не убило' },
      { who: 'his', name: VLAD, time: '15:34', voice: V('01', 2.6) },
      { who: 'her', name: LIZA, time: '15:34', text: 'Я силач 💪🏻' },
      { who: 'his', name: VLAD, time: '15:35', voice: V('02', 2.2) },
      { who: 'her', name: LIZA, time: '15:35', text: 'Ну в аккуратненько, не вставая под нее' },
    ];
    let knocked = 0, done = false;
    const sky = { k: 0 };
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    const paintSky = () => { const c = mix([220, 229, 233], [246, 236, 214], sky.k); box.style.setProperty('--sky', `rgb(${c})`); };

    function say(m) {
      const msg = K.message(m);
      const old = toast.firstChild;
      if (old) animate(old, { opacity: 0, translateY: -8, duration: 200, onComplete: () => old.remove() });
      toast.appendChild(msg.el);
      animate(msg.el, { opacity: [0, 1], translateY: [10, 0], duration: K.REDUCE ? 0 : 450, delay: old ? 180 : 0, ease: 'outCubic' });
      if (msg.voice) setTimeout(() => msg.voice.play(), 250);
    }
    function shatter(x, y) {
      for (let k = 0; k < 9; k++) {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const r = 3 + Math.random() * 5;
        s.setAttribute('d', `M0,${-r} L${r * 0.8},${r * 0.5} L${-r * 0.7},${r * 0.6}Z`); s.setAttribute('class', 'shard');
        s.setAttribute('transform', `translate(${x} ${y})`); shardsG.appendChild(s);
        const o = { x, y, r: 0, a: 1 }, vx = (Math.random() - 0.5) * 120, vy = -30 - Math.random() * 60;
        animate(o, { x: x + vx, y: y + vy + 60, r: (Math.random() - 0.5) * 360, a: 0, duration: K.REDUCE ? 0 : 700 + Math.random() * 300, ease: 'outQuad', onUpdate: () => { s.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${o.r})`); s.style.opacity = o.a; }, onComplete: () => s.remove() });
      }
    }
    function knock(g) {
      if (g.dataset.down) return; g.dataset.down = '1';
      const i = +g.dataset.i, p = P[i], fallTo = 530 - TOP - p[2];
      const o = { y: 0, r: 0 }, rot = (Math.random() - 0.5) * 50;
      animate(o, {
        y: fallTo, r: rot, duration: K.REDUCE ? 0 : 620, ease: 'inQuad',
        onUpdate: () => g.setAttribute('transform', `translate(0 ${o.y}) rotate(${o.r} ${p[0] + p[1] / 2} ${TOP + p[2] / 2})`),
        onComplete: () => { shatter(p[0] + p[1] / 2, 530); animate(g, { opacity: 0, duration: 200 }); },
      });
      if (knocked === 0) animate(hint, { opacity: 0, duration: 300 });
      say(SEQ[knocked]); knocked++;
      animate(sky, { k: knocked / P.length, duration: 900, ease: 'outQuad', onUpdate: paintSky });
      animate(sun, { translateY: -48 * knocked / P.length, duration: 900, ease: 'outQuad' });
      if (knocked === P.length) setTimeout(finish, K.REDUCE ? 0 : 1600);
    }
    function finish() {
      if (done) return; done = true;
      const ph = document.createElement('div'); ph.className = 'photo photo--full';
      ph.style.zIndex = 5;
      ph.innerHTML = `<img src="${M}ice.jpg" alt="Глыбы льда, сброшенные с крыши"><p class="photo__cap">Твоё фото, 15:33. Вот столько льда ты сняла</p>`;
      box.appendChild(ph);
      sh.root.classList.add('on-photo');
      animate(ph, { opacity: [0, 1], scale: [1.04, 1], duration: K.REDUCE ? 0 : 900, ease: 'outCubic' });
      animate(ph.querySelector('.photo__cap'), { opacity: 1, duration: 700, delay: K.REDUCE ? 0 : 700 });
      setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 1600);
    }
    let start = null;
    svg.addEventListener('pointerdown', (e) => { const g = e.target.closest('.ip'); if (g) { start = { g, y: e.clientY }; svg.setPointerCapture(e.pointerId); } });
    svg.addEventListener('pointermove', (e) => { if (start && e.clientY - start.y > 18) { knock(start.g); start = null; } });
    svg.addEventListener('pointerup', () => { if (start) knock(start.g); start = null; });
    return {
      enter() { sh.root.classList.remove('on-photo'); sh.snow.set(0, true); paintSky(); animate(el.querySelectorAll('.ip'), { rotate: [0, 1.5, -1.5, 0], duration: 900, delay: stagger(90, { start: 600 }), ease: 'inOutSine' }); animate(hint, { opacity: [0, 1], duration: 500, delay: 900 }); },
      leave() { K.stopAllVoices(); },
    };
  }

  // ---------- 3. два города, два градусника ----------
  function temps(el, sh) {
    const therm = (id) => `<svg class="temps__therm" viewBox="0 0 64 190" aria-hidden="true">
      <rect class="th-tube" x="25" y="6" width="14" height="150" rx="7"/><circle class="th-tube" cx="32" cy="166" r="16"/>
      <rect class="th-liquid" id="${id}" x="29" y="${150}" width="6" height="0" rx="3"/><circle class="th-liquid" cx="32" cy="166" r="11"/>
      ${[-10, -5, 0, 5, 10, 15].map((t) => { const y = 120 - t * 6; return `<line class="th-tick" x1="41" x2="47" y1="${y}" y2="${y}"/><text class="th-num" x="50" y="${y + 3}">${t > 0 ? '+' + t : t}</text>`; }).join('')}
    </svg>`;
    el.innerHTML = `<div class="scene__pad"><div class="temps">
      <p class="temps__date">12 марта, 15:36</p>
      <div class="temps__grid">
        <div class="temps__col"><p class="temps__city">Нижний Новгород</p><p class="temps__who">у тебя</p>${therm('thA')}<p class="temps__val" id="tvA">0°</p>
          <div class="temps__msgs her"><p>7 градусов тепла ептэ</p><p>Очень рада</p><p>Настроение шик</p></div></div>
        <div class="temps__col"><p class="temps__city">Минск</p><p class="temps__who">у меня, солнечно</p>${therm('thB')}<p class="temps__val" id="tvB">0°</p>
          <div class="temps__msgs his"><p>Уже девочки в юбках ходят</p><p>Уже повод на улицу выйти</p><p>А не в кампухтере сидеть</p></div></div>
      </div>
      <div class="thread"></div>
    </div></div>`;
    const thread = el.querySelector('.thread');
    const end = [K.message({ who: 'her', name: LIZA, time: '15:39', text: 'Ты пробил моё хорошее настроение🥲' }), K.message({ who: 'her', name: LIZA, time: '15:39', text: 'Хах' })];
    end.forEach((m) => thread.appendChild(m.el));
    const rise = (id, vid, t, delay) => {
      const liq = el.querySelector('#' + id), val = el.querySelector('#' + vid), o = { t: 0 };
      animate(o, { t, duration: K.REDUCE ? 0 : 1800, delay: K.REDUCE ? 0 : delay, ease: 'outCubic', onUpdate: () => {
        const top = 120 - o.t * 6; liq.setAttribute('y', top); liq.setAttribute('height', 160 - top);
        val.textContent = '+' + Math.round(o.t) + '°';
      } });
    };
    return {
      enter() {
        sh.root.classList.remove('on-photo'); sh.snow.set(0, true);
        rise('thA', 'tvA', 7, 300); rise('thB', 'tvB', 12, 300);
        K.reveal(el.querySelectorAll('.temps__msgs.her p'), K.REDUCE ? 0 : 1600, 500);
        K.reveal(el.querySelectorAll('.temps__msgs.his p'), K.REDUCE ? 0 : 3300, 500);
        K.reveal(end.map((m) => m.el), K.REDUCE ? 0 : 5000, 500);
        setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 5600);
      },
    };
  }

  // ---------- 4. вечер и конец месяца ----------
  function later(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="quote"><p class="datesep" style="margin-top:0">12 марта</p><div class="thread t1"></div><p class="datesep">26 марта</p><div class="thread t2"></div></div></div>`;
    const t1 = [
      K.message({ who: 'her', name: LIZA, time: '15:40', text: 'Я тебе так скажу' }),
      K.message({ who: 'her', name: LIZA, time: '15:40', text: 'В 9' }),
      K.message({ who: 'his', name: VLAD, time: '15:42', voice: V('03', 2) }),
    ];
    const t2 = [
      K.message({ who: 'her', name: LIZA, time: '12:27', text: 'А ты спокойно можешь забыть про меня на неделю' }),
      K.message({ who: 'his', name: VLAD, time: '12:28', text: 'Каждый день вспоминал' }),
      K.message({ who: 'his', name: VLAD, time: '12:28', text: 'Но не было повода' }),
      K.message({ who: 'her', name: LIZA, time: '12:36', text: 'Ура меня позвали поиграть🥳' }),
    ];
    t1.forEach((m) => el.querySelector('.t1').appendChild(m.el));
    t2.forEach((m) => el.querySelector('.t2').appendChild(m.el));
    const seps = el.querySelectorAll('.datesep'); utils.set(seps, { opacity: 0 });
    return {
      enter() {
        sh.snow.set(0, true);
        K.reveal([seps[0], ...t1.map((m) => m.el)], 200, 500);
        K.reveal([seps[1], ...t2.map((m) => m.el)], K.REDUCE ? 0 : 1900, 700);
        setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 4800);
      },
      leave() { K.stopAllVoices(); },
    };
  }

  // ---------- 5. финал ----------
  function final(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="final">
      <p class="final__line">Лёд сошёл.</p>
      <p class="final__line">Весна пришла в оба города.</p>
      <p class="final__note">Март пройден. Нить идёт дальше, к апрелю.</p>
    </div></div>`;
    const parts = el.querySelectorAll('.final > *'); utils.set(parts, { opacity: 0 });
    return { enter() { sh.snow.set(0, true); K.reveal(parts, 200, 700); setTimeout(() => sh.showNext('Вернуться к карте'), K.REDUCE ? 0 : 2000); } };
  }

  window.STOP_PAGES[3] = { open };
})();
