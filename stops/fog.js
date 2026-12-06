/* Остановки 8–10 — Июль, Август, Сентябрь: туман (время Лизы UTC+3). */
(() => {
  'use strict';
  const { animate, utils } = anime;
  const K = window.StopKit, { T } = K;

  // живой туман: два слоя шума плывут навстречу; density 0..1
  function Fog(host) {
    const cv = document.createElement('canvas'); cv.className = 'fogcv'; host.appendChild(cv);
    const ctx = cv.getContext('2d'), tex = K.noiseCanvas(256, [232, 236, 239], 0.28, 0.55);
    let raf = 0, w = 0, h = 0; const st = { d: 0 };
    const pat = ctx.createPattern(tex, 'repeat');
    const size = () => { const dpr = Math.min(devicePixelRatio || 1, 1.5); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      if (st.d > 0.005) {
        ctx.globalAlpha = Math.min(1, st.d * 0.85); ctx.fillStyle = 'rgb(228,232,235)'; ctx.fillRect(0, 0, w, h);
        const s = K.REDUCE ? 0 : t / 1000;
        [[2.2, 9, 0.9], [1.4, -6, 0.8]].forEach(([sc, sp, a]) => {
          ctx.save(); ctx.globalAlpha = st.d * a; ctx.scale(sc, sc); ctx.translate((s * sp) % 256, (s * sp * 0.3) % 256);
          ctx.fillStyle = pat; ctx.fillRect(-256, -256, w / sc + 512, h / sc + 512); ctx.restore();
        });
      }
      raf = requestAnimationFrame(frame);
    }
    size(); raf = requestAnimationFrame(frame);
    return { st, cv, to: (d, dur = 2500) => animate(st, { d, duration: K.REDUCE ? 0 : dur, ease: 'inOutSine' }), stop: () => cancelAnimationFrame(raf), size };
  }

  // ---------- июль ----------
  function julyFade(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="quote"><p class="datesep" style="margin-top:0">9 июля</p><div class="thread"></div><p class="fog__after">12 июля мы перестали общаться.</p></div></div>`;
    const msgs = [T('his', '18:28', 'когда мы уже посидим'), T('his', '18:28', 'я соскучился')];
    msgs.forEach((m) => el.querySelector('.thread').appendChild(m.el));
    const after = el.querySelector('.fog__after'), sep = el.querySelector('.datesep');
    utils.set([after, sep], { opacity: 0 });
    let fog;
    return {
      enter() {
        sh.snow.set(0, true); fog = Fog(el);
        K.reveal([sep, ...msgs.map((m) => m.el)], 200, 900);
        K.later(() => fog.to(1, 4200), 3000);
        K.later(() => animate([sep, ...msgs.map((m) => m.el)], { opacity: 0, filter: ['blur(0px)', 'blur(6px)'], duration: 2600, ease: 'inQuad' }), 4400);
        K.later(() => { after.style.position = 'relative'; after.style.zIndex = 2; animate(after, { opacity: [0, 1], duration: 1400 }); }, 7400);
        K.later(() => sh.showNext(), 8600);
      },
      leave() { fog && fog.stop(); },
    };
  }

  // ---------- август: шаги в тумане и букет ----------
  function augWalk(el, sh) {
    el.innerHTML = `<div class="fogwalk">
      <div class="fogwalk__count"><span class="fw-n">0</span><span class="fw-l">дней без сообщений</span></div>
      <div class="fogwalk__date"></div>
      <div class="bouquet"><img class="bq-photo" src="media/aug/flowers.jpg" alt="Букет: белые хризантемы и персиковые гвоздики"><img class="bq-note" src="media/aug/note.jpg" alt="Записка: Любимой Лизе. В выходной день нужно любоваться цветочками, а не машинку крутить"><p class="bq-cap">7 августа. Даже когда мы не разговаривали</p></div>
      <button class="fogwalk__step" type="button">Шаг вперёд</button>
    </div>`;
    const n = el.querySelector('.fw-n'), date = el.querySelector('.fogwalk__date'), step = el.querySelector('.fogwalk__step'), bq = el.querySelector('.bouquet');
    const start = new Date(2026, 6, 12);
    const STOPS = [9, 18, 26, 40, 55, 70, 80];
    let k = 0, day = 0, busy = false, fog;
    const fmt = (d) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    utils.set(bq, { opacity: 0 });
    step.addEventListener('click', () => {
      if (busy || k >= STOPS.length) return; busy = true;
      const to = STOPS[k++], o = { d: day };
      animate(o, { d: to, duration: K.REDUCE ? 0 : 900, ease: 'outQuad', onUpdate: () => { day = Math.round(o.d); n.textContent = day; const d = new Date(start); d.setDate(d.getDate() + day); date.textContent = fmt(d); }, onComplete: () => { busy = false; after(to); } });
      animate(el, { translateY: [0, -4, 0], duration: 500, ease: 'inOutSine' });
    });
    function after(to) {
      if (to === 26) {
        busy = true; fog.to(0.25, 1400);
        const hud = [el.querySelector('.fogwalk__count'), date];
        animate(hud, { opacity: 0, duration: 600 });
        K.later(() => animate(hud, { opacity: 1, duration: 1200 }), 7500);
        animate(bq, { opacity: [0, 1], scale: [0.96, 1], duration: K.REDUCE ? 0 : 1400, ease: 'outCubic' });
        K.later(() => { fog.to(1, 2600); animate(bq, { opacity: 0, duration: K.REDUCE ? 0 : 2600, ease: 'inQuad', onComplete: () => { busy = false; } }); }, 6500);
      }
      if (to === 80) {
        step.textContent = '30 сентября, 01:00';
        step.disabled = true;
        K.later(() => sh.showNext('Дальше'), 900);
      }
    }
    return {
      enter() { sh.snow.set(0, true); fog = Fog(el.querySelector('.fogwalk')); fog.st.d = 1; date.textContent = fmt(start); },
      leave() { fog && fog.stop(); },
    };
  }

  // ---------- сентябрь: стереть туман ----------
  function sepWipe(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="quote"><p class="datesep" style="margin-top:0">30 сентября</p><div class="thread"></div></div></div><canvas class="wipe"></canvas><div class="hint">Протри туман пальцем</div>`;
    const msgs = [
      T('her', '01:00', 'привет'), T('his', '01:00', 'Привет'),
      T('her', '01:06', 'Я начну не с типичного начала. Влад, прости меня пожалуйста. Я увидела себя с твоей стороны…'),
      T('her', '01:11', 'А еще я посмотрела наши откаты, где мы фильмы смотрели и ты презентации показывал. До сих пор забавно с твоей скромности)'),
      T('his', '01:12', 'Мы можем просто общаться'),
      T('her', '01:13', 'Я рада) спасибо большое'),
    ];
    msgs.forEach((m) => { el.querySelector('.thread').appendChild(m.el); m.el.style.opacity = 1; });
    const cv = el.querySelector('.wipe'), ctx = cv.getContext('2d'), hint = el.querySelector('.hint');
    const tex = K.noiseCanvas(256, [236, 240, 242], 0.25, 0.6);
    let w, h, last = null, n = 0, cleared = false, down = false;
    function paint() {
      const dpr = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = 'rgb(226,230,233)'; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.scale(2, 2); ctx.globalAlpha = 0.9; ctx.fillStyle = ctx.createPattern(tex, 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
    }
    function rub(x, y) {
      ctx.globalCompositeOperation = 'destination-out';
      const steps = last ? Math.ceil(Math.hypot(x - last.x, y - last.y) / 8) : 1;
      for (let s = 1; s <= steps; s++) {
        const px = last ? last.x + (x - last.x) * s / steps : x, py = last ? last.y + (y - last.y) * s / steps : y;
        const g = ctx.createRadialGradient(px, py, 0, px, py, 40); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(px - 40, py - 40, 80, 80);
      }
      ctx.globalCompositeOperation = 'source-over'; last = { x, y };
      if (++n % 12 === 0) check();
    }
    function check() {
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let c = 0, t = 0;
      for (let i = 3; i < d.length; i += 4 * 101) { t++; if (d[i] < 90) c++; }
      if (c / t > 0.4 && !cleared) {
        cleared = true; animate(cv, { opacity: 0, duration: K.REDUCE ? 0 : 1600, ease: 'inOutSine', onComplete: () => cv.remove() });
        sh.root.classList.remove('is-fog');
        K.later(() => sh.showNext(), 1800);
      }
    }
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', (e) => { down = true; last = null; cv.setPointerCapture(e.pointerId); animate(hint, { opacity: 0, duration: 300 }); const p = pos(e); rub(p.x, p.y); });
    cv.addEventListener('pointermove', (e) => { if (down) { const p = pos(e); rub(p.x, p.y); } });
    cv.addEventListener('pointerup', () => { down = false; last = null; check(); });
    return { enter() { sh.snow.set(0, true); paint(); animate(hint, { opacity: [0, 1], duration: 500, delay: 400 }); } };
  }

  window.STOP_PAGES[7] = { open(onClose) {
    const sh = K.Shell({ title: 'Июль 2026', steps: 3, onClose });
    K.run(sh, [
      K.coverScene({ count: 'Остановка 8 из 12', name: 'Туман сгущается', time: '18:28', place: '9 июля', lead: 'Начало июля было ещё тёплым.', snow: 0 }),
      julyFade,
      K.finalScene({ l1: 'Дорогу впереди', l2: 'затянуло туманом.', note: 'Июль. Дальше август.' }),
    ]);
  } };
  window.STOP_PAGES[8] = { open(onClose) {
    const sh = K.Shell({ title: 'Август 2026', steps: 3, onClose, cls: 'is-fog' });
    K.run(sh, [
      K.coverScene({ count: 'Остановка 9 из 12', name: 'Туман стоит', time: '80', place: 'дней без единого сообщения', lead: 'Август целиком прошёл в тумане. Иди вперёд, даже если не видно дороги.', snow: 0 }),
      augWalk,
      K.finalScene({ l1: 'Восемьдесят дней тишины.', l2: 'И один букет.', note: 'Август. Дальше сентябрь.' }),
    ]);
  } };
  window.STOP_PAGES[9] = { open(onClose) {
    const sh = K.Shell({ title: 'Сентябрь 2026', steps: 4, onClose, cls: 'is-fog' });
    K.run(sh, [
      K.coverScene({ count: 'Остановка 10 из 12', name: 'Туман рассеивается', time: '01:00', place: '30 сентября', lead: 'Ночью в тумане загорелось твоё «привет».', snow: 0 }),
      sepWipe,
      K.chatScene({ groups: () => [{ sep: '30 сентября', msgs: [T('her', '01:24', 'Можно тебя в дискорд пригласить? Пообщаемся, может сходим куда нибудь'), T('his', '01:40', 'Приглашай'), T('her', '01:41', 'приглашаю')] }], gap: 800 }),
      K.finalScene({ l1: 'Туман рассеялся.', l2: 'Дорога снова видна.', note: 'Сентябрь пройден. Нить идёт дальше, к октябрю.' }),
    ]);
  } };
})();
